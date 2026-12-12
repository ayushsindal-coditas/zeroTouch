/**
 * The LEAD of the product factory — deterministic code, not an LLM (cheap, predictable, testable).
 *
 *   request ─▶ planner ─▶ [plan gate] ─▶ per issue, in parallel worktrees:
 *        tester (acceptance tests from the ticket) ─▶ builder (+repair loop) ─▶ checks ─▶ reviewer
 *        ─▶ CHANGES_REQUESTED? back to builder (max 2 rework rounds, then blocked)
 *        ─▶ [merge gate] ─▶ merge into the run's integration branch ─▶ re-check (revert on regression) ─▶ done
 *   ─▶ next stage unlocks ─▶ when every issue is done: deliver (fast-forward base) ─▶ report
 *
 * Every hand-off is written to the board (product-factory format). Agents only return text; the lead records it.
 * "Nobody marks their own homework": the tester writes tests from the ticket before any code exists, the builder
 * cannot change them (reverted), and a separate reviewer judges the diff against the ticket.
 */
import { existsSync, mkdirSync, writeFileSync, appendFileSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { linkInstalledDependencies } from '../tools/deps.js';
import type {
  AgentRole, AICallRecord, AIProvider, AIResult, CommandResult, CommandSpec, FactoryInput, FactoryPhase, FactoryReport,
  IssueDetail, IssueView, RepoAnalysis, ToolPermissions,
} from '../types/index.js';
import type { FactoryConfig } from '../core/config.js';
import { RunLogger } from '../core/logger.js';
import { analyzeRepository, isTestFile } from '../repository/analyzer.js';
import { contextBlock, editPermissions, PLAN_PERMISSIONS, testerPermissions } from '../core/implementation.js';
import { enforceTestIntegrity } from '../core/guard.js';
import { runCommand, runChecks, evaluateRound } from '../testing/runner.js';
import { discoverCommands } from '../testing/discovery.js';
import * as G from '../tools/git.js';
import { Board, splitBody, TERMINAL, type Issue } from './board.js';
import * as P from './prompts.js';
import { estimateCostUsd } from './pricing.js';
import { countTests, renderStatus, type TestCounts } from './status.js';
import { renderFactoryMarkdown } from '../reporting/factoryReport.js';
import { FLOOR_STAGES, FloorReporter, floorEvent, type FloorEventType, type FloorReporterOptions, type FloorState } from './floor.js';

export type ProviderFor = (role: AgentRole) => AIProvider;

interface IssueRuntime {
  wt: string;
  branch: string;
  base: string; // commit the branch started from
  installed: boolean;
  protectedTests: string[];
  testerCommit?: string;
  testerRevised: boolean;
  builderText: string;
  rework?: string; // must-fix list from the last review
  lastChecks: CommandResult[];
  awaitingShip: boolean;
}

interface PlannedIssue { title: string; body: string; stage?: number | null; priority?: string }
interface PlanJson { parent?: { title?: string; body?: string } | null; issues: PlannedIssue[]; openQuestions?: string[]; risks?: string[] }

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 32) || 'work';

export class Factory {
  readonly runId: string;
  phase: FactoryPhase = 'ANALYZING';
  readonly report: FactoryReport;
  board?: Board;

  private providerFor: ProviderFor;
  private logger: RunLogger;
  private runDir: string;
  private workspaces: string;
  private root = '';
  private integWt = '';
  private analysis?: RepoAnalysis;
  private scope = new Set<string>();
  private parentId?: string;
  private rt = new Map<string, IssueRuntime>();
  private stations = new Map<string, string>();
  private lastTests: TestCounts | null = null;
  private humanNotes = new Map<string, string>();
  private shipQueue = new Set<string>();
  private planApproved = false;
  private cancelled = false;
  /** Aborted on cancel: kills every running agent and command at once. */
  private abort = new AbortController();
  private waiters: (() => void)[] = [];
  private mergeChain: Promise<unknown> = Promise.resolve();
  private statusTimer?: NodeJS.Timeout;
  private requireApproval: boolean;
  private workArea = '';
  private floor?: FloorReporter;
  private humanInterventions = 0;
  private floorStage: string = FLOOR_STAGES[0]!;

  constructor(private cfg: FactoryConfig, ai: AIProvider | ProviderFor, private input: FactoryInput, runId: string, private opts: { echo?: boolean; onPhase?: (p: FactoryPhase) => void; floor?: FloorReporterOptions } = {}) {
    this.runId = runId;
    this.providerFor = typeof ai === 'function' ? ai : () => ai;
    this.requireApproval = input.requireApproval ?? cfg.requireApproval;
    this.runDir = join(cfg.homeDir, 'runs', runId);
    this.workspaces = cfg.workspacesDir;
    mkdirSync(this.runDir, { recursive: true });
    mkdirSync(join(this.workspaces, runId), { recursive: true });
    this.logger = new RunLogger(join(this.runDir, 'run.log'), opts.echo);
    if (cfg.floorUrl) this.floor = new FloorReporter(cfg.floorUrl, cfg.floorToken, (m) => this.log(m), opts.floor);
    this.report = {
      kind: 'factory', runId, status: 'FAILED', featureRequest: input.featureRequest, requireApproval: this.requireApproval,
      repoPath: input.repoPath, provider: this.providerFor('builder').name, issueIds: [], issues: [], openQuestions: [], risks: [],
      baseline: [], finalChecks: [], phaseHistory: [{ phase: 'ANALYZING', at: new Date().toISOString() }], aiCalls: [],
      totals: { costUsd: 0, estCostUsd: 0, tokensIn: 0, tokensOut: 0, commits: 0, aiCalls: 0 }, warnings: [], modifiedFiles: [], diff: '',
      lastStatus: '', startedAt: new Date().toISOString(), finishedAt: '', durationMs: 0, runDir: this.runDir,
    };
  }

  // ---------------------------------------------------------------- human controls (from the API / UI)

  approvePlan(): boolean {
    if (this.phase !== 'AWAITING_APPROVAL') return false;
    this.planApproved = true;
    this.human('Plan approved by a human');
    this.wake();
    return true;
  }

  /** Human approves merging a reviewer-approved issue (requireApproval mode). */
  ship(issueId: string): boolean {
    const id = issueId.toUpperCase();
    const st = this.rt.get(id);
    const issue = this.board?.has(id) ? this.board.get(id) : undefined;
    const parentReady = issue && id === this.parentId && issue.status === 'in_review';
    if (!st?.awaitingShip && !parentReady) return false;
    this.shipQueue.add(id);
    this.human(`Human approved shipping ${id}`);
    this.wake();
    return true;
  }

