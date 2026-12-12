/**
 * Dependency reuse for worktrees. A fresh worktree has no node_modules, and a full `npm ci` of a big monorepo per
 * worktree costs many minutes. When the original checkout already has its dependencies installed, link them into the
 * worktree (a directory junction on Windows, a symlink elsewhere) instead of reinstalling.
 *
 * Safety: the links are removed (never followed) before a worktree is deleted, so the original node_modules can't be
 * touched; and `node_modules` is never staged (see git.ts EXCLUDE).
 */
import { existsSync, lstatSync, readdirSync, rmdirSync, symlinkSync, unlinkSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { git } from './git.js';

const LOCKFILES = ['package-lock.json', 'npm-shrinkwrap.json', 'pnpm-lock.yaml', 'yarn.lock', 'bun.lockb', 'bun.lock'];

/** Link every installed node_modules of `root` (repo root + each workspace package) into the same place in `wt`. */
export async function linkInstalledDependencies(root: string, wt: string): Promise<string[]> {
  if (!existsSync(join(root, 'node_modules'))) return [];
  if (!LOCKFILES.some((l) => existsSync(join(root, l)))) return [];
  const manifests = (await git(root, ['ls-files', '--', 'package.json', '**/package.json'])).split('\n').map((s) => s.trim()).filter(Boolean);
  const dirs = new Set(['']);
  for (const m of manifests) if (!m.includes('node_modules/')) dirs.add(dirname(m) === '.' ? '' : dirname(m));
  const linked: string[] = [];
  for (const d of dirs) {
    const src = join(root, d, 'node_modules');
    const dst = join(wt, d, 'node_modules');
    if (!existsSync(src) || existsSync(dst) || !existsSync(join(wt, d))) continue;
    symlinkSync(src, dst, process.platform === 'win32' ? 'junction' : 'dir');
    linked.push(d ? `${d}/node_modules` : 'node_modules');
  }
  return linked;
}

/** Remove symlinks/junctions inside `dir` (not following them), so a recursive delete can't reach their targets. */
export function unlinkLinks(dir: string, depth = 4): void {
  if (depth < 0 || !existsSync(dir)) return;
  for (const e of readdirSync(dir)) {
    if (e === '.git') continue;
    const p = join(dir, e);
    let st;
    try { st = lstatSync(p); } catch { continue; }
    if (st.isSymbolicLink()) {
      try { unlinkSync(p); } catch { try { rmdirSync(p); } catch { /* leave it; git worktree remove may still handle it */ } }
    } else if (st.isDirectory() && e !== 'node_modules') {
      unlinkLinks(p, depth - 1);
    }
  }
}
