import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';

export interface FactoryConfig {
  port: number;
  homeDir: string;
  /** Where agent worktrees live. Outside any repo on purpose: opencode scopes an agent to the enclosing git project. */
  workspacesDir: string;
  opencodeBin: string;
  opencodeModel?: string;
  aiTimeoutMs: number;
  commandTimeoutMs: number;
  maxRepairCycles: number;
  keepWorkspace: boolean;
  allowedRepoRoots: string[];
  /** Per-role model overrides (OPENCODE_MODEL_PLANNER / _TESTER / _BUILDER / _REVIEWER). */
  roleModels: Partial<Record<'planner' | 'tester' | 'builder' | 'reviewer', string>>;
  /** Issues built at the same time. */
  parallel: number;
  /** How often the factory writes its status report. */
  statusIntervalMs: number;
  team: string;
  /** Default for new runs when the request doesn't say. */
  requireApproval: boolean;
  /** 'merge': fast-forward the base branch in the original checkout when everything is done (only if it is clean
   *  and still on the base branch); 'branch': leave the result on the run's integration branch. */
  deliver: 'merge' | 'branch';
  boardPrefix: string;
}

export function loadEnvFileIfPresent(path = '.env'): void {
  if (existsSync(path)) process.loadEnvFile(path);
}

const num = (v: string | undefined, d: number) => {
  const n = Number(v);
  return v && Number.isFinite(n) && n > 0 ? n : d;
};

export function loadConfig(env: NodeJS.ProcessEnv = process.env): FactoryConfig {
  return {
    port: num(env.PORT, 3000),
    homeDir: resolve(env.FACTORY_HOME || '.factory'),
    workspacesDir: resolve(env.FACTORY_WORKSPACES || join(tmpdir(), 'zerotouch-factory', 'workspaces')),
    opencodeBin: env.OPENCODE_BIN || 'opencode',
    opencodeModel: env.OPENCODE_MODEL || undefined,
    aiTimeoutMs: num(env.AI_TIMEOUT_MS, 15 * 60_000),
    commandTimeoutMs: num(env.COMMAND_TIMEOUT_MS, 10 * 60_000),
    maxRepairCycles: Math.min(3, num(env.MAX_REPAIR_CYCLES, 3)), // hard cap of 3 per spec
    keepWorkspace: env.KEEP_WORKSPACE === '1',
    roleModels: Object.fromEntries(
      (['planner', 'tester', 'builder', 'reviewer'] as const)
        .map((r) => [r, env[`OPENCODE_MODEL_${r.toUpperCase()}`]])
        .filter(([, m]) => m),
    ),
    parallel: Math.min(4, num(env.FACTORY_PARALLEL, 2)),
    statusIntervalMs: num(env.STATUS_INTERVAL_MS, 3 * 60_000),
    team: env.FACTORY_TEAM || 'zerotouch',
    requireApproval: env.REQUIRE_APPROVAL === '1',
    deliver: env.FACTORY_DELIVER === 'branch' ? 'branch' : 'merge',
    boardPrefix: (env.FACTORY_PREFIX || 'PF').toUpperCase(),
    allowedRepoRoots: (env.ALLOWED_REPO_ROOTS || '').split(',').map((s) => s.trim()).filter(Boolean).map((p) => resolve(p)),
  };
}
