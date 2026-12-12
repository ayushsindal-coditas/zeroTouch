import { spawn, spawnSync } from 'node:child_process';

export interface ExecOptions {
  cwd: string;
  timeoutMs: number;
  env?: NodeJS.ProcessEnv;
  input?: string;
  /** When true, `command` is a full command line run through the platform shell. */
  shell?: boolean;
  maxOutputBytes?: number;
}

export interface ExecResult {
  exitCode: number | null;
  stdout: string;
  stderr: string;
  durationMs: number;
  timedOut: boolean;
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
    const finish = (r: Partial<ExecResult>) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({ exitCode: null, stdout, stderr, durationMs: Date.now() - started, timedOut, ...r });
    };
    const timer = setTimeout(() => {
      timedOut = true;
      killTree(child.pid);
    }, opts.timeoutMs);
    child.stdout.on('data', (d) => { if (stdout.length < cap) stdout += d.toString('utf8'); });
    child.stderr.on('data', (d) => { if (stderr.length < cap) stderr += d.toString('utf8'); });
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
