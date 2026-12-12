import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, appendFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { runProcess, sanitizeEnv } from '../src/tools/exec.js';
import { discoverCommands } from '../src/testing/discovery.js';
import { evaluateRound } from '../src/testing/runner.js';
import { isTestFile, analyzeRepository, rankRelevant } from '../src/repository/analyzer.js';
import { loadConfig } from '../src/core/config.js';
import { editPermissions, PLAN_PERMISSIONS } from '../src/core/implementation.js';
import { renderMarkdown } from '../src/reporting/report.js';
import { createWorktree, removeWorktree, git } from '../src/tools/git.js';
import { enforceTestIntegrity } from '../src/core/guard.js';
import { sampleRepo, tmp, write, read } from './helpers.js';
import type { CommandResult, CommandSpec } from '../src/types/index.js';

const res = (name: string, kind: CommandSpec['kind'], passed: boolean): CommandResult => ({
  spec: { name, kind, command: name }, exitCode: passed ? 0 : 1, stdout: '', stderr: '', durationMs: 1, timedOut: false, passed,
});

test('parseTestCounts sums monorepo projects', async () => {
  const { parseTestCounts } = await import('../src/factory/status.js');
  assert.deepEqual(parseTestCounts('Tests:       1 failed, 4 passed, 5 total\n...\nTests:       3 passed, 3 total'), { passed: 7, total: 8 });
  assert.deepEqual(parseTestCounts(' Tests  2 passed (2)\n Tests  1 failed | 5 passed (6)'), { passed: 7, total: 8 });
});

test('runProcess captures output and exit code', async () => {
  const r = await runProcess(process.execPath, ['-e', 'console.log("hi");console.error("err");process.exit(3)'], { cwd: tmp(), timeoutMs: 10_000 });
  assert.equal(r.exitCode, 3);
  assert.match(r.stdout, /hi/);
  assert.match(r.stderr, /err/);
});

test('runProcess kills on timeout', async () => {
  const r = await runProcess(process.execPath, ['-e', 'setInterval(()=>{},1000)'], { cwd: tmp(), timeoutMs: 500 });
  assert.equal(r.timedOut, true);
  assert.ok(r.durationMs < 8000);
});

test('sanitizeEnv strips secrets and ANTHROPIC_API_KEY but keeps allowed names', () => {
  const e = sanitizeEnv({ PATH: 'x', ANTHROPIC_API_KEY: 'k', GITHUB_TOKEN: 't', DB_PASSWORD: 'p', CLAUDE_CODE_OAUTH_TOKEN: 'o' }, /^CLAUDE_CODE_/);
  assert.deepEqual(Object.keys(e).sort(), ['CLAUDE_CODE_OAUTH_TOKEN', 'PATH']);
});

test('discoverCommands: does not assume npm, skips placeholder test script', () => {
  const d = tmp();
  write(join(d, 'package.json'), JSON.stringify({ scripts: { test: 'echo "Error: no test specified" && exit 1', build: 'tsc' }, devDependencies: { typescript: '1' } }));
  write(join(d, 'pnpm-lock.yaml'), '');
  const { commands, packageManager } = discoverCommands(d, ['package.json', 'pnpm-lock.yaml']);
  assert.equal(packageManager, 'pnpm');
  assert.deepEqual(commands.map((c) => c.command), ['pnpm install --frozen-lockfile --ignore-scripts', 'pnpm run build']);
});

test('discoverCommands: go, cargo and python repos', () => {
  const d = tmp();
  write(join(d, 'go.mod'), 'module x');
  write(join(d, 'Cargo.toml'), '[package]');
  const cmds = discoverCommands(d, ['go.mod', 'Cargo.toml', 'tests/test_a.py']).commands.map((c) => c.command);
  assert.ok(cmds.includes('go test ./...') && cmds.includes('cargo test') && cmds.includes('python -m unittest discover'));
});

test('isTestFile / rankRelevant', () => {
  assert.ok(isTestFile('test/calc.test.js') && isTestFile('pkg/a_test.go') && isTestFile('tests/test_x.py'));
  assert.ok(!isTestFile('src/calc.js'));
  assert.equal(rankRelevant(['src/billing/invoice.ts', 'src/a.ts'], 'fix invoice totals')[0], 'src/billing/invoice.ts');
});

test('evaluateRound: needs a test; pre-existing lint failure does not block; new failure does', () => {
  assert.equal(evaluateRound(0, [res('build', 'build', true)], []).passed, false);
  assert.equal(evaluateRound(0, [res('lint', 'lint', false), res('test', 'test', true)], [res('lint', 'lint', false)]).passed, true);
  assert.equal(evaluateRound(0, [res('lint', 'lint', false), res('test', 'test', true)], [res('lint', 'lint', true)]).passed, false);
  assert.equal(evaluateRound(0, [res('test', 'test', false)], [res('test', 'test', true)]).passed, false);
  // suite already red at baseline: judged by counts
  const red = (out: string): CommandResult => ({ ...res('test', 'test', false), stdout: out });
  const base = [red('Tests:       2 failed, 10 passed, 12 total')];
  assert.equal(evaluateRound(0, [red('Tests:       2 failed, 13 passed, 15 total')], base).passed, true, 'new tests pass, same old failures');
  assert.equal(evaluateRound(0, [red('Tests:       3 failed, 12 passed, 15 total')], base).passed, false, 'a new failure blocks');
  assert.equal(evaluateRound(0, [red('boom')], [red('boom')]).passed, false, 'uncountable red suite blocks');
});

test('config caps repair cycles at 3', () => {
  assert.equal(loadConfig({ MAX_REPAIR_CYCLES: '10' }).maxRepairCycles, 3);
});

