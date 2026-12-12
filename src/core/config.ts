import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';

export interface FactoryConfig {
  port: number;
  homeDir: string;
  /** Where agent worktrees live. Outside any repo on purpose: opencode scopes an agent to the enclosing git project. */
  workspacesDir: string;
  /** Where repositories cloned from a GitHub URL live (one clone per repo, reused by later runs). */
  reposDir: string;
  /** Token for cloning private GitHub repositories (GITHUB_TOKEN). Never logged or written into a clone. */
  githubToken?: string;
  opencodeBin: string;
  opencodeModel?: string;
  /** Models tried in order when a role's model is out of quota (OPENCODE_FALLBACK_MODELS, comma-separated). */
  fallbackModels?: string[];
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
  /** Factory Floor events endpoint (buildathon live screen). Unset = no reporting. */
  floorUrl?: string;
  floorToken?: string;
  floorLinks?: { repo?: string; deploy?: string };
  /** Paid rates (USD per million tokens) used to estimate cost when a model reports none (free models). */
  prices: Prices;
}

export interface Rate { input: number; output: number; cacheRead: number }
export interface Prices { default: Rate; models: Record<string, Rate> }

/** Mid-tier paid model list price: $3 in / $15 out / $0.30 cache read per million tokens. */
const DEFAULT_RATE: Rate = { input: 3, output: 15, cacheRead: 0.3 };

function toRate(v: unknown): Rate | undefined {
  if (!Array.isArray(v) || v.length < 2) return undefined;
  const [i, o, c] = v.map(Number);
  if (![i, o].every((x) => Number.isFinite(x) && x! >= 0)) return undefined;
  return { input: i!, output: o!, cacheRead: Number.isFinite(c) && c! >= 0 ? c! : i! / 10 };
}

/** COST_ESTIMATE_RATES="in,out,cacheRead"; MODEL_PRICES='{"provider/model":[in,out,cacheRead]}'. Bad values fall back. */
export function loadPrices(env: NodeJS.ProcessEnv): Prices {
  const def = toRate(env.COST_ESTIMATE_RATES?.split(',')) ?? DEFAULT_RATE;
  const models: Record<string, Rate> = {};
  if (env.MODEL_PRICES?.trim()) {
    try {
      for (const [m, v] of Object.entries(JSON.parse(env.MODEL_PRICES) as Record<string, unknown>)) {
        const r = toRate(v);
        if (r) models[m] = r;
      }
    } catch { /* ignore malformed JSON: the default rate applies */ }
  }
  return { default: def, models };
}

/** Only real http(s) URLs: the Floor rejects the whole event if a link is anything else (e.g. a "..." placeholder). */
function floorLinks(env: NodeJS.ProcessEnv): { repo?: string; deploy?: string } | undefined {
  const ok = (v?: string) => { const s = v?.trim(); return s && /^https?:\/\/\S+$/i.test(s) && s.length <= 300 ? s : undefined; };
  const repo = ok(env.FLOOR_REPO_URL), deploy = ok(env.FLOOR_DEPLOY_URL);
  return repo || deploy ? { ...(repo ? { repo } : {}), ...(deploy ? { deploy } : {}) } : undefined;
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
    reposDir: resolve(env.FACTORY_REPOS || join(tmpdir(), 'zerotouch-factory', 'repos')),
    githubToken: env.GITHUB_TOKEN?.trim() || env.GH_TOKEN?.trim() || undefined,
    opencodeBin: env.OPENCODE_BIN || 'opencode',
    opencodeModel: env.OPENCODE_MODEL || undefined,
    fallbackModels: (env.OPENCODE_FALLBACK_MODELS || '').split(',').map((s) => s.trim()).filter(Boolean),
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
    floorUrl: env.FLOOR_URL?.trim() || undefined,
    floorToken: env.FLOOR_TOKEN?.trim() || env.FACTORY_TOKEN?.trim() || undefined,
    floorLinks: floorLinks(env),
    prices: loadPrices(env),
    allowedRepoRoots: (env.ALLOWED_REPO_ROOTS || '').split(',').map((s) => s.trim()).filter(Boolean).map((p) => resolve(p)),
  };
}
