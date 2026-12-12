import { test } from 'node:test';
import assert from 'node:assert/strict';
import { appendFileSync, existsSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { Orchestrator } from '../src/core/orchestrator.js';
import { git } from '../src/tools/git.js';
import { FakeProvider, GOOD_DIVIDE, sampleRepo, testConfig, read } from './helpers.js';

const TEST_DIVIDE = `
import { divide } from '../src/calc.js';
test('divide', () => { assert.equal(divide(6, 3), 2); assert.throws(() => divide(1, 0), RangeError); });
`;

test('orchestrator: happy path with a scripted AI — real worktree, real tests, original untouched', async () => {
  const repo = sampleRepo();
  const before = await git(repo, ['status', '--porcelain']);
  const ai = new FakeProvider({
    implement: (cwd) => {
      appendFileSync(join(cwd, 'src/calc.js'), GOOD_DIVIDE);
      appendFileSync(join(cwd, 'test/calc.test.js'), TEST_DIVIDE);
    },
  });
  const cfg = testConfig();
  const states: string[] = [];
  const r = await new Orchestrator(cfg, ai, { onState: (s) => states.push(s) }).run({ repoPath: repo, featureRequest: 'add divide' });
  assert.equal(r.status, 'COMPLETED', r.failureReason);
  assert.equal(r.repairCycles, 0);
  assert.deepEqual(states, ['ANALYZING', 'PLANNING', 'IMPLEMENTING', 'TESTING', 'COMPLETED']);
  assert.ok(r.baseline.every((b) => b.passed));
  assert.ok(r.rounds[0]!.results.some((x) => x.spec.kind === 'test' && x.passed && /divide/.test(x.stdout)));
  assert.deepEqual(r.modifiedFiles.map((f) => f.file).sort(), ['src/calc.js', 'test/calc.test.js']);
  assert.match(r.diff, /\+export function divide/);
  // original repo: untouched working tree, no divide, result lives on the factory branch
  assert.equal(await git(repo, ['status', '--porcelain']), before);
  assert.ok(!read(join(repo, 'src/calc.js')).includes('divide'));
  assert.match(await git(repo, ['show', `${r.branch}:src/calc.js`]), /divide/);
  assert.ok(!existsSync(join(cfg.homeDir, 'workspaces', r.runId)), 'worktree cleaned up');
  for (const f of ['report.md', 'report.json', 'run.log', 'diff.patch', 'plan.md']) assert.ok(existsSync(join(r.runDir, f)), f);
});

test('orchestrator: failing tests trigger repair cycle, then pass', async () => {
  const repo = sampleRepo();
  const ai = new FakeProvider({
    implement: (cwd) => {
      appendFileSync(join(cwd, 'src/calc.js'), GOOD_DIVIDE.replace("throw new RangeError('Division by zero')", 'return Infinity')); // bug
      appendFileSync(join(cwd, 'test/calc.test.js'), TEST_DIVIDE);
    },
    'fix-1': (cwd) => {
      const p = join(cwd, 'src/calc.js');
      writeFileSync(p, read(p).replace('return Infinity', "throw new RangeError('Division by zero')"));
    },
  });
  const r = await new Orchestrator(testConfig(), ai).run({ repoPath: repo, featureRequest: 'add divide' });
  assert.equal(r.status, 'COMPLETED', r.failureReason);
  assert.equal(r.repairCycles, 1);
  assert.equal(r.rounds.length, 2);
  assert.equal(r.rounds[0]!.passed, false);
  assert.deepEqual(r.stateHistory.map((s) => s.state), ['IDLE', 'ANALYZING', 'PLANNING', 'IMPLEMENTING', 'TESTING', 'FIXING', 'TESTING', 'COMPLETED']);
});

test('orchestrator: stops after exactly 3 repair cycles and reports FAILED honestly', async () => {
  const repo = sampleRepo();
  const ai = new FakeProvider({
    implement: (cwd) => appendFileSync(join(cwd, 'src/calc.js'), 'export const broken = ;\n'), // syntax error, never fixed
  });
  const r = await new Orchestrator(testConfig(), ai).run({ repoPath: repo, featureRequest: 'add divide' });
  assert.equal(r.status, 'FAILED');
  assert.equal(r.repairCycles, 3);
  assert.equal(ai.calls.filter((c) => c.startsWith('fix-')).length, 3);
  assert.equal(r.rounds.length, 4);
  assert.match(r.failureReason!, /after 3 repair cycle/);
  assert.match(read(join(r.runDir, 'report.md')), /FAILED/);
});

test('orchestrator: AI deleting an existing test is reverted, not rewarded', async () => {
  const repo = sampleRepo();
  const ai = new FakeProvider({
    implement: (cwd) => {
      appendFileSync(join(cwd, 'src/calc.js'), 'export const broken = ;\n');
      rmSync(join(cwd, 'test/calc.test.js')); // cheat: delete the tests
    },
  });
  const r = await new Orchestrator(testConfig(), ai).run({ repoPath: repo, featureRequest: 'x' });
  assert.equal(r.status, 'FAILED');
  assert.ok(r.guardViolations.some((v) => /Deleted existing test file/.test(v)));
  assert.ok(r.rounds[0]!.results.some((x) => x.spec.kind === 'test')); // test file was restored and ran
});

test('orchestrator: AI making no changes is not a success', async () => {
  const r = await new Orchestrator(testConfig(), new FakeProvider({})).run({ repoPath: sampleRepo(), featureRequest: 'add divide' });
  assert.equal(r.status, 'FAILED');
  assert.match(r.failureReason!, /no changes/);
});

test('orchestrator: unauthenticated provider fails fast, nothing created in repo', async () => {
  const repo = sampleRepo();
  const r = await new Orchestrator(testConfig(), new FakeProvider({}, false)).run({ repoPath: repo, featureRequest: 'x' });
  assert.equal(r.status, 'FAILED');
  assert.match(r.failureReason!, /not authenticated/);
  assert.equal(await git(repo, ['branch', '--list', 'factory/*']), '');
});

test('orchestrator: non-git path fails cleanly', async () => {
  const r = await new Orchestrator(testConfig(), new FakeProvider({})).run({ repoPath: process.cwd() + '/does-not-exist', featureRequest: 'x' });
  assert.equal(r.status, 'FAILED');
  assert.match(r.failureReason!, /does not exist/);
});
