import { runProcess, sanitizeEnv } from '../tools/exec.js';
import type { AIProvider, AIRequest, AIResult, ToolPermissions } from '../types/index.js';

export interface OpenCodeOptions {
  bin: string;
  /** Model in `provider/model` form (e.g. opencode/big-pickle). Optional: opencode's own default is used otherwise. */
  model?: string;
  /** Tried in order when a model is out of quota (OPENCODE_FALLBACK_MODELS). */
  fallbacks?: string[];
}

/** Out of quota or credits, or rate-limited: another model may still work. */
const QUOTA = /usage limit|quota|insufficient[_ ]?(credit|balance|funds)|credit balance|payment required|rate.?limit|too many requests/i;
const AUTH = /unauthori[sz]ed|invalid api key|authentication failed|not authenticated/i;

export class QuotaError extends Error {}

export interface Fatal { quota: boolean; message: string }

/**
 * A failure in one line of opencode's live output that it won't recover from (it may sit and retry for a long time),
 * or null. stdout carries JSON events (`type: "error"`); stderr carries its log (`--print-logs`), where only errors of
 * the main model count: a failed session-title call (`small=true`) is harmless.
 */
export function fatalLine(line: string): Fatal | null {
  const t = line.trim();
  if (t.startsWith('{')) {
    try {
      const e = JSON.parse(t) as { type?: string; error?: { name?: string; message?: string; data?: { message?: string } } };
      if (e?.type !== 'error') return null;
      const message = String(e.error?.data?.message ?? e.error?.message ?? e.error?.name ?? 'unknown error');
      return { quota: QUOTA.test(message), message };
    } catch { return null; }
  }
  if (!/\blevel=ERROR\b/.test(t) || /\bsmall=true\b/.test(t)) return null;
  const message = /error\.error="((?:[^"\\]|\\.)*)"/.exec(t)?.[1] ?? '';
  if (QUOTA.test(message)) return { quota: true, message };
  if (AUTH.test(message)) return { quota: false, message };
  return null;
}

/** Models that ran out of quota recently (model -> when): later calls skip them for a while. */
const exhausted = new Map<string, number>();
const EXHAUSTED_FOR_MS = 30 * 60_000;
const isExhausted = (m: string) => { const t = exhausted.get(m); return t !== undefined && Date.now() - t < EXHAUSTED_FOR_MS; };

type Rule = 'allow' | 'deny';
type RuleMap = Record<string, Rule>;

const TOOL_MAP: Record<string, string> = {
  Read: 'read', Glob: 'glob', List: 'list', Grep: 'grep', Edit: 'edit', Write: 'edit', Bash: 'bash', WebFetch: 'webfetch', WebSearch: 'websearch',
};
/** opencode only accepts a plain action (not a pattern map) for these tools. */
const ACTION_ONLY = new Set(['webfetch', 'websearch']);

/**
 * Translate Claude-style rules ("Read", "Edit(**\/.env*)", "Bash(npm test:*)") into an opencode `permission` config.
 * opencode evaluates the LAST matching pattern, so the catch-all comes first and deny rules are emitted last (deny wins).
 * Anything not explicitly allowed is denied.
 */
export function toOpenCodePermission(p: ToolPermissions): Record<string, Rule | RuleMap> {
  const maps: Record<string, RuleMap> = {};
  const plain: Record<string, Rule> = {};
  const add = (list: string[], rule: Rule) => {
    for (const raw of list) {
      const m = /^(\w+)(?:\((.*)\))?$/.exec(raw);
      const tool = m && TOOL_MAP[m[1]!];
      if (!m || !tool) continue;
      if (ACTION_ONLY.has(tool)) {
        if (!m[2]) plain[tool] = plain[tool] === 'deny' ? 'deny' : rule; // deny wins
        continue;
      }
      const pattern = (m[2] ?? '*').replace(/:\*$/, ' *'); // "npm test:*" -> "npm test *"
      (maps[tool] ??= { '*': 'deny' })[pattern] = rule;
    }
  };
  add(p.allow, 'allow');
  add(p.deny, 'deny');
  // Make sure deny entries are ordered after allow entries.
  const out: Record<string, Rule | RuleMap> = {};
  for (const [tool, map] of Object.entries(maps)) {
    const rest = Object.entries(map).filter(([k]) => k !== '*');
    const ordered = [...rest.filter(([, r]) => r === 'allow'), ...rest.filter(([, r]) => r === 'deny')];
    out[tool] = Object.fromEntries([['*', map['*']], ...ordered]) as RuleMap;
  }
  Object.assign(out, plain);
  // Glob/List are read-only directory listing; they follow Read when not mentioned explicitly.
  if (out.read && !out.glob) out.glob = typeof out.read === 'string' ? out.read : (out.read['*'] ?? 'deny');
  if (out.read && !out.list) out.list = out.glob;
  for (const t of ['read', 'glob', 'list', 'grep', 'edit', 'bash', 'webfetch', 'websearch', 'task']) out[t] ??= 'deny';
  out.external_directory = 'deny';
  return out;
}

