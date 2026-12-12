/**
 * Clone a GitHub repository for a run, or bring an earlier clone up to date.
 *
 * Only plain https://github.com/<owner>/<repo> URLs are accepted (parsed, never passed through), so a URL can't
 * smuggle git options or point at a local path. A token for private repos goes to git as an environment-only config
 * header: it never appears in arguments, error messages, logs or the clone's .git/config.
 */
import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { runProcess } from './exec.js';
import { GitError, git } from './git.js';

export interface RepoRef { owner: string; repo: string; url: string }

const NAME = /^[A-Za-z0-9_.-]{1,100}$/;

/** `https://github.com/owner/repo` (optionally `.git`, a trailing `/`, or `/tree/...`), or null if it isn't one. */
export function parseGithubUrl(input: string): RepoRef | null {
  const m = /^https:\/\/(?:www\.)?github\.com\/([^/\s?#]+)\/([^/\s?#]+?)(?:\.git)?(?:\/(?:tree|blob)\/\S*)?\/?$/i.exec(input.trim());
  if (!m) return null;
  const [, owner, repo] = m as unknown as [string, string, string];
  if (!NAME.test(owner) || !NAME.test(repo) || owner.startsWith('.') || repo.startsWith('.')) return null;
  return { owner, repo, url: `https://github.com/${owner}/${repo}.git` };
}

/** True when the text looks like a remote URL rather than a local path. */
export const looksLikeUrl = (s: string) => /^(https?:\/\/|git@|ssh:\/\/)/i.test(s.trim());

/** Where a repo's clone lives under `reposDir`. */
export const cloneDirFor = (reposDir: string, ref: RepoRef) => resolve(reposDir, `${ref.owner}__${ref.repo}`.toLowerCase());

function gitEnv(token?: string): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...process.env, GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never' };
  if (token) {
    const basic = Buffer.from(`x-access-token:${token}`).toString('base64');
    Object.assign(env, { GIT_CONFIG_COUNT: '1', GIT_CONFIG_KEY_0: 'http.https://github.com/.extraheader', GIT_CONFIG_VALUE_0: `Authorization: Basic ${basic}` });
  }
  return env;
}

async function remoteGit(cwd: string, args: string[], token: string | undefined, timeoutMs: number): Promise<void> {
  const r = await runProcess('git', ['-c', 'core.autocrlf=false', ...args], { cwd, timeoutMs, env: gitEnv(token) });
  if (r.spawnError) throw new GitError(`git not runnable: ${r.spawnError}`);
  if (r.timedOut) throw new GitError(`git ${args[0]} timed out after ${Math.round(timeoutMs / 1000)}s`);
  if (r.exitCode !== 0) {
    const msg = (r.stderr || r.stdout).trim().split('\n').slice(-3).join(' ');
    const hint = /could not read Username|Authentication failed|not found/i.test(msg)
      ? ' (private repository? set GITHUB_TOKEN in .env)' : '';
    throw new GitError(`git ${args[0]} failed: ${msg}${hint}`);
  }
}

/**
 * Clone `ref` into `dir`, or fetch and fast-forward an existing clone. Returns the checkout path and what was done.
 * An existing clone with local commits (e.g. an earlier run's merged result) is kept as is if it can't fast-forward.
 */
export async function cloneOrUpdate(ref: RepoRef, dir: string, opts: { token?: string; timeoutMs?: number; log?: (s: string) => void } = {}): Promise<{ path: string; action: 'cloned' | 'updated' | 'kept' }> {
  const timeoutMs = opts.timeoutMs ?? 10 * 60_000;
  const log = opts.log ?? (() => undefined);
  if (existsSync(join(dir, '.git'))) {
    const origin = (await git(dir, ['remote', 'get-url', 'origin'], { allowFail: true })).trim().replace(/\.git$/i, '').toLowerCase();
    if (origin !== ref.url.replace(/\.git$/i, '').toLowerCase()) throw new GitError(`${dir} is a clone of ${origin || 'something else'}, not ${ref.url}`);
    log(`Fetching ${ref.owner}/${ref.repo} into the existing clone ${dir}`);
    await remoteGit(dir, ['fetch', '--prune', 'origin'], opts.token, timeoutMs);
    const dirty = (await git(dir, ['status', '--porcelain', '--untracked-files=no'])).trim().length > 0;
    const up = !dirty && (await git(dir, ['rev-parse', '--abbrev-ref', '@{u}'], { allowFail: true })).trim();
    if (up) {
      const ff = await runProcess('git', ['merge', '--ff-only', '-q', up], { cwd: dir, timeoutMs: 120_000, env: process.env });
      if (ff.exitCode === 0) return { path: dir, action: 'updated' };
    }
    log(`Existing clone kept as is (${dirty ? 'uncommitted changes' : 'local commits or no upstream'}): it can't fast-forward to origin`);
    return { path: dir, action: 'kept' };
  }
  if (existsSync(dir) && readdirSync(dir).length) throw new GitError(`${dir} exists and is not a git clone; remove it first`);
  mkdirSync(resolve(dir, '..'), { recursive: true });
  log(`Cloning ${ref.url} into ${dir}`);
  await remoteGit(resolve(dir, '..'), ['clone', '--no-tags', '--', ref.url, dir], opts.token, timeoutMs);
  return { path: dir, action: 'cloned' };
}
