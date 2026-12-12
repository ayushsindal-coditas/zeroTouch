import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { Board, parseIssue, serializeIssue, splitBody } from '../src/factory/board.js';
import { parseTestCounts, renderStatus } from '../src/factory/status.js';
import { parsePlan, parseVerdict, extractMustFix } from '../src/factory/lead.js';
import { tmp } from './helpers.js';

test('board: create, ids, activity log and file format', () => {
  const b = new Board(join(tmp(), '.factory')).init('pf');
  const a = b.create({ title: 'Parent', body: '## User request\nDo it', author: 'planner' });
  const c = b.create({ title: 'Child', parent: a.id, stage: 1 });
  assert.equal(a.id, 'PF-1');
  assert.equal(c.id, 'PF-2');
  const raw = readFileSync(join(b.root, 'board', 'PF-2.md'), 'utf8');
  assert.match(raw, /^---\nid: PF-2\ntitle: Child\nstatus: backlog\npriority: none\nassignee: \nparent: PF-1\nstage: 1\nblocked_by: \[\]\n/);
  assert.match(raw, /## Activity\n\n### \d{4}-\d\d-\d\d \d\d:\d\d · lead\n\nCreated with status `backlog`\.\n$/);
  const round = parseIssue(serializeIssue(parseIssue(raw)));
  assert.equal(round.stage, 1);
  assert.deepEqual(round.blocked_by, []);
  const { description, activity } = splitBody(b.get('PF-1').body);
  assert.equal(description, '## User request\nDo it');
  assert.equal(activity[0]!.author, 'planner');
  assert.throws(() => b.create({ title: 'x', parent: 'PF-99' }), /does not exist/);
});

test('board: stages gate readiness, done needs human approval', () => {
  const b = new Board(join(tmp(), '.factory')).init();
  const p = b.create({ title: 'P' });
  const s1 = b.create({ title: 'S1', parent: p.id, stage: 1, status: 'todo' });
  const s2 = b.create({ title: 'S2', parent: p.id, stage: 2, status: 'todo' });
  const other = b.create({ title: 'Other', status: 'todo', blockedBy: [s1.id] });
  assert.deepEqual(b.ready().map((i) => i.id), [s1.id]);
  assert.deepEqual(b.waitsOn(b.get(s2.id)), [s1.id]);
  b.setStatus(s1.id, 'in_review');
  assert.deepEqual(b.ready().map((i) => i.id), [], 'in_review does not end a stage');
  assert.throws(() => b.setStatus(s1.id, 'done'), /human approval/);
  b.setStatus(s1.id, 'done', { humanApproved: true });
  assert.deepEqual(b.ready().map((i) => i.id).sort(), [other.id, s2.id].sort());
  assert.deepEqual(b.ready(new Set([s2.id])).map((i) => i.id), [s2.id], 'scope filter');
  b.set(s2.id, { review_rounds: 2, branch: 'factory/PF-3-x' });
  assert.equal(b.get(s2.id).review_rounds, 2);
  assert.throws(() => b.set(s2.id, { status: 'done' } as never), /cannot set/);
  assert.throws(() => b.comment(s2.id, '  '), /empty/);
});

test('board: init git-excludes .factory/', () => {
  const d = tmp();
  const info = join(d, 'info');
  new Board(join(d, '.factory')).init('PF', info).init('PF', info);
  assert.equal(readFileSync(join(info, 'exclude'), 'utf8'), '.factory/\n');
});

test('board: product-factory board.py reads boards written here (if python is available)', (t) => {
  const py = ['python', 'python3'].find((p) => spawnSync(p, ['--version']).status === 0);
  const script = 'C:/Users/Coditas-Admin/Downloads/product-factory/product-factory/scripts/board.py';
  if (!py || !existsSync(script)) { t.skip('python or board.py not available'); return; }
  const d = tmp();
  const b = new Board(join(d, '.factory')).init();
  const p = b.create({ title: 'Parent' });
  b.create({ title: 'Stage one', parent: p.id, stage: 1, status: 'todo' });
  b.create({ title: 'Stage two', parent: p.id, stage: 2, status: 'todo' });
  const r = spawnSync(py, [script, 'ready'], { env: { ...process.env, FACTORY_BOARD: b.root }, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /PF-2/);
  assert.doesNotMatch(r.stdout, /PF-3/);
});

test('status: test count parsing and the report shape', () => {
  assert.deepEqual(parseTestCounts('# tests 16\n# suites 0\n# pass 14\n# fail 2\n'), { passed: 14, total: 16 });
  assert.deepEqual(parseTestCounts('Tests:       2 failed, 14 passed, 16 total'), { passed: 14, total: 16 });
  assert.deepEqual(parseTestCounts('=== 3 passed, 1 failed in 0.12s ==='), { passed: 3, total: 4 });
  assert.equal(parseTestCounts('nothing here'), null);
  const s = renderStatus({
    team: 'agent-grid', at: new Date(2026, 11, 12, 14, 45), taskIndex: 3, taskTotal: 7, taskTitle: 'cleaning costs', station: 'test',
    tests: { passed: 14, total: 16 }, commits: 23, costUsd: 0.84, tokens: { input: 0, output: 0 }, stuckOn: [],
  });
  assert.equal(s, '# status · team agent-grid · 14:45\ntask: 3 of 7 · cleaning costs\nstation: test\ntests: 14 of 16 passing\ncommits: 23 so far\ncost: $0.84 so far\nstuck on: nothing');
});

test('lead parsers: plan JSON, verdict, must-fix', () => {
  const plan = parsePlan('Sure!\n```json\n{"parent":null,"issues":[{"title":"Add divide","body":"b","stage":null}],"openQuestions":["none"],"risks":[]}\n```');
  assert.equal(plan?.issues[0]?.title, 'Add divide');
  assert.deepEqual(plan?.openQuestions, []);
  assert.equal(parsePlan('no json here'), null);
  assert.equal(parsePlan('{"issues": []}'), null);
  assert.equal(parseVerdict('## Review — round 1\nVERDICT: APPROVE\n'), 'APPROVE');
  assert.equal(parseVerdict('VERDICT: **CHANGES_REQUESTED**'), 'CHANGES_REQUESTED');
  assert.equal(parseVerdict('looks good'), null);
  assert.equal(extractMustFix('VERDICT: CHANGES_REQUESTED\n**Must fix:**\n1. src/a.js:3 — bug\n**Suggestions (optional):**\n- x'), '1. src/a.js:3 — bug');
});