  /** Human answers a blocked issue: the answer goes on the board and the issue goes back to todo. */
  answer(issueId: string, text: string): boolean {
    const id = issueId.toUpperCase();
    if (!this.board || !this.scope.has(id) || !text.trim()) return false;
    const issue = this.board.get(id);
    if (issue.status !== 'blocked') return false;
    this.board.comment(id, text, 'human');
    this.humanNotes.set(id, text);
    if (issue.review_rounds >= 3) this.board.set(id, { review_rounds: 2 }, 'lead');
    this.board.setStatus(id, 'todo', { author: 'lead', note: 'Human answered; back in the queue.' });
    this.human(`Human answered blocked ${id}`);
    this.wake();
    return true;
  }

  /** Stop now: running agents and commands are killed, and the run ends as cancelled. */
  cancel(): void {
    if (this.cancelled) return;
    this.cancelled = true;
    this.log('Stop requested by a human: killing running agents and commands');
    this.writeStatus('stopping');
    this.abort.abort();
    this.wake();
  }

  private throwIfCancelled(): void {
    if (this.cancelled) throw new Error('Run cancelled by a human');
  }

  boardView(): IssueView[] {
    if (!this.board || !this.scope.size) return [];
    const all = this.board.all();
    return all.filter((i) => this.scope.has(i.id)).map((i) => this.view(i, all));
  }

  issueDetail(id: string): IssueDetail | null {
    if (!this.board || !this.scope.has(id.toUpperCase())) return null;
    const i = this.board.get(id);
    const { description, activity } = splitBody(i.body);
    return { ...this.view(i, this.board.all()), description, activity };
  }

  statusText(): string {
    return this.report.lastStatus || this.renderStatusNow();
  }

  // ---------------------------------------------------------------- main

  async run(): Promise<FactoryReport> {
    const started = Date.now();
    this.statusTimer = setInterval(() => this.writeStatus('tick'), this.cfg.statusIntervalMs);
    this.statusTimer.unref?.();
    if (this.floor) {
      void this.floor.send({ ...this.floorEvent('pipeline'), stages: [...FLOOR_STAGES], now: `Starting: ${this.input.featureRequest}`.slice(0, 200) });
      this.floor.startHeartbeat(() => this.floorEvent());
    }
    try {
      this.log(`Factory run ${this.runId} started. repo=${this.input.repoPath} requireApproval=${this.requireApproval}`);
      this.log(`Request: ${this.input.featureRequest}`);
      if (!this.input.featureRequest.trim()) throw new Error('Feature request is empty');

      await this.setup();
      await this.plan();
      if (this.requireApproval) {
        this.go('AWAITING_APPROVAL');
        this.writeStatus('awaiting plan approval');
        while (!this.planApproved && !this.cancelled) await this.humanSignal();
        if (this.cancelled) throw new Error('Run cancelled by a human before the plan was approved');
      }
      this.approvePlanOnBoard();
      this.go('RUNNING');
      await this.loop();
      await this.deliver();
    } catch (e) {
      this.report.failureReason = e instanceof Error ? e.message : String(e);
      this.log(`ERROR: ${this.report.failureReason}`);
    } finally {
      clearInterval(this.statusTimer);
      await this.finish(started);
    }
    return this.report;
  }

  private async setup(): Promise<void> {
    for (const role of ['planner', 'tester', 'builder', 'reviewer'] as const) {
      const ai = this.providerFor(role);
      const ready = await ai.checkReady();
      this.log(`Provider for ${role}: ${ai.name} — ${ready.detail}`);
      if (!ready.ready) throw new Error(ready.detail);
    }
    this.station('lead', 'understand');
    this.root = await G.repoRoot(this.input.repoPath);
    this.report.repoPath = this.root;
    const head = await G.resolveHead(this.root);
    if (!head) throw new Error(`Repository ${this.root} has no commits yet; make an initial commit first (e.g. git add -A && git commit -m "initial").`);
    this.report.baseCommit = head;
    this.report.baseBranch = (await G.currentBranch(this.root)) ?? head.slice(0, 12);

    // Board lives in the target repo's main checkout, shared by every worktree (product-factory layout).
    const common = await G.commonDir(this.root);
    this.board = new Board(join(dirname(common), '.factory')).init(this.cfg.boardPrefix, join(common, 'info'));
    this.report.boardDir = this.board.root;

    // Integration branch: issues branch from it and merge back into it. The user's checkout is never touched mid-run.
    const rel = relative(this.root, resolve(this.input.repoPath)).replace(/\\/g, '/');
    this.workArea = rel && !rel.startsWith('..') ? rel : '';
    this.report.integrationBranch = `factory/run-${this.runId}`;
    this.integWt = join(this.workspaces, this.runId, 'integration');
    await G.addBranchWorktree(this.root, this.integWt, this.report.integrationBranch, head);
    this.log(`Integration worktree ${this.integWt} on ${this.report.integrationBranch} @ ${head.slice(0, 8)}`);

    this.analysis = await analyzeRepository(this.integWt, this.input.featureRequest);
    this.report.analysis = this.analysis;
    this.log(`Analysis: ${this.analysis.fileCount} files, commands=${this.analysis.commands.map((c) => c.command).join(' ; ') || 'none'}`);
    if (!this.analysis.commands.some((c) => c.kind === 'test')) {
      this.report.warnings.push('No test command was discovered in this repository; changes cannot be verified by tests.');
    }
    await this.install(this.integWt);
    this.log(`Baseline checks started: ${this.analysis.commands.filter((c) => c.kind !== 'install').map((c) => c.command).join(' ; ') || 'none'}`);
    this.report.baseline = await runChecks(this.analysis.commands, this.integWt, this.cfg.commandTimeoutMs, this.abort.signal);
    this.throwIfCancelled();
    for (const b of this.report.baseline) this.log(`baseline ${b.spec.kind} \`${b.spec.command}\` → ${b.passed ? 'PASS' : `FAIL (${b.exitCode})`}`);
    this.lastTests = countTests(this.report.baseline);
  }

  private async install(wt: string): Promise<void> {
    const linked = await linkInstalledDependencies(this.root, wt).catch((e) => { this.log(`dependency linking failed: ${e}`); return [] as string[]; });
    if (linked.length) {
      this.log(`Reusing installed dependencies from the original checkout (linked ${linked.join(', ')}); install skipped`);
      return;
    }
    for (const spec of this.analysis!.commands.filter((c) => c.kind === 'install')) {
      this.log(`install \`${spec.command}\` started in ${wt} (can take minutes on a big repo)`);
      const r = await runCommand(spec, wt, this.cfg.commandTimeoutMs, this.abort.signal);
      this.throwIfCancelled();
      this.log(`install \`${spec.command}\` in ${wt} → exit ${r.exitCode}`);
      if (!r.passed) throw new Error(`Dependency install failed: ${(r.stderr || r.stdout).slice(-1500)}`);
    }
  }

  /** Verification commands as the worktree stands now (tracked + new untracked files). */
  private async discoverIn(wt: string): Promise<CommandSpec[]> {
    const files = (await G.git(wt, ['ls-files', '--cached', '--others', '--exclude-standard'])).split('\n').filter(Boolean);
    return discoverCommands(wt, files).commands;
  }

