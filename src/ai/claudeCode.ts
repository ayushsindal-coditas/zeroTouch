import { runProcess, sanitizeEnv } from '../tools/exec.js';
import type { AIProvider, AIRequest, AIResult } from '../types/index.js';

export interface ClaudeCodeOptions {
  bin: string;
  model?: string;
}

/**
 * AI provider backed by the installed, already-authenticated Claude Code CLI in headless mode
 * (`claude -p --output-format json`). No API key, no token handling: the CLI uses its own login.
 *
 * Safety:
 *  - --permission-mode dontAsk: anything not explicitly allowed is denied (never bypassPermissions).
 *  - tools are passed per request (allow/deny lists).
 *  - --setting-sources user: the target repo's own .claude/settings (hooks etc.) are NOT loaded.
 *  - the prompt goes via stdin; env is scrubbed of secrets and ANTHROPIC_API_KEY.
 */
export class ClaudeCodeProvider implements AIProvider {
  readonly name = 'claude-code';
  constructor(private opts: ClaudeCodeOptions) {}

  private env() {
    return sanitizeEnv(process.env, /^CLAUDE_CODE_/);
  }

  async checkReady(): Promise<{ ready: boolean; detail: string }> {
    const cwd = process.cwd();
    const v = await runProcess(this.opts.bin, ['--version'], { cwd, timeoutMs: 30_000, env: this.env() });
    if (v.spawnError || v.exitCode !== 0) {
      return { ready: false, detail: `Claude Code CLI not runnable (${this.opts.bin}): ${v.spawnError ?? v.stderr.trim()}. Install it and run \`claude\` once to log in.` };
    }
    const a = await runProcess(this.opts.bin, ['auth', 'status'], { cwd, timeoutMs: 30_000, env: this.env() });
    let loggedIn = false;
    let info = a.stdout.trim();
    try {
      const j = JSON.parse(a.stdout);
      loggedIn = j.loggedIn === true;
      info = `${j.authMethod ?? 'unknown auth'}${j.subscriptionType ? `, ${j.subscriptionType} plan` : ''}`;
    } catch { /* non-JSON output: fall back to exit code */ loggedIn = a.exitCode === 0 && !/not logged in/i.test(a.stdout + a.stderr); }
    if (!loggedIn) {
      return { ready: false, detail: `Claude Code ${v.stdout.trim()} is installed but NOT authenticated. Run \`claude\` (or \`claude auth login\`) interactively once, then retry. Not falling back to any other provider.` };
    }
    return { ready: true, detail: `${v.stdout.trim()} — authenticated via ${info}` };
  }

  async run(req: AIRequest): Promise<AIResult> {
    const args = [
      '-p',
      '--output-format', 'json',
      '--permission-mode', 'dontAsk',
      '--no-session-persistence',
      '--setting-sources', 'user',
      '--allowedTools', req.permissions.allow.join(','),
      '--disallowedTools', req.permissions.deny.join(','),
    ];
    if (this.opts.model) args.push('--model', this.opts.model);

    const r = await runProcess(this.opts.bin, args, {
      cwd: req.cwd,
      timeoutMs: req.timeoutMs,
      input: req.prompt,
      env: this.env(),
    });

    if (r.spawnError) throw new Error(`Failed to start Claude Code: ${r.spawnError}`);
    if (r.timedOut) throw new Error(`Claude Code call "${req.label}" timed out after ${req.timeoutMs}ms (process tree killed)`);

    let parsed: any;
    try { parsed = JSON.parse(r.stdout); } catch {
      throw new Error(`Claude Code returned non-JSON output (exit ${r.exitCode}): ${(r.stdout || r.stderr).slice(0, 500)}`);
    }
    return {
      text: String(parsed.result ?? ''),
      isError: Boolean(parsed.is_error) || r.exitCode !== 0,
      durationMs: r.durationMs,
      costUsd: parsed.total_cost_usd,
      numTurns: parsed.num_turns,
      permissionDenials: parsed.permission_denials ?? [],
      raw: parsed,
    };
  }
}
