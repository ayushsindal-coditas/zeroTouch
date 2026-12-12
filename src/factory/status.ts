/**
 * The factory's periodic status report — the exact shape from the buildathon brief, written by the factory itself:
 *
 *   # status · team agent-grid · 14:45
 *   task: 3 of 7 · cleaning costs
 *   station: test
 *   tests: 14 of 16 passing
 *   commits: 23 so far
 *   cost: $0.84 so far
 *   stuck on: nothing
 */
import type { CommandResult } from '../types/index.js';

export const STATIONS = ['understand', 'specify', 'plan', 'build', 'test', 'review', 'deploy', 'watch'] as const;
export type Station = (typeof STATIONS)[number] | 'done' | 'waiting';

export interface TestCounts { passed: number; total: number }

/** Best-effort pass/total extraction from common runners' summaries. Returns null if nothing recognizable. */
export function parseTestCounts(output: string): TestCounts | null {
  const s = output.replace(/\x1b\[[0-9;]*m/g, '');
  const sum = (rows: TestCounts[]) => (rows.length ? rows.reduce((a, b) => ({ passed: a.passed + b.passed, total: a.total + b.total })) : null);
  const all = (re: RegExp) => [...s.matchAll(re)];
  // node:test (TAP / spec reporter) — "# pass 14" / "# fail 2", "ℹ pass 14"
  const np = all(/^\s*(?:#|ℹ)\s*pass\s+(\d+)/gm), nf = all(/^\s*(?:#|ℹ)\s*fail\s+(\d+)/gm);
  if (np.length) {
    const p = np.reduce((a, m) => a + +m[1]!, 0), f = nf.reduce((a, m) => a + +m[1]!, 0);
    return { passed: p, total: p + f };
  }
  // jest / karma-jest — "Tests:       2 failed, 14 passed, 16 total" (one per project in a monorepo: summed)
  const jest = all(/Tests:\s+([^\n]*?)(\d+) total/g).map((m) => ({ passed: Number(/(\d+) passed/.exec(m[1]!)?.[1] ?? 0), total: +m[2]! }));
  if (jest.length) return sum(jest);
  // vitest — "Tests  2 failed | 14 passed (16)"
  const vi = all(/Tests\s+(?:[^\n]*?\|\s*)?(\d+) passed[^\n]*?\((\d+)\)/g).map((m) => ({ passed: +m[1]!, total: +m[2]! }));
  if (vi.length) return sum(vi);
  // karma — "Executed 16 of 16 (2 FAILED)" (last line per run)
  const ka = all(/Executed (\d+) of (\d+)(?: \((\d+) FAILED\))?[^\n]*(?:SUCCESS|FAILED|\))/g);
  if (ka.length) { const m = ka[ka.length - 1]!; const total = +m[2]!; return { passed: total - Number(m[3] ?? 0), total }; }
  // pytest — "=== 14 passed, 2 failed in 0.3s ==="
  const py = all(/=+ ([^=\n]*?(?:passed|failed)[^=\n]*?) in [\d.]+s/g).map((m) => {
    const n = (k: string) => Number(new RegExp(`(\\d+) ${k}`).exec(m[1]!)?.[1] ?? 0);
    return { passed: n('passed'), total: n('passed') + n('failed') + n('error') };
  });
  if (py.length) return sum(py);
  // go test -v
  const gp = (s.match(/^--- PASS/gm) ?? []).length, gf = (s.match(/^--- FAIL/gm) ?? []).length;
  if (gp + gf > 0) return { passed: gp, total: gp + gf };
  // mocha
  const mo = /(\d+) passing/.exec(s);
  if (mo) { const f = Number(/(\d+) failing/.exec(s)?.[1] ?? 0); return { passed: +mo[1]!, total: +mo[1]! + f }; }
  return null;
}

/** Sum counts across the test commands of one check round; commands without a summary count as 1 test each. */
export function countTests(results: CommandResult[]): TestCounts | null {
  const tests = results.filter((r) => r.spec.kind === 'test');
  if (!tests.length) return null;
  let passed = 0, total = 0;
  for (const r of tests) {
    const c = parseTestCounts(`${r.stdout}\n${r.stderr}`);
    if (c) { passed += c.passed; total += c.total; } else { total += 1; passed += r.passed ? 1 : 0; }
  }
  return { passed, total };
}

export interface StatusSnapshot {
  team: string;
  at: Date;
  taskIndex: number; // 1-based: issues finished + 1 (or current)
  taskTotal: number;
  taskTitle: string;
  station: string;
  tests: TestCounts | null;
  commits: number;
  costUsd: number;
  /** Real cost plus an estimate at paid rates for calls that reported none (free models). */
  estCostUsd?: number;
  tokens: { input: number; output: number };
  stuckOn: string[];
}

export function renderStatus(s: StatusSnapshot): string {
  const hh = String(s.at.getHours()).padStart(2, '0');
  const mm = String(s.at.getMinutes()).padStart(2, '0');
  const tok = s.tokens.input + s.tokens.output;
  const money = !s.costUsd && s.estCostUsd ? `~$${s.estCostUsd.toFixed(2)} est. at paid rates (free models)` : `$${s.costUsd.toFixed(2)}`;
  const cost = `${money} so far${tok ? ` (${fmtTokens(s.tokens.input)} in / ${fmtTokens(s.tokens.output)} out tokens)` : ''}`;
  return [
    `# status · team ${s.team} · ${hh}:${mm}`,
    `task: ${s.taskTotal ? `${Math.min(s.taskIndex, s.taskTotal)} of ${s.taskTotal}` : '0 of 0'} · ${s.taskTitle || '—'}`,
    `station: ${s.station}`,
    `tests: ${s.tests ? `${s.tests.passed} of ${s.tests.total} passing` : 'not run yet'}`,
    `commits: ${s.commits} so far`,
    `cost: ${cost}`,
    `stuck on: ${s.stuckOn.length ? s.stuckOn.join('; ') : 'nothing'}`,
  ].join('\n');
}

function fmtTokens(n: number): string {
  return n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M` : n >= 1000 ? `${Math.round(n / 1000)}k` : String(n);
}