  /** Run install commands discovery reports (only when deps were added and aren't installed yet). Failures come back as results. */
  private async installNew(cmds: CommandSpec[], wt: string): Promise<CommandResult[]> {
    const out: CommandResult[] = [];
    for (const spec of cmds.filter((c) => c.kind === 'install')) {
      this.log(`install \`${spec.command}\` started in ${wt}`);
      const r = await runCommand(spec, wt, this.cfg.commandTimeoutMs, this.abort.signal);
      this.throwIfCancelled();
      this.log(`install \`${spec.command}\` in ${wt} → exit ${r.exitCode}`);
      if (!r.passed) out.push(r);
    }
    return out;
  }

  // ---------------------------------------------------------------- planner

  private async plan(): Promise<void> {
    this.go('PLANNING');
    this.station('lead', 'specify');
    const board = this.board!;
    const prompt = P.plannerPrompt(this.input.featureRequest, this.context());
    let plan: PlanJson | null = null;
    let text = '';
    for (let attempt = 0; attempt < 2 && !plan; attempt++) {
      const r = await this.call('planner', attempt ? 'planner-retry' : 'planner', attempt ? `${prompt}\n\n---\n${P.plannerRetryPrompt(text)}` : prompt, PLAN_PERMISSIONS, this.integWt);
      text = r.text;
      plan = parsePlan(text);
      if (!plan) this.log(`Planner output not parseable (attempt ${attempt + 1})`);
    }
    if (!plan) {
      this.report.warnings.push('Planner did not return a parseable plan; the request was filed as a single issue verbatim.');
      plan = {
        parent: null,
        issues: [{ title: firstLine(this.input.featureRequest), body: `## User request\n${this.input.featureRequest}\n\n## Acceptance criteria\n- [ ] The request above is implemented as described\n- [ ] Tests cover the new behavior\n- [ ] Existing checks still pass` }],
        openQuestions: [], risks: [],
      };
    }
    this.report.openQuestions = (plan.openQuestions ?? []).filter(Boolean);
    this.report.risks = (plan.risks ?? []).filter(Boolean);
    writeFileSync(join(this.runDir, 'plan.json'), JSON.stringify(plan, null, 2));

    const pri = (p?: string) => (['urgent', 'high', 'medium', 'low', 'none'].includes(p ?? '') ? p : 'none') as 'none';
    const lines: string[] = [];
    if (plan.issues.length === 1) {
      const it = plan.issues[0]!;
      const i = board.create({ title: it.title, body: it.body, priority: pri(it.priority), status: 'backlog', author: 'planner' });
      this.scope.add(i.id);
      lines.push(`- ${i.id} ${i.title} (single)`);
    } else {
      const parent = board.create({
        title: plan.parent?.title || firstLine(this.input.featureRequest),
        body: plan.parent?.body || `## User request\n${this.input.featureRequest}`,
        status: 'backlog', author: 'planner',
      });
      this.parentId = parent.id;
      this.scope.add(parent.id);
      lines.push(`- ${parent.id} ${parent.title} (parent)`);
      for (const it of plan.issues) {
        const stage = typeof it.stage === 'number' && it.stage > 0 ? Math.floor(it.stage) : undefined;
        const c = board.create({ title: it.title, body: it.body, parent: parent.id, stage, priority: pri(it.priority), status: 'backlog', author: 'planner' });
        this.scope.add(c.id);
        lines.push(`- ${c.id} ${c.title}${stage ? ` — stage ${stage}` : ''}`);
      }
    }
    this.report.issueIds = [...this.scope];
    const summary = `PLAN\n${lines.join('\n')}\nOPEN QUESTIONS\n${bullets(this.report.openQuestions)}\nRISKS\n${bullets(this.report.risks)}`;
    board.comment(this.rootIssueId(), summary, 'planner');
    this.log(`Plan:\n${summary}`);
    this.station('lead', 'plan');
  }

  private approvePlanOnBoard(): void {
    const board = this.board!;
    const who = this.requireApproval ? 'Plan approved by human.' : 'Plan auto-approved (autonomous mode — no human gate).';
    const q = this.report.openQuestions.length && !this.requireApproval
      ? `\n\nOpen questions were not answered by a human; agents proceed with the assumptions stated in each issue:\n${bullets(this.report.openQuestions)}` : '';
    for (const id of this.dispatchable()) board.setStatus(id, 'todo', { author: 'lead' });
    if (this.parentId) board.setStatus(this.parentId, 'in_progress', { author: 'lead', note: `Tracking ${this.dispatchable().length} sub-issues.` });
    board.comment(this.rootIssueId(), who + q, 'lead');
  }

  // ---------------------------------------------------------------- scheduling loop

  private async loop(): Promise<void> {
    const board = this.board!;
    const running = new Map<string, Promise<void>>();
    const launch = (id: string, fn: () => Promise<void>) => {
      const p = fn()
        .catch((e) => this.failIssue(id, e))
        .finally(() => { running.delete(id); this.stations.delete(id); this.writeStatus(`${id} finished a step`); this.floor?.push(this.floorEvent('stage_change')); });
      running.set(id, p);
    };

    for (;;) {
      if (this.cancelled) {
        await Promise.allSettled(running.values());
        this.throwIfCancelled();
      }
      for (const id of [...this.shipQueue]) {
        if (running.has(id)) continue;
        this.shipQueue.delete(id);
        launch(id, () => this.shipIssue(id, 'human'));
      }
      const ready = board.ready(this.scope).filter((i) => !running.has(i.id) && i.id !== this.parentId);
      for (const i of ready) {
        if (running.size >= this.cfg.parallel) break;
        launch(i.id, () => this.processIssue(i.id));
      }
      if (running.size) {
        await Promise.race([...running.values(), this.humanSignal()]);
        continue;
      }
      await this.maybeCloseParent();
      const open = board.all().filter((i) => this.scope.has(i.id) && !TERMINAL.has(i.status));
      if (!open.length) return;
      const needsHuman = open.filter((i) => i.status === 'blocked' || this.rt.get(i.id)?.awaitingShip || (i.id === this.parentId && i.status === 'in_review'));
      if (this.requireApproval && needsHuman.length) {
        this.go('AWAITING_HUMAN');
        this.writeStatus('waiting for a human');
        await this.humanSignal();
        if (this.phase === 'AWAITING_HUMAN') this.go('RUNNING');
        continue;
      }
      // Autonomous mode: nothing runnable is left; whatever is open is stuck.
      this.log(`Nothing left to dispatch; open issues: ${open.map((i) => `${i.id}(${i.status})`).join(', ')}`);
      return;
    }
  }

  // ---------------------------------------------------------------- one issue: test → build → review

