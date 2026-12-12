import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { appendFileSync } from 'node:fs';
import { join } from 'node:path';
import { Factory } from '../src/factory/lead.js';
import { floorEvent, FLOOR_STAGES, type FloorState } from '../src/factory/floor.js';
import { FakeProvider, GOOD_DIVIDE, sampleRepo, testConfig } from './helpers.js';

const base = (o: Partial<FloorState> = {}): FloorState => ({
  phase: 'RUNNING', request: 'Add divide', active: [], issues: [], tests: null, humanInterventions: 0, aiCalls: [], ...o,
});

test('floorEvent: status, stage, progress, tests and usage', () => {
  const ev = floorEvent(base({
    active: [{ id: 'PF-2', title: 'A', station: 'build' }, { id: 'PF-3', title: 'B', station: 'review' }],
    issues: [{ id: 'PF-1', status: 'done' }, { id: 'PF-2', status: 'in_progress' }, { id: 'PF-3', status: 'in_review' }],
    tests: { passed: 14, total: 16 }, humanInterventions: 2,
    aiCalls: [
      { label: 'a', role: 'builder', model: 'm1', durationMs: 1, tokens: { input: 100, output: 10 }, costUsd: 0.5, isError: false },
      { label: 'b', role: 'reviewer', model: 'm1', durationMs: 1, tokens: { input: 50, output: 5 }, costUsd: 0.25, isError: false },
      { label: 'c', role: 'planner', durationMs: 1, tokens: { input: 7, output: 1 }, isError: false },
    ],
    links: { repo: 'https://example.test/r' },
  }));
  assert.equal(ev.type, 'heartbeat');
  assert.equal(ev.status, 'working');
  assert.equal(ev.stage, 'review'); // furthest-along active station
  assert.deepEqual(ev.progress, { done: 1, total: 3 });
  assert.deepEqual(ev.tests, { passed: 14, failed: 2 });
  assert.equal(ev.agents_active, 2);
  assert.equal(ev.human_interventions, 2);
  assert.deepEqual(ev.links, { repo: 'https://example.test/r' });
  assert.deepEqual(ev.usage, {
    llm_calls: 3,
    by_model: [
      { model: 'm1', input_tokens: 150, output_tokens: 15, cost_usd: 0.75 },
      { model: 'unknown', input_tokens: 7, output_tokens: 1 },
    ],
  });
  assert.match(String(ev.now), /^PF-2 build · A; PF-3 review · B$/);
});

test('floorEvent: status mapping and now clipped to 200 chars', () => {
  assert.equal(floorEvent(base({ phase: 'AWAITING_APPROVAL' })).status, 'waiting_on_human');
  assert.equal(floorEvent(base({ phase: 'AWAITING_HUMAN' })).status, 'waiting_on_human');
  assert.equal(floorEvent(base({ phase: 'COMPLETED' })).status, 'done');
  assert.equal(floorEvent(base({ phase: 'FAILED' })).status, 'blocked');
  assert.equal(floorEvent(base({ issues: [{ id: 'PF-1', status: 'blocked' }, { id: 'PF-2', status: 'done' }] })).status, 'blocked');
  assert.equal(floorEvent(base({ issues: [{ id: 'PF-1', status: 'blocked' }, { id: 'PF-2', status: 'todo' }] })).status, 'working');
  const now = String(floorEvent(base({ phase: 'PLANNING', request: 'x'.repeat(500) })).now);
  assert.ok(now.length <= 200, `now is ${now.length} chars`);
  assert.equal(floorEvent(base({ leadStation: 'plan' })).stage, 'plan');
  assert.equal(floorEvent(base()).stage, 'understand');
});

function divideAgents() {
  return new FakeProvider({ 'PF-1-build': (cwd) => appendFileSync(join(cwd, 'src/calc.js'), GOOD_DIVIDE) });
}

test('factory reports pipeline, stage changes and done to Factory Floor', async () => {
  const events: Record<string, unknown>[] = [];
  const auth: (string | undefined)[] = [];
  const server = createServer((req, res) => {
    let body = '';
    req.on('data', (c) => { body += c; });
    req.on('end', () => {
      auth.push(req.headers.authorization);
      events.push(JSON.parse(body));
      res.writeHead(202, { 'Content-Type': 'application/json' }).end('{}');
    });
  });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  try {
    const cfg = { ...testConfig(), floorUrl: `http://127.0.0.1:${(server.address() as AddressInfo).port}/v1/events`, floorToken: 'ft_test' };
    const r = await new Factory(cfg, divideAgents(), { repoPath: sampleRepo(), featureRequest: 'Add divide' }, 'floor1', { floor: { minGapMs: 0 } }).run();
    assert.equal(r.status, 'COMPLETED', r.failureReason);
    const pipeline = events.find((e) => e.type === 'pipeline');
    assert.ok(pipeline, 'pipeline sent');
    assert.deepEqual(pipeline.stages, [...FLOOR_STAGES]);
    assert.ok(auth.every((a) => a === 'Bearer ft_test'), 'bearer token on every event');
    const stages = new Set(events.filter((e) => e.type === 'stage_change').map((e) => e.stage));
    for (const s of ['build', 'review']) assert.ok(stages.has(s), `stage ${s} reported (saw ${[...stages].join(', ')})`);
    for (const e of events) assert.ok(FLOOR_STAGES.includes(String(e.stage)), `stage ${e.stage} is one of the stages`);
    const last = events[events.length - 1]!;
    assert.equal(last.type, 'done');
    assert.equal(last.status, 'done');
    assert.equal(last.stage, 'deploy');
    assert.deepEqual(last.progress, { done: 1, total: 1 });
    assert.match(String(last.message), /^1\/1 issues shipped/);
    assert.ok(events.length < 30, `${events.length} events`);
  } finally {
    server.close();
  }
});

test('an unreachable Factory Floor never breaks the run', async () => {
  const cfg = { ...testConfig(), floorUrl: 'http://127.0.0.1:9/v1/events', floorToken: 'x' };
  const r = await new Factory(cfg, divideAgents(), { repoPath: sampleRepo(), featureRequest: 'Add divide' }, 'floor2', { floor: { minGapMs: 0, timeoutMs: 1000 } }).run();
  assert.equal(r.status, 'COMPLETED', r.failureReason);
});
