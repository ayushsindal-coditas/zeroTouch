export type RunState =
  | 'IDLE' | 'ANALYZING' | 'PLANNING' | 'IMPLEMENTING' | 'TESTING' | 'FIXING' | 'COMPLETED' | 'FAILED';

export interface RunInput {
  repoPath: string;
  featureRequest: string;
}

export type CommandKind = 'install' | 'build' | 'lint' | 'test';

export interface CommandSpec {
  name: string;
  kind: CommandKind;
  /** Full shell command line. Only ever built from fixed templates + validated script names. */
  command: string;
}

export interface CommandResult {
  spec: CommandSpec;
  exitCode: number | null;
  stdout: string;
  stderr: string;
  durationMs: number;
  timedOut: boolean;
  passed: boolean;
}

export interface RepoAnalysis {
  rootPath: string;
  languages: Record<string, number>; // language -> file count
  frameworks: string[];
  packageManager: string | null;
  packageJson: { name?: string; scripts: Record<string, string>; dependencies: string[] } | null;
  configFiles: string[];
  testFiles: string[];
  relevantFiles: string[];
  fileCount: number;
  readmeExcerpt: string | null;
  commands: CommandSpec[]; // install/build/lint/test commands discovered
}

// ---- AI provider abstraction -------------------------------------------------------------

export interface ToolPermissions {
  /** Claude-Code style tool rules, e.g. "Read", "Edit", "Bash(npm test:*)". */
  allow: string[];
  deny: string[];
}

export interface AIRequest {
  label: string; // e.g. "plan", "implement", "fix-1"
  prompt: string;
  cwd: string;
  permissions: ToolPermissions;
  timeoutMs: number;
  /** Aborting kills the agent process. */
  signal?: AbortSignal;
}

export interface AIResult {
  text: string;
  isError: boolean;
  durationMs: number;
  costUsd?: number;
  /** input includes cacheRead (cache hits), which paid models bill at a much lower rate. */
  tokens?: { input: number; output: number; cacheRead?: number };
  numTurns?: number;
  permissionDenials: unknown[];
  raw: unknown;
  /** The model that answered, when it isn't the configured one (a fallback). */
  model?: string;
  /** Something worth logging about the call (e.g. a fallback model was used). */
  note?: string;
}

export interface AIProvider {
  readonly name: string;
  /** Verify the backend is installed and authenticated. Never falls back to another provider. */
  checkReady(): Promise<{ ready: boolean; detail: string }>;
  run(req: AIRequest): Promise<AIResult>;
}

// ---- Run / report ------------------------------------------------------------------------

export interface TestRound {
  round: number; // 0 = first attempt, 1..n = after repair n
  results: CommandResult[];
  passed: boolean;
  failures: string[]; // human-readable reasons
}

export interface RunReport {
  runId: string;
  status: 'COMPLETED' | 'FAILED';
  failureReason?: string;
  featureRequest: string;
  repoPath: string;
  provider: string;
  analysis?: RepoAnalysis;
  baseCommit?: string;
  resultCommit?: string | null;
  branch?: string;
  originalRepoWasDirty?: boolean;
  plan?: string;
  baseline: CommandResult[];
  rounds: TestRound[];
  repairCycles: number;
  modifiedFiles: { status: string; file: string }[];
  guardViolations: string[];
  warnings: string[];
  diff: string;
  stateHistory: { state: RunState; at: string }[];
  aiCalls: { label: string; durationMs: number; costUsd?: number; isError: boolean }[];
  startedAt: string;
  finishedAt: string;
  durationMs: number;
  runDir: string;
}

// ---- Product factory (multi-agent) -------------------------------------------------------

export type FactoryPhase =
  | 'ANALYZING' | 'PLANNING' | 'AWAITING_APPROVAL' | 'RUNNING' | 'AWAITING_HUMAN' | 'DELIVERING' | 'COMPLETED' | 'FAILED';

export type AgentRole = 'planner' | 'tester' | 'builder' | 'reviewer';

export interface FactoryInput {
  repoPath: string;
  featureRequest: string;
  /** Human gates: approve the plan, and approve every merge. Off = fully autonomous (a gate merges on reviewer APPROVE + green checks). */
  requireApproval?: boolean;
}

export interface IssueView {
  id: string;
  title: string;
  status: 'backlog' | 'todo' | 'in_progress' | 'in_review' | 'blocked' | 'done' | 'cancelled';
  priority: string;
  parent: string | null;
  stage: number | null;
  blockedBy: string[];
  branch: string | null;
  reviewRounds: number;
  created: string;
  updated: string;
  waitsOn: string[];
  /** Station the issue is at right now, while an agent is working on it. */
  station?: string;
  /** Reviewer approved; waiting for a human to ship (requireApproval mode). */
  awaitingShip?: boolean;
  isParent: boolean;
}

export interface IssueDetail extends IssueView {
  description: string;
  activity: { at: string; author: string; text: string }[];
}

export interface AICallRecord {
  label: string;
  role: AgentRole;
  issue?: string;
  model?: string;
  durationMs: number;
  costUsd?: number;
  /** Estimated cost at paid rates, set when the provider reported no cost (free models). */
  estCostUsd?: number;
  tokens?: { input: number; output: number; cacheRead?: number };
  isError: boolean;
}

export interface FactoryTotals {
  /** What the provider actually reported as billed. */
  costUsd: number;
  /** Real cost where reported, plus an estimate at paid rates for calls that reported none. */
  estCostUsd: number;
  tokensIn: number;
  tokensOut: number;
  commits: number;
  aiCalls: number;
}

export interface FactoryReport {
  kind: 'factory';
  runId: string;
  status: 'COMPLETED' | 'FAILED';
  failureReason?: string;
  featureRequest: string;
  requireApproval: boolean;
  repoPath: string;
  provider: string;
  baseBranch?: string;
  baseCommit?: string;
  integrationBranch?: string;
  /** Where the finished work ended up. */
  delivery?: { mode: 'merged' | 'branch'; detail: string; commit?: string };
  boardDir?: string;
  issueIds: string[];
  issues: IssueView[];
  openQuestions: string[];
  risks: string[];
  analysis?: RepoAnalysis;
  baseline: CommandResult[];
  finalChecks: CommandResult[];
  phaseHistory: { phase: FactoryPhase; at: string }[];
  aiCalls: AICallRecord[];
  totals: FactoryTotals;
  warnings: string[];
  modifiedFiles: { status: string; file: string }[];
  diff: string;
  lastStatus: string;
  startedAt: string;
  finishedAt: string;
  durationMs: number;
  runDir: string;
}
