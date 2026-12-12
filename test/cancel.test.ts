import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Factory } from '../src/factory/lead.js';
import { runProcess } from '../src/tools/exec.js';
import type { AIProvider, AIRequest, AIResult } from '../src/types/index.js';
import { sampleRepo, testConfig } from './helpers.js';

/** An agent that never finishes on its own: it only ends when the run's abort signal fires. */
class HangingProvider implements AIProvider {
  readonly name = 'hanging';
  started!: Promise<void>;
  private onStart!: () => void;
  constructor() { this.started = new Promise((r) => { this.onStart = r; }); }
  async checkReady() { return { ready: true, detail: 'ready' }; }
  run(req: AIRequest): Promise<AIResult> {
    this.onStart();
    return new Promise((_, reject) => {
      if (req.signal?.aborted) reject(new Error('stopped'));
      req.signal?.addEventListener('abort', () => reject(new Error('stopped')), { once: true });
    });
  }
}

test('cancel: stops a run in the middle of the planner call, not after it', async () => {
  const ai = new HangingProvider();
  const f = new Factory(testConfig(), ai, { repoPath: sampleRepo(), featureRequest: 'Add divide' }, 'cancel1');
  const done = f.run();
  await ai.started;
  const t = Date.now();
  f.cancel();
  const r = await done;
  assert.equal(r.status, 'FAILED');
  assert.equal(r.failureReason, 'Run cancelled by a human');
  assert.ok(Date.now() - t < 10_000, 'run should end promptly after cancel');
});

test('runProcess: aborting the signal kills the running process', async () => {
  const ac = new AbortController();
  const t = Date.now();
  const p = runProcess(process.execPath, ['-e', 'setTimeout(() => {}, 60000)'], { cwd: process.cwd(), timeoutMs: 60_000, signal: ac.signal });
  setTimeout(() => ac.abort(), 300);
  const r = await p;
  assert.equal(r.cancelled, true);
  assert.notEqual(r.exitCode, 0);
  assert.ok(Date.now() - t < 10_000);
});
