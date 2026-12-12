import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { randomBytes } from 'node:crypto';
import type { AIProvider, AIResult, RepoAnalysis, RunInput, RunReport, RunState, CommandResult } from '../types/index.js';
import type { FactoryConfig } from './config.js';
import { RunLogger } from './logger.js';
import { analyzeRepository, isTestFile } from '../repository/analyzer.js';
import { createPlan, implementPlan } from './implementation.js';
import { repair } from './selfCorrection.js';
import { enforceTestIntegrity } from './guard.js';
import { runCommand, runChecks, evaluateRound } from '../testing/runner.js';
import { renderMarkdown } from '../reporting/report.js';
import * as G from '../tools/git.js';

export type RunListener = (state: RunState, runId: string) => void;

const ALLOWED: Record<RunState, RunState[]> = {
  IDLE: ['ANALYZING', 'FAILED'],
  ANALYZING: ['PLANNING', 'FAILED'],
  PLANNING: ['IMPLEMENTING', 'FAILED'],
  IMPLEMENTING: ['TESTING', 'FAILED'],
  TESTING: ['FIXING', 'COMPLETED', 'FAILED'],
  FIXING: ['TESTING', 'FAILED'],
  COMPLETED: [],
  FAILED: [],
};

export function newRunId(): string {
  const t = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14);
  return `${t}-${randomBytes(3).toString('hex')}`;
}

/** Independent of Express: give it input, get a report. */
export class Orchestrator {
  constructor(private cfg: FactoryConfig, private ai: AIProvider, private opts: { echo?: boolean; onState?: RunListener } = {}) {}

