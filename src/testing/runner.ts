import { runProcess, sanitizeEnv } from '../tools/exec.js';
import { parseTestCounts } from '../factory/status.js';
import type { CommandResult, CommandSpec, TestRound } from '../types/index.js';

export async function runCommand(spec: CommandSpec, cwd: string, timeoutMs: number, signal?: AbortSignal): Promise<CommandResult> {
  // Secrets are stripped from the environment; CI=1 keeps tools non-interactive.
  const env = { ...sanitizeEnv(), CI: '1', FORCE_COLOR: '0', NO_COLOR: '1' };
  const r = await runProcess(spec.command, [], { cwd, timeoutMs, shell: true, env, signal });
  const exitCode = r.spawnError ? null : r.exitCode;
  return {
    spec,
    exitCode,
    stdout: r.stdout,
    stderr: r.spawnError ? `${r.stderr}\n[spawn error] ${r.spawnError}` : r.stderr,
    durationMs: r.durationMs,
    timedOut: r.timedOut,
    passed: exitCode === 0 && !r.timedOut && !r.cancelled,
  };
}

/** Run build → lint → test in order. All are executed even if an earlier one fails, so the fixer sees everything. */
export async function runChecks(specs: CommandSpec[], cwd: string, timeoutMs: number, signal?: AbortSignal): Promise<CommandResult[]> {
  const order = { build: 0, lint: 1, test: 2, install: -1 } as const;
  const checks = specs.filter((s) => s.kind !== 'install').sort((a, b) => order[a.kind] - order[b.kind]);
  const results: CommandResult[] = [];
  for (const s of checks) {
    if (signal?.aborted) break;
    results.push(await runCommand(s, cwd, timeoutMs, signal));
  }
  return results;
}

/**
 * A round passes when: at least one test command ran and passed, and every check that was passing
 * in the baseline (before any change) still passes. Checks already red at baseline are reported but
 * don't block — they aren't ours to fix.
 */
export function evaluateRound(round: number, results: CommandResult[], baseline: CommandResult[]): TestRound {
  const failures: string[] = [];
  const baselinePassed = new Set(baseline.filter((b) => b.passed).map((b) => b.spec.name));
  const tests = results.filter((r) => r.spec.kind === 'test');
  if (tests.length === 0) failures.push('No test command was discovered/run — cannot verify the change.');
  for (const r of results) {
    if (r.passed) continue;
    const base = baseline.find((b) => b.spec.name === r.spec.name);
    const preexisting = !!base && !baselinePassed.has(r.spec.name);
    if (preexisting && r.spec.kind !== 'test') continue;
    if (preexisting && r.spec.kind === 'test' && base && !r.timedOut) {
      // The suite was already red before any change: judge by counts. No more failures, no fewer passes.
      const now = parseTestCounts(`${r.stdout}\n${r.stderr}`);
      const was = parseTestCounts(`${base.stdout}\n${base.stderr}`);
      if (now && was) {
        if (now.total - now.passed <= was.total - was.passed && now.passed >= was.passed) continue;
        failures.push(`test "${r.spec.name}": ${now.total - now.passed} failing now vs ${was.total - was.passed} before any change`);
        continue;
      }
      failures.push(`test "${r.spec.name}" was already failing before any change and its results can't be counted — cannot verify`);
      continue;
    }
    failures.push(`${r.spec.kind} "${r.spec.name}" failed (${r.timedOut ? 'timeout' : `exit ${r.exitCode}`})`);
  }
  return { round, results, passed: failures.length === 0, failures };
}
