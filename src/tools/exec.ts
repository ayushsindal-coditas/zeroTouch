import { spawn, spawnSync } from 'node:child_process';

export interface ExecOptions {
  cwd: string;
  timeoutMs: number;
  env?: NodeJS.ProcessEnv;
  input?: string;
  /** When true, `command` is a full command line run through the platform shell. */
  shell?: boolean;
  maxOutputBytes?: number;
  /** Aborting kills the whole process tree; the result then has `cancelled: true`. */
  signal?: AbortSignal;
  /** Called with each chunk of output as it arrives (to react before the process exits). */
  onOutput?: (chunk: string, stream: 'stdout' | 'stderr') => void;
}

export interface ExecResult {
  exitCode: number | null;
  stdout: string;
  stderr: string;
  durationMs: number;
  timedOut: boolean;
  /** Killed because `signal` was aborted. */
  cancelled?: boolean;
  spawnError?: string;
}

const SECRET_NAME = /(KEY|TOKEN|SECRET|PASSWORD|PASSWD|CREDENTIAL|AUTH)/i;

/**
 * Copy of env without anything that looks like a secret. ANTHROPIC_API_KEY is always dropped so the
 * Claude CLI can only use the subscription login. `keep` re-allows specific names (e.g. CLAUDE_CODE_*).
 */
export function sanitizeEnv(env: NodeJS.ProcessEnv = process.env, keep?: RegExp): NodeJS.ProcessEnv {
  const out: NodeJS.ProcessEnv = {};
  for (const [k, v] of Object.entries(env)) {
    if (v === undefined) continue;
    if (k === 'ANTHROPIC_API_KEY' || k === 'ANTHROPIC_AUTH_TOKEN') continue;
    // If the factory itself runs under `node --test`, this makes a nested `node --test` silently run nothing and exit 0.
    if (k === 'NODE_TEST_CONTEXT') continue;
    if (SECRET_NAME.test(k) && !(keep && keep.test(k))) continue;
    out[k] = v;
  }
  return out;
}

function killTree(pid: number | undefined): void {
  if (!pid) return;
  try {
    if (process.platform === 'win32') {
      spawnSync('taskkill', ['/pid', String(pid), '/T', '/F'], { windowsHide: true });
    } else {
      process.kill(-pid, 'SIGKILL'); // process group (spawned detached)
    }
  } catch {
    /* already gone */
  }
}

export function runProcess(command: string, args: string[], opts: ExecOptions): Promise<ExecResult> {
  const started = Date.now();
  const cap = opts.maxOutputBytes ?? 8 * 1024 * 1024;
  if (opts.signal?.aborted) return Promise.resolve({ exitCode: null, stdout: '', stderr: '', durationMs: 0, timedOut: false, cancelled: true });
  return new Promise((resolve) => {
    let stdout = '';
    let stderr = '';
    let timedOut = false;
    let settled = false;
    const child = spawn(command, args, {
      cwd: opts.cwd,
      env: opts.env ?? sanitizeEnv(),
      shell: opts.shell ?? false,
      windowsHide: true,
      detached: process.platform !== 'win32',
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    let cancelled = false;
    const onAbort = () => { cancelled = true; killTree(child.pid); };
    const finish = (r: Partial<ExecResult>) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      opts.signal?.removeEventListener('abort', onAbort);
      resolve({ exitCode: null, stdout, stderr, durationMs: Date.now() - started, timedOut, ...(cancelled ? { cancelled } : {}), ...r });
    };
    opts.signal?.addEventListener('abort', onAbort, { once: true });
    const timer = setTimeout(() => {
      timedOut = true;
      killTree(child.pid);
    }, opts.timeoutMs);
    child.stdout.on('data', (d) => { const s = d.toString('utf8'); if (stdout.length < cap) stdout += s; opts.onOutput?.(s, 'stdout'); });
    child.stderr.on('data', (d) => { const s = d.toString('utf8'); if (stderr.length < cap) stderr += s; opts.onOutput?.(s, 'stderr'); });
    child.on('error', (e) => finish({ spawnError: e.message }));
    child.on('close', (code) => finish({ exitCode: code }));
    child.stdin.on('error', () => { /* process may exit before reading stdin */ });
    child.stdin.end(opts.input ?? '');
  });
}

/** Keep the tail of long output (failures are usually at the end). */
export function tail(s: string, max = 6000): string {
  return s.length <= max ? s : `…[truncated ${s.length - max} chars]…\n${s.slice(-max)}`;
}