  private async processIssue(id: string): Promise<void> {
    const board = this.board!;
    const issue = board.get(id);
    const st = await this.ensureRuntime(issue);
    const rework = issue.review_rounds > 0;
    board.setStatus(id, 'in_progress', { author: 'builder', note: rework ? `Rework after review round ${issue.review_rounds}.` : `Working on branch \`${st.branch}\`.` });

    // ---- TESTER: acceptance tests from the ticket, before any code exists (first pass only)
    if (!st.testerCommit && !rework && this.analysis!.commands.some((c) => c.kind === 'test')) {
      await this.runTester(issue, st);
    }

    // ---- BUILDER (+ repair loop)
    const built = await this.runBuilder(issue, st);
    if (!built.passed) {
      board.comment(id, `## Result\nCould not make the checks pass after ${built.attempts} repair attempt(s).\n\n**Branch:** ${st.branch}\n**Failing:**\n${built.failures.map((f) => `- ${f}`).join('\n')}\n\n**Builder said:**\n${tail(st.builderText, 1500)}`, 'builder');
      board.setStatus(id, 'blocked', { author: 'builder', note: `Checks still failing: ${built.failures.join('; ')}` });
      return;
    }
    const sha = await G.commitAll(st.wt, `${id}: ${issue.title}${rework ? ` (rework ${issue.review_rounds})` : ''}`);
    if (sha) this.report.totals.commits++;
    board.set(id, { branch: st.branch }, 'builder');
    board.comment(id, this.builderReport(issue, st, built.violations), 'builder');
    board.setStatus(id, 'in_review', { author: 'builder' });

    // ---- REVIEWER (a different agent with different instructions)
    const verdict = await this.runReviewer(board.get(id), st);
    const fresh = board.get(id);
    if (verdict.approve) {
      st.rework = undefined;
      if (this.requireApproval) {
        st.awaitingShip = true;
        board.comment(id, `Reviewer approved; awaiting human. Branch \`${st.branch}\` — verify with: ${this.verifyHint()}`, 'lead');
        return;
      }
      await this.shipIssue(id, 'gate');
      return;
    }
    const rounds = fresh.review_rounds + 1;
    board.set(id, { review_rounds: rounds }, 'lead');
    if (rounds >= 3) {
      board.comment(id, `Two review rounds didn't settle this; needs a human decision.\n\nOpen items:\n${verdict.mustFix}`, 'lead');
      board.setStatus(id, 'blocked', { author: 'lead' });
      return;
    }
    st.rework = verdict.mustFix;
    board.setStatus(id, 'todo', { author: 'lead', note: `Rework: see review round ${rounds}.` });
  }

  private async ensureRuntime(issue: Issue): Promise<IssueRuntime> {
    let st = this.rt.get(issue.id);
    if (st && existsSync(st.wt)) return st;
    const branch = issue.branch ?? `factory/${issue.id}-${slug(issue.title)}`;
    const wt = join(this.workspaces, this.runId, issue.id);
    const from = await G.headCommit(this.integWt); // later stages see earlier merged stages
    await G.addBranchWorktree(this.root, wt, branch, from);
    const base = (await G.git(wt, ['merge-base', 'HEAD', from])).trim();
    st = { wt, branch, base, installed: false, protectedTests: [], testerRevised: false, builderText: '', lastChecks: [], awaitingShip: false, ...(st ? { protectedTests: st.protectedTests, testerCommit: st.testerCommit, rework: st.rework } : {}) };
    this.rt.set(issue.id, st);
    this.board!.set(issue.id, { branch, assignee: 'builder' }, 'lead');
    this.log(`${issue.id}: worktree ${wt} on ${branch} from ${from.slice(0, 8)}`);
    await this.install(wt);
    st.installed = true;
    return st;
  }

  private issueBlock(issue: Issue): string {
    const { description } = splitBody(issue.body);
    let parent: { id: string; title: string; description: string } | undefined;
    if (issue.parent && this.board!.has(issue.parent)) {
      const p = this.board!.get(issue.parent);
      parent = { id: p.id, title: p.title, description: splitBody(p.body).description };
    }
    const note = this.humanNotes.get(issue.id);
    return P.issueBlock(issue.id, issue.title, description, parent) + (note ? `\n## Answer from a human\n${note}\n` : '');
  }

  private async runTester(issue: Issue, st: IssueRuntime): Promise<void> {
    const board = this.board!;
    this.station(issue.id, 'test');
    const a = this.analysis!;
    const testCmd = a.commands.find((c) => c.kind === 'test')?.command;
    const r = await this.call('tester', `${issue.id}-tester`, P.testerPrompt(this.issueBlock(issue), this.context(), testCmd, a.testFiles), testerPermissions(a), st.wt, issue.id);
    // The tester may only add tests: anything else it touched is thrown away.
    const changes = await G.pendingChanges(st.wt);
    const nonTest = changes.filter((c) => !isTestFile(c.file));
    if (nonTest.length) await G.discardPaths(st.wt, nonTest);
    const violations = await enforceTestIntegrity(st.wt, st.base);
    const tests = (await G.pendingChanges(st.wt)).filter((c) => c.status !== 'D' && isTestFile(c.file)).map((c) => c.file);
    const notes: string[] = [];
    if (nonTest.length) notes.push(`Discarded non-test edits: ${nonTest.map((c) => c.file).join(', ')}`);
    notes.push(...violations);
    if (!tests.length) {
      board.comment(issue.id, `## Acceptance tests\nNo acceptance tests were produced; the builder's own tests and the reviewer must cover this issue.\n\n${tail(r.text, 1500)}${notes.length ? `\n\n${notes.map((n) => `- ${n}`).join('\n')}` : ''}`, 'tester');
      return;
    }
    const sha = await G.commitAll(st.wt, `${issue.id}: acceptance tests (tester)`);
    if (sha) { this.report.totals.commits++; st.testerCommit = sha; st.protectedTests = tests; }
    const red = await runChecks(a.commands.filter((c) => c.kind === 'test'), st.wt, this.cfg.commandTimeoutMs, this.abort.signal);
    this.throwIfCancelled();
    const counts = countTests(red);
    if (counts) this.lastTests = counts;
    board.comment(issue.id, `## Acceptance tests\nWritten from the ticket before any code exists. The builder cannot change these files.\n\n**Files:**\n${tests.map((t) => `- ${t}`).join('\n')}\n**Before build:** ${counts ? `${counts.passed} of ${counts.total} passing` : red.every((x) => x.passed) ? 'passing' : 'failing'} (expected to fail until the feature exists)\n\n${tail(r.text, 2000)}${notes.length ? `\n\n**Guard:**\n${notes.map((n) => `- ${n}`).join('\n')}` : ''}`, 'tester');
  }

  /** Revert any change to pre-existing tests or to the tester's acceptance tests. */
  private async guard(st: IssueRuntime): Promise<string[]> {
    const v = await enforceTestIntegrity(st.wt, st.base);
    if (st.testerCommit) {
      for (const f of st.protectedTests) {
        const want = await G.fileAt(st.wt, st.testerCommit, f);
        const p = join(st.wt, f);
        const have = existsSync(p) ? readFileSync(p, 'utf8') : null;
        if (want !== null && have !== want) {
          await G.restoreFrom(st.wt, st.testerCommit, f);
          v.push(`Changed acceptance test ${f} written by the tester — restored (the builder may not edit it)`);
        }
      }
    }
    return v;
  }

