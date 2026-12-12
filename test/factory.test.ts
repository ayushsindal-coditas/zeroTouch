import { test } from 'node:test';
import assert from 'node:assert/strict';
import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Factory } from '../src/factory/lead.js';
import { Board, splitBody } from '../src/factory/board.js';
import { git } from '../src/tools/git.js';
import type { AIProvider, AIRequest, AIResult, FactoryPhase } from '../src/types/index.js';
import { GOOD_DIVIDE, sampleRepo, testConfig, read } from './helpers.js';

type Handler = (req: AIRequest, n: number) => string | void;

/** Scripted agents: the handler for a call is picked by the label's role suffix (planner/tester/build/fix/review). */
class ScriptedAgents implements AIProvider {
  readonly name = 'scripted';
  calls: string[] = [];
  private count = new Map<string, number>();
  constructor(private h: Record<string, Handler>) {}
  async checkReady() { return { ready: true, detail: 'scripted' }; }
  async run(req: AIRequest): Promise<AIResult> {
    this.calls.push(req.label);
    const key = Object.keys(this.h).find((k) => new RegExp(k).test(req.label));
    const n = (this.count.get(key ?? '') ?? 0) + 1;
    this.count.set(key ?? '', n);
    const text = (key && this.h[key]!(req, n)) || `did ${req.label}`;
    return { text, isError: false, durationMs: 1, permissionDenials: [], raw: {}, tokens: { input: 100, output: 10 } };
  }
}

const plan = (issues: { title: string; stage?: number | null }[], parent = issues.length > 1) => '```json\n' + JSON.stringify({
  parent: parent ? { title: 'Calculator additions', body: '## User request\nadd things' } : null,
  issues: issues.map((i) => ({ title: i.title, body: `## User request\n${i.title}\n\n## Acceptance criteria\n- [ ] works`, stage: i.stage ?? null, priority: 'none' })),
  openQuestions: [], risks: [],
}) + '\n```';

const DIVIDE_TEST = `import { test } from 'node:test';
import assert from 'node:assert/strict';
import { divide } from '../src/calc.js';
test('divide', () => { assert.equal(divide(6, 3), 2); assert.throws(() => divide(1, 0), RangeError); });
`;
const POWER_TEST = `import { test } from 'node:test';
import assert from 'node:assert/strict';
import { power, divide } from '../src/calc.js';
test('power', () => { assert.equal(power(2, 3), 8); assert.equal(divide(power(2, 3), 2), 4); });
`;
const GOOD_POWER = `
export function power(a, b) {
  assertNumber(a);
  assertNumber(b);
  return a ** b;
}
`;
const approve = (r: AIRequest) => `## Review — round 1\nVERDICT: APPROVE\n\n**Acceptance criteria:** ✓ (${r.label})`;

