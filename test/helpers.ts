import { mkdtempSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createSampleRepo } from '../scripts/sampleRepo.js';
import type { AIProvider, AIRequest, AIResult } from '../src/types/index.js';
import { loadPrices, type FactoryConfig } from '../src/core/config.js';

export function tmp(prefix = 'factory-test-'): string {
  return mkdtempSync(join(tmpdir(), prefix));
}

export function sampleRepo(): string {
  const d = tmp('factory-repo-');
  createSampleRepo(d);
  return d;
}

export function testConfig(): FactoryConfig {
  return {
    port: 0, homeDir: tmp('factory-home-'), workspacesDir: tmp('factory-ws-'), reposDir: tmp('factory-repos-'), opencodeBin: 'opencode', aiTimeoutMs: 60_000, commandTimeoutMs: 60_000,
    maxRepairCycles: 3, keepWorkspace: false, allowedRepoRoots: [],
    roleModels: {}, parallel: 2, statusIntervalMs: 60_000, team: 'test', requireApproval: false, deliver: 'merge', boardPrefix: 'PF',
    prices: loadPrices({}),
  };
}

const ok = (text: string): AIResult => ({ text, isError: false, durationMs: 1, permissionDenials: [], raw: { fake: true } });

/** Scripted AI: each "edit" step is a function that mutates the worktree (cwd). */
export class FakeProvider implements AIProvider {
  readonly name = 'fake';
  calls: string[] = [];
  constructor(private steps: Record<string, (cwd: string) => void>, private ready = true) {}
  async checkReady() { return { ready: this.ready, detail: this.ready ? 'fake ready' : 'fake not authenticated' }; }
  async run(req: AIRequest): Promise<AIResult> {
    this.calls.push(req.label);
    const step = this.steps[req.label];
    if (step) step(req.cwd);
    return ok(req.label === 'plan' ? '1. add divide()' : `did ${req.label}`);
  }
}

export const read = (p: string) => readFileSync(p, 'utf8');
export const write = (p: string, c: string) => writeFileSync(p, c);

export const GOOD_DIVIDE = `
export function divide(a, b) {
  assertNumber(a);
  assertNumber(b);
  if (b === 0) throw new RangeError('Division by zero');
  return a / b;
}
`;