test('permissions: no unrestricted Bash, secrets denied, plan is read-only', () => {
  assert.ok(!PLAN_PERMISSIONS.allow.some((a) => a.startsWith('Bash') || a === 'Edit'));
  const p = editPermissions({ commands: [{ name: 'test', kind: 'test', command: 'npm test' }] } as any);
  assert.ok(p.allow.includes('Bash(npm test)') && !p.allow.includes('Bash'));
  assert.ok(p.deny.includes('Read(**/.env*)') && p.deny.includes('Edit(**/.env*)'));
});

test('analyzer on sample repo (worktree) finds tests, commands, no secrets', async () => {
  const repo = sampleRepo();
  write(join(repo, '.env'), 'SECRET=1'); // untracked: must never show up
  const home = tmp();
  const wt = await createWorktree(repo, join(home, 'wt'), 'run1');
  const a = await analyzeRepository(wt.path, 'add divide');
  assert.deepEqual(a.testFiles, ['test/calc.test.js']);
  assert.deepEqual(a.commands.map((c) => c.command), ['npm test']);
  assert.ok(a.relevantFiles.includes('src/calc.js'));
  assert.ok(!existsSync(join(wt.path, '.env')));
  await removeWorktree(repo, wt.path, home);
  assert.ok(!existsSync(wt.path));
  assert.match(await git(repo, ['branch', '--list', 'factory/run1']), /factory\/run1/); // branch kept
});

test('removeWorktree refuses paths outside the workspaces dir', async () => {
  const repo = sampleRepo();
  await assert.rejects(removeWorktree(repo, repo, tmp()), /Refusing/);
  assert.ok(existsSync(join(repo, '.git')));
});

test('test-integrity guard restores weakened/deleted tests but allows additions', async () => {
  const repo = sampleRepo();
  const home = tmp();
  const wt = await createWorktree(repo, join(home, 'wt'), 'g1');
  const original = read(join(wt.path, 'test/calc.test.js'));
  // weaken existing test file + add a new one
  write(join(wt.path, 'test/calc.test.js'), original.replace('assert.equal(add(2, 3), 5);', 'assert.ok(true);'));
  write(join(wt.path, 'test/new.test.js'), 'import {test} from "node:test"; test("x",()=>{});\n');
  let v = await enforceTestIntegrity(wt.path, wt.baseCommit);
  assert.equal(v.length, 1);
  assert.equal(read(join(wt.path, 'test/calc.test.js')), original);
  assert.ok(existsSync(join(wt.path, 'test/new.test.js')));
  // pure append is fine
  appendFileSync(join(wt.path, 'test/calc.test.js'), '\ntest("extra", () => {});\n');
  v = await enforceTestIntegrity(wt.path, wt.baseCommit);
  assert.equal(v.length, 0);
  // deletion is reverted
  writeFileSync(join(wt.path, 'test/calc.test.js'), original); // reset
  const { rmSync } = await import('node:fs');
  rmSync(join(wt.path, 'test/calc.test.js'));
  v = await enforceTestIntegrity(wt.path, wt.baseCommit);
  assert.equal(v.length, 1);
  assert.ok(existsSync(join(wt.path, 'test/calc.test.js')));
});

test('report renders status, diff and retries', () => {
  const md = renderMarkdown({
    runId: 'r', status: 'FAILED', failureReason: 'boom', featureRequest: 'feat', repoPath: '/x', provider: 'fake', baseline: [],
    rounds: [], repairCycles: 2, modifiedFiles: [{ status: 'M', file: 'a.js' }], guardViolations: [], warnings: [], diff: '+added', stateHistory: [],
    aiCalls: [], startedAt: '', finishedAt: '', durationMs: 1500, runDir: '/r',
  });
  assert.match(md, /FAILED/); assert.match(md, /boom/); assert.match(md, /\+added/); assert.match(md, /Repair cycles used: \*\*2\*\*/);
});

import { substantiveRemovals } from '../src/core/guard.js';
test('guard: import-list edits are allowed, assertion edits are not', () => {
  const importEdit = "--- a/t.js\n+++ b/t.js\n@@ -2 +2 @@\n-import { add, subtract } from '../src/calc.js';\n+import { add, subtract, divide } from '../src/calc.js';\n";
  assert.deepEqual(substantiveRemovals(importEdit), []);
  const assertEdit = "--- a/t.js\n+++ b/t.js\n@@ -5 +5 @@\n-  assert.equal(add(2, 3), 5);\n+  assert.ok(true);\n";
  assert.equal(substantiveRemovals(assertEdit).length, 1);
  assert.deepEqual(substantiveRemovals("-\n-const x = require('y');\n"), []);
});

import { toOpenCodePermission } from '../src/ai/opencode.js';
test('toOpenCodePermission denies by default and puts deny rules after allow rules', () => {
  const p: any = toOpenCodePermission({ allow: ['Read', 'Edit', 'Bash(npm test)'], deny: ['Read(**/.env*)', 'Bash(git:*)', 'WebFetch'] });
  assert.equal(p.webfetch, 'deny'); // opencode only accepts a plain action for webfetch/websearch
  assert.equal(p.websearch, 'deny');
  assert.deepEqual(p.glob, 'allow'); // follows read's catch-all
  assert.deepEqual(p.read, { '*': 'allow', '**/.env*': 'deny' }); // catch-all first; last match wins so deny sticks
  assert.deepEqual(p.bash, { '*': 'deny', 'npm test': 'allow', 'git *': 'deny' });
  assert.deepEqual(p.edit, { '*': 'allow' });
});