  private async runBuilder(issue: Issue, st: IssueRuntime): Promise<{ passed: boolean; attempts: number; failures: string[]; violations: string[] }> {
    const a = this.analysis!;
    const round = issue.review_rounds;
    this.station(issue.id, 'build');
    const ctx = a.commands.some((c) => c.kind === 'test') ? this.context() : `${this.context()}\n\n${P.NO_TEST_SETUP}`;
    const r = await this.call('builder', `${issue.id}-build${round ? `-r${round}` : ''}`, P.builderPrompt(this.issueBlock(issue), ctx, st.protectedTests, st.rework), editPermissions(a), st.wt, issue.id);
    st.builderText = r.text;
    let violations = await this.guard(st);
    const allViolations = [...violations];
    let extra = 0;
    for (let attempt = 0; ; attempt++) {
      this.station(issue.id, 'test');
      this.log(`${issue.id} running checks (attempt ${attempt})`);
      // Re-discover: the builder may have added the repo's first test setup (e.g. a package.json "test" script).
      const cmds = await this.discoverIn(st.wt);
      const results = [...(await this.installNew(cmds, st.wt)), ...(await runChecks(cmds, st.wt, this.cfg.commandTimeoutMs, this.abort.signal))];
      this.throwIfCancelled();
      st.lastChecks = results;
      const counts = countTests(results);
      if (counts) this.lastTests = counts;
      const ev = evaluateRound(attempt, results, this.report.baseline);
      this.log(`${issue.id} checks (attempt ${attempt}): ${ev.passed ? 'PASS' : ev.failures.join('; ')}`);
      if (ev.passed) return { passed: true, attempts: attempt, failures: [], violations: allViolations };
      const failed = results.filter((x) => !x.passed);
      const noTests = !cmds.some((c) => c.kind === 'test');
      if (!failed.length && !noTests) return { passed: false, attempts: attempt, failures: ev.failures, violations: allViolations };
      if (attempt >= this.cfg.maxRepairCycles + extra) {
        // Second opinion on the tests: if the builder disputes them, the tester gets one chance to fix wrong tests.
        if (st.testerCommit && !st.testerRevised && /TEST_DISPUTE/i.test(st.builderText)) {
          st.testerRevised = true;
          await this.reviseTests(issue, st, P.failureContext(failed));
          extra++;
          continue;
        }
        return { passed: false, attempts: attempt, failures: ev.failures, violations: allViolations };
      }
      this.station(issue.id, 'build');
      const failureText = [noTests ? P.NO_TEST_SETUP : '', P.failureContext(failed)].filter(Boolean).join('\n\n');
      const fix = await this.call('builder', `${issue.id}-fix${round ? `-r${round}` : ''}-${attempt + 1}`, P.repairPrompt(this.issueBlock(issue), this.context(), st.protectedTests, failureText, attempt + 1, violations), editPermissions(a), st.wt, issue.id);
      st.builderText = `${st.builderText}\n\n${fix.text}`;
      violations = await this.guard(st);
      allViolations.push(...violations);
    }
  }

  private async reviseTests(issue: Issue, st: IssueRuntime, failures: string): Promise<void> {
    this.station(issue.id, 'test');
    // Park the builder's work, let the tester edit only its own files, then re-protect them.
    const builderWip = await G.commitAll(st.wt, `${issue.id}: wip (before tester revision)`);
    if (builderWip) this.report.totals.commits++;
    const r = await this.call('tester', `${issue.id}-tester-revise`, P.testerRevisePrompt(this.issueBlock(issue), failures, st.builderText), testerPermissions(this.analysis!), st.wt, issue.id);
    const changes = await G.pendingChanges(st.wt);
    const outside = changes.filter((c) => !st.protectedTests.includes(c.file));
    if (outside.length) await G.discardPaths(st.wt, outside);
    const sha = await G.commitAll(st.wt, `${issue.id}: acceptance tests revised (tester)`);
    if (sha) { this.report.totals.commits++; st.testerCommit = sha; }
    this.board!.comment(issue.id, `## Acceptance tests revised\nThe builder disputed the tests; the tester re-read the ticket.\n\n${tail(r.text, 2000)}`, 'tester');
  }

  private builderReport(issue: Issue, st: IssueRuntime, violations: string[]): string {
    const checks = st.lastChecks.map((c) => `\`${c.spec.command}\` → ${c.passed ? 'pass' : `FAIL (${c.timedOut ? 'timeout' : c.exitCode})`}`).join('; ') || 'none discovered';
    const counts = countTests(st.lastChecks);
    return `${st.builderText.includes('## Result') ? tail(st.builderText.slice(st.builderText.lastIndexOf('## Result')), 4000) : `## Result\n${tail(st.builderText, 3000)}`}

**Branch:** ${st.branch}   **PR:** none: local factory, merged by the gate
**Checks:** ${checks}${counts ? ` — tests ${counts.passed} of ${counts.total} passing` : ''}
**How to verify:** ${this.verifyHint()} on branch \`${st.branch}\`
${violations.length ? `**Guard (reverted edits):**\n${violations.map((v) => `- ${v}`).join('\n')}` : '**Guard:** no test was weakened'}`;
  }

