import { isTestFile } from '../repository/analyzer.js';
import { changedFiles, git, restoreFromBase } from '../tools/git.js';

// Removed lines matching this are harmless edits (extending an import list to reach new code).
const IMPORT_LINE = /^\s*(import\b|export\b.*\bfrom\b|from\s+\S+\s+import\b|(const|let|var)\s+[^=]*=\s*require\(|"[^"]+",?\s*$)/;

/** Removed lines in a diff (unified=0) that are neither blank nor import-ish. Exported for unit tests. */
export function substantiveRemovals(diffU0: string): string[] {
  return diffU0.split("\n")
    .filter((l) => l.startsWith("-") && !l.startsWith("---"))
    .map((l) => l.slice(1))
    .filter((l) => l.trim() !== "")
    .filter((l) => !IMPORT_LINE.test(l));
}

/**
 * Test-integrity guard. The AI may ADD tests and extend imports, but must never delete or weaken
 * pre-existing ones. A pre-existing test file that was deleted, or that lost any non-import line,
 * is restored from the base commit and reported. This is a heuristic: it catches deletions,
 * removed/edited assertions and skips, not every semantic weakening — the existing suite still has
 * to pass for real.
 */
export async function enforceTestIntegrity(wt: string, base: string): Promise<string[]> {
  const violations: string[] = [];
  for (const { status, file } of await changedFiles(wt, base)) {
    if (!isTestFile(file)) continue;
    if (status === 'D') {
      await restoreFromBase(wt, base, file);
      violations.push(`Deleted existing test file ${file} — restored`);
    } else if (status === 'M') {
      const diff = await git(wt, ['diff', '--cached', '-U0', '--no-color', base, '--', file]);
      const removed = substantiveRemovals(diff);
      if (removed.length > 0) {
        await restoreFromBase(wt, base, file);
        violations.push(`Removed/changed ${removed.length} existing line(s) in test file ${file} (e.g. \`${removed[0]!.trim().slice(0, 80)}\`) — restored (tests may only be added, not weakened)`);
      }
    }
  }
  return violations;
}