test('factory: single issue, autonomous — tester → builder → reviewer → merge → delivered to main', async () => {
  const repo = sampleRepo();
  const cfg = testConfig();
  const ai = new ScriptedAgents({
    planner: () => plan([{ title: 'Add divide(a, b)' }]),
    tester: (r) => { writeFileSync(join(r.cwd, 'test/divide.test.js'), DIVIDE_TEST); writeFileSync(join(r.cwd, 'src/sneaky.js'), 'x'); return 'wrote test/divide.test.js'; },
    build: (r) => { appendFileSync(join(r.cwd, 'src/calc.js'), GOOD_DIVIDE); return '## Result\ndivide works'; },
    review: approve,
  });
  const phases: FactoryPhase[] = [];
  const f = new Factory(cfg, ai, { repoPath: repo, featureRequest: 'Add divide' }, 'run1', { onPhase: (p) => phases.push(p) });
  const r = await f.run();
  assert.equal(r.status, 'COMPLETED', r.failureReason);
  assert.deepEqual(ai.calls, ['planner', 'PF-1-tester', 'PF-1-build', 'PF-1-review-1']);
  assert.deepEqual(phases, ['PLANNING', 'RUNNING', 'DELIVERING', 'COMPLETED']);
  assert.equal(r.delivery?.mode, 'merged');
  // delivered: main fast-forwarded with code + acceptance test; the tester's non-test edit was thrown away
  assert.match(read(join(repo, 'src/calc.js')), /export function divide/);
  assert.ok(existsSync(join(repo, 'test/divide.test.js')));
  assert.ok(!existsSync(join(repo, 'src/sneaky.js')));
  const log = await git(repo, ['log', '--format=%s', 'main']);
  assert.match(log, /PF-1: acceptance tests \(tester\)/);
  assert.match(log, /PF-1: Add divide\(a, b\)/);
  assert.match(log, /PF-1: merge Add divide/);
  // board: done, full trail by every role
  const b = new Board(r.boardDir!);
  const issue = b.get('PF-1');
  assert.equal(issue.status, 'done');
  const authors = new Set(splitBody(issue.body).activity.map((a) => a.author));
  for (const a of ['planner', 'lead', 'tester', 'builder', 'reviewer', 'gate']) assert.ok(authors.has(a), `missing ${a}`);
  assert.match(issue.body, /Discarded non-test edits: src\/sneaky\.js/);
  // trail: status report + totals
  const status = read(join(r.runDir, 'status.md'));
  assert.match(status, /^# status · team test · \d\d:\d\d\ntask: 1 of 1 · Add divide\(a, b\)\nstation: done\ntests: 5 of 5 passing\ncommits: 3 so far\ncost: ~\$0\.00 est\. at paid rates \(free models\) so far \(400 in \/ 40 out tokens\)\nstuck on: nothing\n$/);
  assert.equal(r.totals.aiCalls, 4);
  assert.equal(r.totals.tokensIn, 400);
  // scripted agents report tokens but no cost, like free models: real cost stays 0, the estimate uses the default $3/$15 rates
  assert.equal(r.totals.costUsd, 0);
  assert.ok(Math.abs(r.totals.estCostUsd - (400 * 3 + 40 * 15) / 1e6) < 1e-12, String(r.totals.estCostUsd));
  assert.ok(r.aiCalls.every((c) => (c.estCostUsd ?? 0) > 0 && !c.costUsd));
  for (const file of ['report.md', 'report.json', 'run.log', 'status.log', 'plan.json', 'ai-PF-1-review-1.json']) assert.ok(existsSync(join(r.runDir, file)), file);
  assert.ok(!existsSync(join(cfg.workspacesDir, 'run1', 'PF-1')), 'worktree cleaned');
});

test('factory: staged issues + a review rework round; stage 2 builds on merged stage 1', async () => {
  const repo = sampleRepo();
  let stage2SawDivide = false;
  const ai = new ScriptedAgents({
    planner: () => plan([{ title: 'Add divide', stage: 1 }, { title: 'Add power', stage: 2 }]),
    'PF-2-tester': (r) => { writeFileSync(join(r.cwd, 'test/divide.test.js'), DIVIDE_TEST); },
    'PF-3-tester': (r) => { stage2SawDivide = read(join(r.cwd, 'src/calc.js')).includes('divide'); writeFileSync(join(r.cwd, 'test/power.test.js'), POWER_TEST); },
    'PF-2-build': (r) => { if (!read(join(r.cwd, 'src/calc.js')).includes('divide')) appendFileSync(join(r.cwd, 'src/calc.js'), GOOD_DIVIDE); },
    'PF-3-build': (r) => { appendFileSync(join(r.cwd, 'src/calc.js'), GOOD_POWER); },
    'PF-2-review': (_r, n) => (n === 1 ? 'VERDICT: CHANGES_REQUESTED\n**Must fix:**\n1. src/calc.js — add a JSDoc comment\n' : 'VERDICT: APPROVE'),
    'PF-3-review': approve,
  });
  const r = await new Factory(testConfig(), ai, { repoPath: repo, featureRequest: 'Add divide then power' }, 'run2').run();
  assert.equal(r.status, 'COMPLETED', r.failureReason);
  assert.ok(stage2SawDivide, 'stage 2 branched from the integration branch after stage 1 merged');
  assert.deepEqual(ai.calls, ['planner', 'PF-2-tester', 'PF-2-build', 'PF-2-review-1', 'PF-2-build-r1', 'PF-2-review-2', 'PF-3-tester', 'PF-3-build', 'PF-3-review-1']);
  const b = new Board(r.boardDir!);
  assert.equal(b.get('PF-1').status, 'done');
  assert.match(b.get('PF-1').body, /## Summary\n\*\*Shipped:\*\*\n- PF-2 Add divide\n- PF-3 Add power/);
  assert.equal(b.get('PF-2').review_rounds, 1);
  assert.match(b.get('PF-2').body, /Rework: see review round 1/);
  const calc = read(join(repo, 'src/calc.js'));
  assert.match(calc, /divide/);
  assert.match(calc, /power/);
});

test('factory: builder cannot edit the tester\'s acceptance tests', async () => {
  const repo = sampleRepo();
  const ai = new ScriptedAgents({
    planner: () => plan([{ title: 'Add divide' }]),
    tester: (r) => { writeFileSync(join(r.cwd, 'test/divide.test.js'), DIVIDE_TEST); },
    build: (r) => {
      appendFileSync(join(r.cwd, 'src/calc.js'), GOOD_DIVIDE);
      writeFileSync(join(r.cwd, 'test/divide.test.js'), "import { test } from 'node:test';\ntest('nothing', () => {});\n");
    },
    review: approve,
  });
  const r = await new Factory(testConfig(), ai, { repoPath: repo, featureRequest: 'Add divide' }, 'run3').run();
  assert.equal(r.status, 'COMPLETED', r.failureReason);
  assert.equal(read(join(repo, 'test/divide.test.js')), DIVIDE_TEST);
  assert.match(new Board(r.boardDir!).get('PF-1').body, /Changed acceptance test test\/divide\.test\.js written by the tester — restored/);
});

test('factory: two rework rounds that do not settle it → blocked for a human, main untouched', async () => {
  const repo = sampleRepo();
  const before = read(join(repo, 'src/calc.js'));
  const ai = new ScriptedAgents({
    planner: () => plan([{ title: 'Add divide' }]),
    tester: (r) => { writeFileSync(join(r.cwd, 'test/divide.test.js'), DIVIDE_TEST); },
    build: (r) => { if (!read(join(r.cwd, 'src/calc.js')).includes('divide')) appendFileSync(join(r.cwd, 'src/calc.js'), GOOD_DIVIDE); },
    review: () => 'VERDICT: CHANGES_REQUESTED\n**Must fix:**\n1. never happy\n',
  });
  const r = await new Factory(testConfig(), ai, { repoPath: repo, featureRequest: 'Add divide' }, 'run4').run();
  assert.equal(r.status, 'FAILED');
  assert.match(r.failureReason ?? '', /PF-1 blocked/);
  assert.equal(ai.calls.filter((c) => c.includes('review')).length, 3);
  const issue = new Board(r.boardDir!).get('PF-1');
  assert.equal(issue.status, 'blocked');
  assert.match(issue.body, /Two review rounds didn't settle this/);
  assert.equal(read(join(repo, 'src/calc.js')), before);
  assert.match(r.lastStatus, /stuck on: PF-1 blocked/);
});

test('factory: human gates — waits for plan approval and for the merge', async () => {
  const repo = sampleRepo();
  const ai = new ScriptedAgents({
    planner: () => plan([{ title: 'Add divide' }]),
    tester: (r) => { writeFileSync(join(r.cwd, 'test/divide.test.js'), DIVIDE_TEST); },
    build: (r) => { appendFileSync(join(r.cwd, 'src/calc.js'), GOOD_DIVIDE); },
    review: approve,
  });
  const f = new Factory(testConfig(), ai, { repoPath: repo, featureRequest: 'Add divide', requireApproval: true }, 'run5', {
    onPhase: (p) => {
      if (p === 'AWAITING_APPROVAL') setTimeout(() => assert.ok(f.approvePlan()), 20);
      if (p === 'AWAITING_HUMAN') setTimeout(() => {
        const v = f.boardView().find((i) => i.id === 'PF-1');
        assert.ok(v?.awaitingShip);
        assert.ok(f.ship('PF-1'));
      }, 20);
    },
  });
  assert.equal(f.ship('PF-1'), false);
  const r = await f.run();
  assert.equal(r.status, 'COMPLETED', r.failureReason);
  assert.deepEqual(r.phaseHistory.map((h) => h.phase), ['ANALYZING', 'PLANNING', 'AWAITING_APPROVAL', 'RUNNING', 'AWAITING_HUMAN', 'RUNNING', 'DELIVERING', 'COMPLETED']);
  const body = new Board(r.boardDir!).get('PF-1').body;
  assert.match(body, /Plan approved by human/);
  assert.match(body, /after human approval/);
  assert.match(body, /### [\d: -]+ · human\n\nStatus `in_review` → `done`/);
});

test('factory: a builder that cannot pass the checks ends blocked with the failure on the board', async () => {
  const repo = sampleRepo();
  const ai = new ScriptedAgents({
    planner: () => plan([{ title: 'Add divide' }]),
    tester: (r) => { writeFileSync(join(r.cwd, 'test/divide.test.js'), DIVIDE_TEST); },
  });
  const cfg = { ...testConfig(), maxRepairCycles: 1 };
  const r = await new Factory(cfg, ai, { repoPath: repo, featureRequest: 'Add divide' }, 'run6').run();
  assert.equal(r.status, 'FAILED');
  assert.deepEqual(ai.calls, ['planner', 'PF-1-tester', 'PF-1-build', 'PF-1-fix-1']);
  const issue = new Board(r.boardDir!).get('PF-1');
  assert.equal(issue.status, 'blocked');
  assert.match(issue.body, /Could not make the checks pass/);
});

test('deps: installed node_modules are linked into worktrees and survive worktree removal', async () => {
  const { linkInstalledDependencies } = await import('../src/tools/deps.js');
  const { addBranchWorktree, removeWorktree, changedFiles } = await import('../src/tools/git.js');
  const { mkdirSync } = await import('node:fs');
  const { tmp } = await import('./helpers.js');
  const repo = sampleRepo();
  writeFileSync(join(repo, 'package-lock.json'), '{}');
  await git(repo, ['add', 'package-lock.json']);
  await git(repo, ['commit', '-q', '-m', 'lock']);
  mkdirSync(join(repo, 'node_modules', 'left-pad'), { recursive: true });
  writeFileSync(join(repo, 'node_modules', 'left-pad', 'index.js'), 'module.exports = 1');
  const ws = tmp('factory-ws-');
  const wt = join(ws, 'wt');
  await addBranchWorktree(repo, wt, 'factory/deps', 'HEAD');
  assert.deepEqual(await linkInstalledDependencies(repo, wt), ['node_modules']);
  assert.equal(read(join(wt, 'node_modules', 'left-pad', 'index.js')), 'module.exports = 1');
  assert.deepEqual(await changedFiles(wt, 'HEAD'), [], 'linked node_modules is never staged (no .gitignore in this repo)');
  await removeWorktree(repo, wt, ws);
  assert.ok(!existsSync(wt));
  assert.ok(existsSync(join(repo, 'node_modules', 'left-pad', 'index.js')), 'original dependencies untouched');
});