  private async runReviewer(issue: Issue, st: IssueRuntime): Promise<{ approve: boolean; mustFix: string }> {
    this.station(issue.id, 'review');
    const board = this.board!;
    const round = issue.review_rounds + 1;
    const checksGreen = evaluateRound(0, st.lastChecks, this.report.baseline).passed;
    const previous = splitBody(issue.body).activity.filter((x) => x.author === 'reviewer').map((x) => x.text).join('\n\n');
    const prompt = P.reviewerPrompt({
      issue: this.issueBlock(issue), round, branch: st.branch, base: st.base.slice(0, 12),
      diffStat: await G.diffRange(st.wt, st.base, 'HEAD', true), diff: await G.diffRange(st.wt, st.base, 'HEAD'),
      checks: st.lastChecks.map((c) => `- \`${c.spec.command}\` (${c.spec.kind}) → ${c.passed ? 'PASS' : `FAIL\n\`\`\`\n${tail(`${c.stdout}\n${c.stderr}`, 1500)}\n\`\`\``}`).join('\n') || 'none',
      protectedTests: st.protectedTests, previousReviews: previous, builderReport: st.builderText,
    });
    let verdict: 'APPROVE' | 'CHANGES_REQUESTED' | null = null;
    let text = '';
    for (let attempt = 0; attempt < 2 && !verdict; attempt++) {
      const r = await this.call('reviewer', `${issue.id}-review-${round}${attempt ? '-retry' : ''}`, attempt ? `${prompt}\n\n---\n${P.reviewerRetryPrompt()}` : prompt, PLAN_PERMISSIONS, st.wt, issue.id);
      text = r.text;
      verdict = parseVerdict(text);
    }
    if (!verdict) {
      verdict = checksGreen ? 'APPROVE' : 'CHANGES_REQUESTED';
      text = `## Review — round ${round}\nVERDICT: ${verdict}\n\n(The reviewer gave no parseable verdict twice; the gate decided on the checks alone.)\n\n${tail(text, 2000)}`;
    }
    let mustFix = extractMustFix(text);
    if (verdict === 'APPROVE' && !checksGreen) {
      // Gate: an approval never overrides red checks.
      verdict = 'CHANGES_REQUESTED';
      mustFix = `Checks are failing:\n${P.failureContext(st.lastChecks)}`;
      text += '\n\n**Gate:** reviewer approved but the factory checks are red — treated as CHANGES_REQUESTED.';
    }
    const at = text.indexOf('## Review');
    board.comment(issue.id, at >= 0 ? text.slice(at) : `## Review — round ${round}\n${text}`, 'reviewer');
    this.log(`${issue.id} review round ${round}: ${verdict}`);
    return { approve: verdict === 'APPROVE', mustFix: mustFix || tail(text, 3000) };
  }

  // ---------------------------------------------------------------- ship: merge gate → integration branch → re-check

  private shipIssue(id: string, by: 'gate' | 'human'): Promise<void> {
    const next = this.mergeChain.then(() => this.doShip(id, by));
    this.mergeChain = next.catch(() => undefined);
    return next;
  }

  private async doShip(id: string, by: 'gate' | 'human'): Promise<void> {
    const board = this.board!;
    const issue = board.get(id);
    if (id === this.parentId) {
      board.setStatus(id, 'done', { author: by, humanApproved: true, note: 'All sub-issues shipped.' });
      return;
    }
    const st = this.rt.get(id);
    if (!st) throw new Error(`${id} has no branch to ship`);
    st.awaitingShip = false;
    this.station(id, 'deploy');
    const before = await G.headCommit(this.integWt);
    const m = await G.mergeNoFf(this.integWt, st.branch, `${id}: merge ${issue.title}`);
    if (!m.ok) {
      board.comment(id, `Merge into \`${this.report.integrationBranch}\` failed — conflicting files:\n${m.conflicts.map((f) => `- ${f}`).join('\n')}`, 'lead');
      board.setStatus(id, 'blocked', { author: 'lead' });
      return;
    }
    this.report.totals.commits++;
    // Watch: everything that worked before must still work after the merge.
    this.station(id, 'watch');
    this.log(`${id} merged; re-running every check on ${this.report.integrationBranch}`);
    const cmds = await this.discoverIn(this.integWt);
    const results = [...(await this.installNew(cmds, this.integWt)), ...(await runChecks(cmds, this.integWt, this.cfg.commandTimeoutMs, this.abort.signal))];
    this.throwIfCancelled();
    const ev = evaluateRound(0, results, this.report.baseline);
    const counts = countTests(results);
    if (counts) this.lastTests = counts;
    if (!ev.passed) {
      await G.resetHard(this.integWt, before);
      this.report.totals.commits--;
      board.comment(id, `Post-merge checks failed on \`${this.report.integrationBranch}\`; the merge was rolled back.\n${ev.failures.map((f) => `- ${f}`).join('\n')}\n\n${P.failureContext(results)}`, 'lead');
      board.setStatus(id, 'blocked', { author: 'lead' });
      return;
    }
    this.report.finalChecks = results;
    // Later issues (tester, builder permissions, repo facts) see commands this merge introduced.
    this.analysis!.commands = cmds;
    board.setStatus(id, 'done', {
      author: by, humanApproved: true,
      note: by === 'gate'
        ? `Merged into \`${this.report.integrationBranch}\` (${m.commit?.slice(0, 8)}). Gate: reviewer APPROVE + checks green${counts ? ` (${counts.passed}/${counts.total} tests)` : ''}. Autonomous mode — no human gate.`
        : `Merged into \`${this.report.integrationBranch}\` (${m.commit?.slice(0, 8)}) after human approval.`,
    });
    if (!this.cfg.keepWorkspace) {
      await G.removeWorktree(this.root, st.wt, this.workspaces).catch((e) => this.log(`cleanup ${id}: ${e}`));
    }
    await this.maybeCloseParent();
  }

  private async maybeCloseParent(): Promise<void> {
    const board = this.board!;
    if (!this.parentId) return;
    const parent = board.get(this.parentId);
    if (TERMINAL.has(parent.status) || parent.status === 'in_review') return;
    const kids = board.children(this.parentId);
    if (!kids.length || !kids.every((k) => TERMINAL.has(k.status))) return;
    const shipped = kids.filter((k) => k.status === 'done').map((k) => `- ${k.id} ${k.title}`);
    const cancelled = kids.filter((k) => k.status === 'cancelled').map((k) => `- ${k.id} ${k.title}`);
    board.comment(this.parentId, `## Summary\n**Shipped:**\n${shipped.join('\n') || '- nothing'}\n${cancelled.length ? `**Cancelled:**\n${cancelled.join('\n')}\n` : ''}`, 'lead');
    if (this.requireApproval) board.setStatus(this.parentId, 'in_review', { author: 'lead', note: 'All sub-issues finished; awaiting human.' });
    else board.setStatus(this.parentId, 'done', { author: 'gate', humanApproved: true, note: 'All sub-issues shipped (autonomous mode).' });
  }

  private async failIssue(id: string, e: unknown): Promise<void> {
    const msg = e instanceof Error ? e.message : String(e);
    this.log(`${id} crashed: ${msg}`);
    try {
      this.board!.comment(id, `The run for this issue stopped with an error:\n\n\`\`\`\n${msg.slice(0, 2000)}\n\`\`\``, 'lead');
      this.board!.setStatus(id, 'blocked', { author: 'lead' });
    } catch (e2) { this.log(`could not record failure for ${id}: ${e2}`); }
  }

  // ---------------------------------------------------------------- delivery + report

  private async deliver(): Promise<void> {
    const board = this.board!;
    const issues = board.all().filter((i) => this.scope.has(i.id));
    const notDone = issues.filter((i) => i.status !== 'done');
    const integ = this.report.integrationBranch!;
    const tip = await G.headCommit(this.integWt);
    if (notDone.length) {
      this.report.delivery = { mode: 'branch', detail: `Partial: ${issues.length - notDone.length} of ${issues.length} issues done; merged work is on ${integ}.`, commit: tip };
      throw new Error(`Not every issue shipped: ${notDone.map((i) => `${i.id} ${i.status}`).join(', ')}`);
    }
    this.go('DELIVERING');
    this.station('lead', 'deploy');
    if (this.cfg.deliver === 'merge') {
      const cur = await G.currentBranch(this.root);
      const dirty = await G.isDirtyTracked(this.root);
      if (cur === this.report.baseBranch && !dirty) {
        const r = await G.git(this.root, ['merge', '--ff-only', integ], { allowFail: true });
        const head = await G.headCommit(this.root);
        if (head === tip) {
          this.report.delivery = { mode: 'merged', detail: `Fast-forwarded ${cur} to ${integ}.`, commit: tip };
          this.log(`Delivered: ${cur} → ${tip.slice(0, 8)}`);
          return;
        }
        this.report.warnings.push(`Could not fast-forward ${cur}: ${r.trim() || 'base moved'}. Result left on ${integ}.`);
      } else {
        this.report.warnings.push(`Original checkout is ${dirty ? 'dirty' : `on ${cur}`}; result left on ${integ} (not merged into ${this.report.baseBranch}).`);
      }
    }
    this.report.delivery = { mode: 'branch', detail: `Result is on ${integ}.`, commit: tip };
  }

  private async finish(started: number): Promise<void> {
    try {
      if (this.integWt && existsSync(this.integWt) && this.report.baseCommit) {
        this.report.modifiedFiles = await G.changedFiles(this.integWt, this.report.baseCommit);
        this.report.diff = await G.fullDiff(this.integWt, this.report.baseCommit);
      }
    } catch (e) { this.log(`diff problem: ${e}`); }
    if (this.board && this.scope.size) this.report.issues = this.boardView();
    this.report.status = !this.report.failureReason && this.report.issues.length > 0 && this.report.issues.every((i) => i.status === 'done') ? 'COMPLETED' : 'FAILED';
    if (this.report.status === 'FAILED' && !this.report.failureReason) this.report.failureReason = 'Not every issue shipped';
    this.go(this.report.status);
    this.stations.clear();
    this.writeStatus('finished');
    if (!this.cfg.keepWorkspace) {
      for (const st of this.rt.values()) await G.removeWorktree(this.root, st.wt, this.workspaces).catch(() => undefined);
      if (this.integWt) await G.removeWorktree(this.root, this.integWt, this.workspaces).catch(() => undefined);
    }
    this.report.finishedAt = new Date().toISOString();
    this.report.durationMs = Date.now() - started;
    if (this.floor) {
      // done only for a real finish: a failed run reports blocked (no false finish time on the screen).
      if (this.report.status === 'COMPLETED') {
        const n = this.report.issues.filter((i) => !i.isParent).length;
        const t = this.lastTests;
        await this.floor.final(this.floorEvent('done', `${n}/${n} issues shipped${t ? `, ${t.passed}/${t.total} tests passing` : ''}`));
      } else {
        await this.floor.final(this.floorEvent('heartbeat'));
      }
    }
    writeFileSync(join(this.runDir, 'report.json'), JSON.stringify(this.report, null, 2));
    writeFileSync(join(this.runDir, 'report.md'), renderFactoryMarkdown(this.report));
    writeFileSync(join(this.runDir, 'diff.patch'), this.report.diff);
    this.log(`Run finished: ${this.report.status} in ${this.report.durationMs}ms. Report: ${join(this.runDir, 'report.md')}`);
  }

  // ---------------------------------------------------------------- plumbing

  private async call(role: AgentRole, label: string, prompt: string, permissions: ToolPermissions, cwd: string, issue?: string): Promise<AIResult> {
    this.throwIfCancelled();
    const ai = this.providerFor(role);
    this.log(`AI ${label} (${role}) started`);
    let r: AIResult;
    try {
      r = await ai.run({ label, prompt, cwd, permissions, timeoutMs: this.cfg.aiTimeoutMs, signal: this.abort.signal });
    } catch (e) {
      this.report.aiCalls.push({ label, role, issue, durationMs: 0, isError: true });
      this.throwIfCancelled();
      throw e;
    }
    this.throwIfCancelled();
    const model = r.model ?? this.cfg.roleModels[role] ?? this.cfg.opencodeModel;
    if (r.note) this.log(`AI ${label}: ${r.note}`);
    const rec: AICallRecord = { label, role, issue, model, durationMs: r.durationMs, costUsd: r.costUsd, tokens: r.tokens, isError: r.isError };
    // Free models report no cost: estimate what the call would cost at paid rates, kept apart from the real cost.
    if (!r.costUsd && r.tokens) rec.estCostUsd = estimateCostUsd(r.tokens, model, this.cfg.prices);
    this.report.aiCalls.push(rec);
    this.report.totals.aiCalls++;
    this.report.totals.costUsd += r.costUsd ?? 0;
    this.report.totals.estCostUsd += r.costUsd || rec.estCostUsd || 0;
    this.report.totals.tokensIn += r.tokens?.input ?? 0;
    this.report.totals.tokensOut += r.tokens?.output ?? 0;
    writeFileSync(join(this.runDir, `ai-${label}.json`), JSON.stringify({ prompt, text: r.text, raw: r.raw }, null, 2));
    this.log(`AI ${label}: ${r.durationMs}ms turns=${r.numTurns ?? '?'} cost=$${r.costUsd ?? 0} tokens=${r.tokens ? `${r.tokens.input}/${r.tokens.output}` : '?'} error=${r.isError} denials=${r.permissionDenials.length}`);
    if (r.isError) {
      const err = JSON.stringify((r.raw as { errors?: unknown })?.errors ?? '').slice(0, 400);
      throw new Error(`AI call "${label}" failed: ${r.text.slice(0, 300) || err}`);
    }
    return r;
  }

  /** Repo facts for agents, plus the sub-folder the user pointed the factory at (monorepos). */
  private context(): string {
    const c = contextBlock(this.analysis!);
    return this.workArea
      ? `Work area: ${this.workArea} — the user pointed the factory at this folder of the repository. Make the change there unless the issue says otherwise; repo-wide commands still run from the root.\n${c}`
      : c;
  }

  private dispatchable(): string[] {
    return [...this.scope].filter((id) => id !== this.parentId);
  }

  private rootIssueId(): string {
    return this.parentId ?? [...this.scope][0]!;
  }

  private view(i: Issue, all: Issue[]): IssueView {
    return {
      id: i.id, title: i.title, status: i.status, priority: i.priority, parent: i.parent, stage: i.stage, blockedBy: i.blocked_by,
      branch: i.branch, reviewRounds: i.review_rounds, created: i.created, updated: i.updated, waitsOn: this.board!.waitsOn(i, all),
      station: this.stations.get(i.id), awaitingShip: this.rt.get(i.id)?.awaitingShip || (i.id === this.parentId && i.status === 'in_review'),
      isParent: i.id === this.parentId,
    };
  }

  private verifyHint(): string {
    const t = this.analysis?.commands.find((c) => c.kind === 'test');
    return t ? `\`${t.command}\`` : 'read the diff';
  }

  private go(p: FactoryPhase): void {
    if (this.phase === p) return;
    this.phase = p;
    this.report.phaseHistory.push({ phase: p, at: new Date().toISOString() });
    this.log(`PHASE → ${p}`);
    this.opts.onPhase?.(p);
    if (p !== 'COMPLETED' && p !== 'FAILED') this.floor?.push(this.floorEvent('stage_change'));
  }

  private station(id: string, s: string): void {
    if (this.stations.get(id) === s) return;
    this.stations.set(id, s);
    this.writeStatus(`${id} → ${s}`);
    this.floor?.push(this.floorEvent('stage_change'));
  }

  private renderStatusNow(): string {
    const issues = this.board && this.scope.size ? this.board.all().filter((i) => this.scope.has(i.id) && i.id !== this.parentId) : [];
    const done = issues.filter((i) => i.status === 'done').length;
    const active = issues.filter((i) => this.stations.has(i.id));
    const stationList = [...this.stations.entries()].filter(([k]) => k !== 'lead');
    const station = this.phase === 'COMPLETED' || this.phase === 'FAILED' ? 'done'
      : this.phase === 'AWAITING_APPROVAL' || this.phase === 'AWAITING_HUMAN' ? 'waiting for a human'
      : stationList.length === 1 ? stationList[0]![1]
      : stationList.length > 1 ? stationList.map(([id, s]) => `${s} · ${id}`).join(', ')
      : this.stations.get('lead') ?? 'understand';
    const stuck = issues.filter((i) => i.status === 'blocked').map((i) => `${i.id} blocked: ${lastNote(i)}`);
    for (const st of issues.filter((i) => this.rt.get(i.id)?.awaitingShip)) stuck.push(`${st.id} awaiting human merge approval`);
    if (this.phase === 'AWAITING_APPROVAL') stuck.push('plan awaiting human approval');
    return renderStatus({
      team: this.cfg.team, at: new Date(), taskIndex: Math.min(done + 1, issues.length), taskTotal: issues.length,
      taskTitle: (active[0] ?? issues.find((i) => !TERMINAL.has(i.status)) ?? issues[issues.length - 1])?.title ?? '',
      station, tests: this.lastTests, commits: this.report.totals.commits, costUsd: this.report.totals.costUsd, estCostUsd: this.report.totals.estCostUsd,
      tokens: { input: this.report.totals.tokensIn, output: this.report.totals.tokensOut }, stuckOn: stuck,
    });
  }

  private human(message: string): void {
    this.humanInterventions++;
    this.log(message);
    this.floor?.push(this.floorEvent('human_intervention', message));
  }

  private floorState(): FloorState {
    const issues = this.board && this.scope.size ? this.board.all().filter((i) => this.scope.has(i.id) && i.id !== this.parentId) : [];
    const byId = new Map(issues.map((i) => [i.id, i]));
    return {
      phase: this.phase, request: this.input.featureRequest, leadStation: this.stations.get('lead'),
      active: [...this.stations].filter(([k]) => k !== 'lead').map(([id, station]) => ({ id, station, title: byId.get(id)?.title ?? '' })),
      issues: issues.map((i) => ({ id: i.id, status: i.status })),
      tests: this.lastTests, humanInterventions: this.humanInterventions, aiCalls: this.report.aiCalls,
      links: this.cfg.floorLinks, failureReason: this.report.failureReason,
    };
  }

  private floorEvent(type: FloorEventType = 'heartbeat', message?: string) {
    const ev = floorEvent(this.floorState(), type, message);
    // At the end the stations are cleared: report the last stage the run actually reached.
    if (this.phase === 'COMPLETED' || this.phase === 'FAILED') ev.stage = this.floorStage;
    else this.floorStage = ev.stage as string;
    return ev;
  }

  private writeStatus(reason: string): void {
    try {
      const text = this.renderStatusNow();
      this.report.lastStatus = text;
      writeFileSync(join(this.runDir, 'status.md'), text + '\n');
      appendFileSync(join(this.runDir, 'status.log'), `${text}\n(${reason})\n\n`);
    } catch (e) { this.log(`status write failed: ${e}`); }
  }

  private log(m: string): void {
    this.logger.log(m);
  }

  private humanSignal(): Promise<void> {
    return new Promise((res) => this.waiters.push(res));
  }

  private wake(): void {
    const w = this.waiters;
    this.waiters = [];
    for (const f of w) f();
  }
}

// ---------------------------------------------------------------- parsing helpers (exported for tests)

export function parsePlan(text: string): PlanJson | null {
  const candidates: string[] = [];
  const fence = /```(?:json)?\s*\n([\s\S]*?)```/g;
  let m: RegExpExecArray | null;
  while ((m = fence.exec(text))) candidates.push(m[1]!);
  const a = text.indexOf('{'), b = text.lastIndexOf('}');
  if (a >= 0 && b > a) candidates.push(text.slice(a, b + 1));
  for (const c of candidates) {
    try {
      const j = JSON.parse(c);
      const issues = Array.isArray(j?.issues) ? j.issues.filter((i: PlannedIssue) => i && typeof i.title === 'string' && i.title.trim()) : [];
      if (!issues.length) continue;
      return {
        parent: j.parent && typeof j.parent === 'object' ? j.parent : null,
        issues: issues.map((i: PlannedIssue) => ({ title: i.title.trim(), body: String(i.body ?? ''), stage: i.stage ?? null, priority: i.priority })),
        openQuestions: Array.isArray(j.openQuestions) ? j.openQuestions.map(String).filter((q: string) => q && !/^none$/i.test(q)) : [],
        risks: Array.isArray(j.risks) ? j.risks.map(String).filter((q: string) => q && !/^none$/i.test(q)) : [],
      };
    } catch { /* try next */ }
  }
  return null;
}

export function parseVerdict(text: string): 'APPROVE' | 'CHANGES_REQUESTED' | null {
  const m = /VERDICT:\s*\**\s*(APPROVE|CHANGES[_ ]REQUESTED)/i.exec(text);
  if (!m) return null;
  return /^APPROVE$/i.test(m[1]!) ? 'APPROVE' : 'CHANGES_REQUESTED';
}

export function extractMustFix(text: string): string {
  const m = /\*\*Must fix:?\*\*:?([\s\S]*?)(?:\n\*\*Suggestions|$)/i.exec(text);
  return (m?.[1] ?? '').trim();
}

function firstLine(s: string): string {
  const l = s.trim().split(/\r?\n/)[0] ?? '';
  return l.length > 90 ? `${l.slice(0, 87)}...` : l;
}

function bullets(xs: string[]): string {
  return xs.length ? xs.map((x) => `- ${x}`).join('\n') : '- none';
}

function tail(s: string, max: number): string {
  return s.length > max ? `…${s.slice(-max)}` : s;
}

function lastNote(i: Issue): string {
  const act = splitBody(i.body).activity;
  const last = [...act].reverse().find((a) => a.text && !/^Status `/.test(a.text)) ?? act[act.length - 1];
  return (last?.text ?? '').split('\n').find((l) => l.trim() && !l.startsWith('#'))?.slice(0, 140) ?? 'see board';
}