  async run(input: RunInput, runId = newRunId()): Promise<RunReport> {
    const started = Date.now();
    const runDir = join(this.cfg.homeDir, 'runs', runId);
    const workspaces = join(this.cfg.homeDir, 'workspaces');
    mkdirSync(runDir, { recursive: true });
    mkdirSync(workspaces, { recursive: true });
    const logger = new RunLogger(join(runDir, 'run.log'), this.opts.echo);
    const log = (m: string) => logger.log(m);

    let state: RunState = 'IDLE';
    const history: RunReport['stateHistory'] = [{ state, at: new Date().toISOString() }];
    const go = (next: RunState) => {
      if (!ALLOWED[state].includes(next)) throw new Error(`Illegal transition ${state} -> ${next}`);
      state = next;
      history.push({ state, at: new Date().toISOString() });
      log(`STATE → ${next}`);
      this.opts.onState?.(next, runId);
    };

    const report: RunReport = {
      runId, status: 'FAILED', featureRequest: input.featureRequest, repoPath: input.repoPath, provider: this.ai.name,
      baseline: [], rounds: [], repairCycles: 0, modifiedFiles: [], guardViolations: [], warnings: [], diff: '',
      stateHistory: history, aiCalls: [], startedAt: new Date(started).toISOString(), finishedAt: '', durationMs: 0, runDir,
    };

    const callAI = async (p: Promise<AIResult>, label: string): Promise<AIResult> => {
      const r = await p;
      report.aiCalls.push({ label, durationMs: r.durationMs, costUsd: r.costUsd, isError: r.isError });
      writeFileSync(join(runDir, `ai-${label}.json`), JSON.stringify(r.raw, null, 2));
      log(`AI ${label}: ${r.durationMs}ms turns=${r.numTurns ?? '?'} cost=$${r.costUsd ?? '?'} error=${r.isError} denials=${r.permissionDenials.length}`);
      if (r.isError) throw new Error(`AI call "${label}" returned an error: ${r.text.slice(0, 500)}`);
      return r;
    };

    let root: string | undefined;
    let wt: G.Worktree | undefined;
    try {
      log(`Run ${runId} started. repo=${input.repoPath}`);
      log(`Feature request: ${input.featureRequest}`);
      if (!input.featureRequest.trim()) throw new Error('Feature request is empty');

      // ---- ANALYZING ------------------------------------------------------------------
      go('ANALYZING');
      const ready = await this.ai.checkReady();
      log(`Provider ${this.ai.name}: ${ready.detail}`);
      if (!ready.ready) throw new Error(ready.detail);

      root = await G.repoRoot(input.repoPath);
      report.repoPath = root;
      report.originalRepoWasDirty = await G.isDirty(root);
      if (report.originalRepoWasDirty) log('NOTE: original repo has uncommitted changes; they are untouched and NOT part of the isolated worktree (HEAD only).');
      wt = await G.createWorktree(root, join(workspaces, runId), runId);
      report.baseCommit = wt.baseCommit;
      report.branch = wt.branch;
      log(`Worktree ${wt.path} on ${wt.branch} @ ${wt.baseCommit.slice(0, 8)}`);

      const analysis: RepoAnalysis = await analyzeRepository(wt.path, input.featureRequest);
      report.analysis = analysis;
      log(`Analysis: ${analysis.fileCount} files, langs=${JSON.stringify(analysis.languages)}, commands=${analysis.commands.map((c) => c.command).join(' ; ')}`);

      for (const spec of analysis.commands.filter((c) => c.kind === 'install')) {
        const r = await runCommand(spec, wt.path, this.cfg.commandTimeoutMs);
        log(`install \`${spec.command}\` → exit ${r.exitCode}`);
        if (!r.passed) throw new Error(`Dependency install failed: ${(r.stderr || r.stdout).slice(-1500)}`);
      }
      report.baseline = await runChecks(analysis.commands, wt.path, this.cfg.commandTimeoutMs);
      for (const b of report.baseline) log(`baseline ${b.spec.kind} \`${b.spec.command}\` → ${b.passed ? 'PASS' : `FAIL (${b.exitCode})`}`);

      // ---- PLANNING -------------------------------------------------------------------
      go('PLANNING');
      const plan = await callAI(createPlan(this.ai, wt.path, analysis, input.featureRequest, this.cfg.aiTimeoutMs), 'plan');
      report.plan = plan.text;
      writeFileSync(join(runDir, 'plan.md'), plan.text);

      // ---- IMPLEMENTING ---------------------------------------------------------------
      go('IMPLEMENTING');
      await callAI(implementPlan(this.ai, wt.path, analysis, input.featureRequest, plan.text, this.cfg.aiTimeoutMs), 'implement');
      let violations = await enforceTestIntegrity(wt.path, wt.baseCommit);
      report.guardViolations.push(...violations);
      violations.forEach((v) => log(`GUARD: ${v}`));

      // ---- TESTING / FIXING loop -------------------------------------------------------
      let attempt = 0;
      for (;;) {
        go('TESTING');
        const results = await runChecks(analysis.commands, wt.path, this.cfg.commandTimeoutMs);
        const round = evaluateRound(attempt, results, report.baseline);
        report.rounds.push(round);
        for (const r of results) log(`round ${attempt} ${r.spec.kind} \`${r.spec.command}\` → ${r.passed ? 'PASS' : `FAIL (${r.timedOut ? 'timeout' : r.exitCode})`}`);
        if (round.passed) break;
        if (attempt >= this.cfg.maxRepairCycles) {
          throw new Error(`Verification still failing after ${attempt} repair cycle(s): ${round.failures.join('; ')}`);
        }
        const failed = results.filter((r: CommandResult) => !r.passed);
        if (failed.length === 0) throw new Error(round.failures.join('; ')); // e.g. no tests exist: AI can't fix that by repair
        attempt++;
        report.repairCycles = attempt;
        go('FIXING');
        await callAI(repair(this.ai, wt.path, analysis, input.featureRequest, plan.text, failed, attempt, violations, this.cfg.aiTimeoutMs), `fix-${attempt}`);
        violations = await enforceTestIntegrity(wt.path, wt.baseCommit);
        report.guardViolations.push(...violations);
        violations.forEach((v) => log(`GUARD: ${v}`));
      }

      report.modifiedFiles = await G.changedFiles(wt.path, wt.baseCommit);
      if (report.modifiedFiles.length === 0) throw new Error('Tests pass but the AI made no changes — feature was not implemented.');
      if (!report.modifiedFiles.some((f) => isTestFile(f.file))) {
        report.warnings.push("No test file was added or changed: the new behaviour is not covered by tests.");
        log("WARNING: " + report.warnings[report.warnings.length - 1]);
      }
      report.status = 'COMPLETED';
      go('COMPLETED');
    } catch (e) {
      report.failureReason = e instanceof Error ? e.message : String(e);
      log(`ERROR: ${report.failureReason}`);
      if (!["FAILED", "COMPLETED"].includes(state as RunState)) go("FAILED");
    } finally {
      try {
        if (wt) {
          report.modifiedFiles = await G.changedFiles(wt.path, wt.baseCommit);
          report.diff = await G.fullDiff(wt.path, wt.baseCommit);
          report.resultCommit = await G.commitAll(wt.path, `factory(${runId}): ${input.featureRequest.slice(0, 72)}\n\nStatus: ${report.status}`);
          log(`Result committed on branch ${wt.branch}: ${report.resultCommit ?? 'nothing to commit'}`);
          if (!this.cfg.keepWorkspace && root) {
            await G.removeWorktree(root, wt.path, workspaces);
            log('Worktree removed (branch kept).');
          }
        }
      } catch (e) {
        log(`Cleanup/finalize problem: ${e instanceof Error ? e.message : e}`);
      }
      report.finishedAt = new Date().toISOString();
      report.durationMs = Date.now() - started;
      writeFileSync(join(runDir, 'report.json'), JSON.stringify(report, null, 2));
      writeFileSync(join(runDir, 'report.md'), renderMarkdown(report));
      writeFileSync(join(runDir, 'diff.patch'), report.diff);
      log(`Run finished: ${report.status} in ${report.durationMs}ms. Report: ${join(runDir, 'report.md')}`);
    }
    return report;
  }
}
