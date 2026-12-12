import { existsSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { rm } from 'node:fs/promises';
import { runProcess } from './exec.js';
import { unlinkLinks } from './deps.js';

export class GitError extends Error {}

const ID = ['-c', 'user.name=ai-software-factory', '-c', 'user.email=factory@localhost', '-c', 'core.autocrlf=false'];
// Never stage env/secret files, even if something created them.
const EXCLUDE = [':(exclude,glob)**/node_modules', ':(exclude,glob)**/node_modules/**', ':(exclude,glob)**/.env*', ':(exclude,glob)**/*.pem', ':(exclude,glob)**/*.key', ':(exclude,glob)**/id_rsa*'];

export async function git(cwd: string, args: string[], opts: { allowFail?: boolean } = {}): Promise<string> {
  const r = await runProcess('git', [...ID, ...args], { cwd, timeoutMs: 120_000, env: process.env });
  if (r.spawnError) throw new GitError(`git not runnable: ${r.spawnError}`);
  if (r.exitCode !== 0 && !opts.allowFail) {
    throw new GitError(`git ${args.join(' ')} failed (${r.exitCode}): ${r.stderr.trim() || r.stdout.trim()}`);
  }
  return r.stdout;
}

export async function repoRoot(path: string): Promise<string> {
  if (!existsSync(path)) throw new GitError(`Path does not exist: ${path}`);
  const out = await git(path, ['rev-parse', '--show-toplevel']).catch(() => {
    throw new GitError(`Not a git repository: ${path}`);
  });
  return resolve(out.trim());
}

export async function isDirty(repo: string): Promise<boolean> {
  return (await git(repo, ['status', '--porcelain'])).trim().length > 0;
}

export interface Worktree { path: string; branch: string; baseCommit: string }

/** Isolated checkout of HEAD on a new branch. The original working tree is never touched. */
/** HEAD's commit sha, or null on a repo with no commits. (Plain `rev-parse HEAD` echoes "HEAD" on an unborn branch.) */
export async function resolveHead(repo: string): Promise<string | null> {
  const out = (await git(repo, ['rev-parse', '--verify', '--quiet', 'HEAD^{commit}'], { allowFail: true })).trim();
  return /^[0-9a-f]{40,64}$/.test(out) ? out : null;
}

export async function createWorktree(repo: string, workspaceDir: string, runId: string): Promise<Worktree> {
  const head = await resolveHead(repo);
  if (!head) throw new GitError('Repository has no commits; commit something first.');
  const branch = `factory/${runId}`;
  await git(repo, ['worktree', 'add', '-b', branch, workspaceDir, head]);
  return { path: workspaceDir, branch, baseCommit: head };
}

export async function stageAll(wt: string): Promise<void> {
  await git(wt, ['add', '-A', '--', '.', ...EXCLUDE]);
}

export async function changedFiles(wt: string, base: string): Promise<{ status: string; file: string }[]> {
  await stageAll(wt);
  const out = await git(wt, ['diff', '--cached', '--name-status', '--no-renames', base]);
  return out.split('\n').filter(Boolean).map((l) => {
    const [status, ...rest] = l.split('\t');
    return { status: status!, file: rest.join('\t') };
  });
}

export async function fullDiff(wt: string, base: string): Promise<string> {
  await stageAll(wt);
  return git(wt, ['diff', '--cached', '--no-color', base]);
}

/** Number of removed lines in `file` relative to base (used to detect weakened tests). */
export async function removedLines(wt: string, base: string, file: string): Promise<number> {
  await stageAll(wt);
  const out = await git(wt, ['diff', '--cached', '--numstat', base, '--', file]);
  const m = out.trim().split('\t');
  return m.length >= 3 ? Number(m[1]) || 0 : 0;
}

export async function restoreFromBase(wt: string, base: string, file: string): Promise<void> {
  await git(wt, ['checkout', base, '--', file]);
}

export async function commitAll(wt: string, message: string): Promise<string | null> {
  await stageAll(wt);
  if (!(await git(wt, ['status', '--porcelain'])).trim()) return null;
  await git(wt, ['commit', '-q', '-m', message]);
  return (await git(wt, ['rev-parse', 'HEAD'])).trim();
}

/** Remove the worktree dir (branch is kept). Refuses to delete anything outside the workspaces dir. */
export async function removeWorktree(repo: string, wtPath: string, workspacesRoot: string): Promise<void> {
  const root = resolve(workspacesRoot) + sep;
  const target = resolve(wtPath);
  if (!target.startsWith(root)) throw new GitError(`Refusing to remove ${target}: outside ${root}`);
  unlinkLinks(target); // linked node_modules point into the user's checkout: drop the links, never their targets
  await git(repo, ['worktree', 'remove', '--force', target], { allowFail: true });
  if (existsSync(target)) await rm(target, { recursive: true, force: true });
  await git(repo, ['worktree', 'prune'], { allowFail: true });
}

// ---- factory (multi-issue) helpers -------------------------------------------------------

export async function headCommit(cwd: string): Promise<string> {
  return (await git(cwd, ['rev-parse', 'HEAD'])).trim();
}

export async function currentBranch(cwd: string): Promise<string | null> {
  const b = (await git(cwd, ['rev-parse', '--abbrev-ref', 'HEAD'], { allowFail: true })).trim();
  return b && b !== 'HEAD' ? b : null;
}

/** <git-common-dir> as an absolute path (shared by every worktree). */
export async function commonDir(cwd: string): Promise<string> {
  const out = (await git(cwd, ['rev-parse', '--path-format=absolute', '--git-common-dir'])).trim();
  return resolve(out);
}

export async function branchExists(repo: string, branch: string): Promise<boolean> {
  return (await git(repo, ['rev-parse', '--verify', '--quiet', `refs/heads/${branch}`], { allowFail: true })).trim().length > 0;
}

/** Check out `branch` in a new worktree at `path`, creating the branch from `from` if it doesn't exist yet. */
export async function addBranchWorktree(repo: string, path: string, branch: string, from: string): Promise<void> {
  if (await branchExists(repo, branch)) await git(repo, ['worktree', 'add', path, branch]);
  else await git(repo, ['worktree', 'add', '-b', branch, path, from]);
}

/** Tracked-file changes only (untracked files are ignored). */
export async function isDirtyTracked(repo: string): Promise<boolean> {
  return (await git(repo, ['status', '--porcelain', '--untracked-files=no'])).trim().length > 0;
}

/** Throw away working-tree changes to these paths (restore tracked files from HEAD, delete new ones). */
export async function discardPaths(wt: string, files: { status: string; file: string }[]): Promise<void> {
  for (const f of files) {
    if (f.status === 'A') {
      await git(wt, ['rm', '-q', '--cached', '-f', '--', f.file], { allowFail: true });
      await rm(resolve(wt, f.file), { force: true });
    } else {
      await git(wt, ['checkout', 'HEAD', '--', f.file], { allowFail: true });
    }
  }
}

/** Uncommitted changes in the worktree, relative to HEAD. */
export async function pendingChanges(wt: string): Promise<{ status: string; file: string }[]> {
  return changedFiles(wt, 'HEAD');
}

export async function fileAt(cwd: string, rev: string, file: string): Promise<string | null> {
  const r = await runProcess('git', [...ID, 'show', `${rev}:${file}`], { cwd, timeoutMs: 60_000, env: process.env });
  return r.exitCode === 0 ? r.stdout : null;
}

export async function restoreFrom(wt: string, rev: string, file: string): Promise<void> {
  await git(wt, ['checkout', rev, '--', file]);
}

export interface MergeResult { ok: boolean; conflicts: string[]; commit?: string }

/** `git merge --no-ff` in `wt`. On conflict the merge is aborted and the conflicting files are returned. */
export async function mergeNoFf(wt: string, branch: string, message: string): Promise<MergeResult> {
  const r = await runProcess('git', [...ID, 'merge', '--no-ff', '-m', message, branch], { cwd: wt, timeoutMs: 120_000, env: process.env });
  if (r.exitCode === 0) return { ok: true, conflicts: [], commit: await headCommit(wt) };
  const conflicts = (await git(wt, ['diff', '--name-only', '--diff-filter=U'], { allowFail: true })).split('\n').filter(Boolean);
  await git(wt, ['merge', '--abort'], { allowFail: true });
  return { ok: false, conflicts: conflicts.length ? conflicts : [(r.stderr || r.stdout).trim().slice(0, 300)] };
}

export async function resetHard(wt: string, rev: string): Promise<void> {
  await git(wt, ['reset', '-q', '--hard', rev]);
}

export async function diffRange(cwd: string, from: string, to: string, stat = false): Promise<string> {
  return git(cwd, ['diff', '--no-color', ...(stat ? ['--stat'] : []), `${from}...${to}`]);
}