/**
 * AI provider backed by the installed opencode CLI in headless mode (`opencode run --format json`).
 * Auth is whatever `opencode auth login` configured; no keys are handled here. Env is scrubbed of secrets.
 * Permissions are passed per request through OPENCODE_CONFIG_CONTENT; unlisted tools are denied.
 */
export class OpenCodeProvider implements AIProvider {
  readonly name = 'opencode';
  constructor(private opts: OpenCodeOptions) {}

  /** On Windows npm installs opencode as a .cmd shim, which Node can only start through the shell. */
  private exec(args: string[], o: Parameters<typeof runProcess>[2]) {
    if (process.platform !== 'win32') return runProcess(this.opts.bin, args, o);
    const q = (x: string) => (/[\s"]/.test(x) ? `"${x.replace(/"/g, '\\"')}"` : x);
    return runProcess([this.opts.bin, ...args].map(q).join(' '), [], { ...o, shell: true });
  }

  private env(extra: Record<string, string> = {}) {
    return { ...sanitizeEnv(process.env, /^(OPENCODE_|XDG_|OPENAI_API_KEY$|ANTHROPIC_API_KEY$|GEMINI_API_KEY$|OPENROUTER_API_KEY$|[A-Z]+_API_KEY$)/), ...extra };
  }

  async checkReady(): Promise<{ ready: boolean; detail: string }> {
    const cwd = process.cwd();
    const v = await this.exec(['--version'], { cwd, timeoutMs: 30_000, env: this.env() });
    if (v.spawnError || v.exitCode !== 0) {
      return { ready: false, detail: `opencode CLI not runnable (${this.opts.bin}): ${v.spawnError ?? v.stderr.trim()}. Install it (npm i -g opencode-ai).` };
    }
    const version = v.stdout.trim();
    if (this.opts.model) return { ready: true, detail: `opencode ${version} — model ${this.opts.model}` };
    const a = await this.exec(['models'], { cwd, timeoutMs: 30_000, env: this.env() });
    const hasModels = a.exitCode === 0 && a.stdout.trim().length > 0;
    return hasModels
      ? { ready: true, detail: `opencode ${version} — default model` }
      : { ready: false, detail: `opencode ${version} has no models available. Run \`opencode auth login\`, or set OPENCODE_MODEL.` };
  }

  /** Run on the configured model; if it is out of quota, on each fallback model in turn. */
  async run(req: AIRequest): Promise<AIResult> {
    const all = [...new Set([this.opts.model, ...(this.opts.fallbacks ?? [])].filter((m): m is string => !!m))];
    const models: (string | undefined)[] = all.length ? all.filter((m) => !isExhausted(m)) : [undefined];
    if (!models.length) throw new Error(`Every configured model is out of quota (${all.join(', ')}). Wait for the free quota to reset, or set OPENCODE_MODEL / OPENCODE_FALLBACK_MODELS to other models (see \`opencode models\`).`);
    const tried: string[] = [];
    for (const model of models) {
      try {
        const r = await this.runOnce(req, model);
        return tried.length ? { ...r, model, note: `${tried.join('; ')}; used ${model} instead` } : r;
      } catch (e) {
        if (!(e instanceof QuotaError) || !model) throw e;
        exhausted.set(model, Date.now());
        tried.push(`${model} is out of quota (${e.message.slice(0, 160)})`);
      }
    }
    throw new Error(`Every configured model is out of quota: ${tried.join('; ')}. Set OPENCODE_FALLBACK_MODELS to other models (see \`opencode models\`).`);
  }

  private async runOnce(req: AIRequest, model: string | undefined): Promise<AIResult> {
    // --dir (and PWD) pin the session to the agent's worktree; otherwise opencode may adopt the caller's directory.
    // --print-logs puts opencode's errors on stderr while it runs, so a dead call is caught at once, not at the timeout.
    const args = ['run', '--format', 'json', '--print-logs', '--log-level', 'ERROR', '--dir', req.cwd];
    if (model) args.push('-m', model);

    // Watch the output live: on a fatal error, kill opencode instead of waiting for it (it can retry for the full timeout).
    const inner = new AbortController();
    const seen: { fatal?: Fatal } = {};
    const pending = { stdout: '', stderr: '' };
    const onOutput = (chunk: string, stream: 'stdout' | 'stderr') => {
      if (seen.fatal) return;
      const lines = (pending[stream] + chunk).split(/\r?\n/);
      pending[stream] = lines.pop() ?? '';
      for (const l of lines) {
        const f = fatalLine(l);
        if (f) { seen.fatal = f; inner.abort(); return; }
      }
    };

    const config = JSON.stringify({ permission: toOpenCodePermission(req.permissions), share: 'disabled', autoupdate: false });
    const r = await this.exec(args, {
      cwd: req.cwd,
      timeoutMs: req.timeoutMs,
      input: req.prompt, // opencode appends piped stdin to the message
      env: this.env({ OPENCODE_CONFIG_CONTENT: config, PWD: req.cwd }),
      signal: req.signal ? AbortSignal.any([req.signal, inner.signal]) : inner.signal,
      onOutput,
    });

    if (req.signal?.aborted) throw new Error(`opencode call "${req.label}" was stopped`);
    if (seen.fatal) {
      const what = `opencode call "${req.label}" on ${model ?? 'the default model'} failed: ${seen.fatal.message}`;
      throw seen.fatal.quota ? new QuotaError(what) : new Error(what);
    }
    if (r.cancelled) throw new Error(`opencode call "${req.label}" was stopped`);
    if (r.spawnError) throw new Error(`Failed to start opencode: ${r.spawnError}`);
    if (r.timedOut) throw new Error(`opencode call "${req.label}" timed out after ${req.timeoutMs}ms (process tree killed)`);

    const events: any[] = [];
    for (const line of r.stdout.split(/\r?\n/)) {
      const t = line.trim();
      if (!t.startsWith('{')) continue;
      try { events.push(JSON.parse(t)); } catch { /* ignore non-JSON log lines */ }
    }
    if (!events.length) {
      throw new Error(`opencode returned no JSON events (exit ${r.exitCode}): ${(r.stdout || r.stderr).slice(0, 500)}`);
    }

    const text = events
      .filter((e) => e.type === 'text')
      .map((e) => String(e.part?.text ?? e.text ?? ''))
      .join('\n')
      .trim();
    const errors = events.filter((e) => e.type === 'error');
    const steps = events.filter((e) => e.type === 'step_finish');
    const cost = steps.reduce((s, e) => s + (Number(e.part?.cost) || 0), 0);
    const tokens = steps.reduce((s, e) => {
      const t = e.part?.tokens ?? {};
      const cacheRead = Number(t.cache?.read) || 0;
      return {
        input: s.input + (Number(t.input) || 0) + cacheRead,
        output: s.output + (Number(t.output) || 0) + (Number(t.reasoning) || 0),
        cacheRead: s.cacheRead + cacheRead,
      };
    }, { input: 0, output: 0, cacheRead: 0 });
    const denials = events.filter((e) => e.type === 'tool_use' && e.part?.state?.status === 'error' && /denied|rejected|permission/i.test(String(e.part.state.error ?? '')));

    return {
      text,
      isError: errors.length > 0 || r.exitCode !== 0,
      durationMs: r.durationMs,
      costUsd: cost || undefined,
      tokens: tokens.input || tokens.output ? tokens : undefined,
      numTurns: steps.length || undefined,
      permissionDenials: denials,
      raw: errors.length ? { errors, events } : { events },
    };
  }
}
