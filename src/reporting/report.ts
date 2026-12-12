import { tail } from '../tools/exec.js';
import type { CommandResult, RunReport } from '../types/index.js';

const row = (r: CommandResult) =>
  `| ${r.spec.kind} | \`${r.spec.command}\` | ${r.passed ? '✅ pass' : r.timedOut ? '⏱ timeout' : `❌ exit ${r.exitCode}`} | ${(r.durationMs / 1000).toFixed(1)}s |`;

const table = (rs: CommandResult[]) =>
  rs.length ? `| Kind | Command | Result | Time |\n|---|---|---|---|\n${rs.map(row).join('\n')}` : '_none_';

export function renderMarkdown(r: RunReport): string {
  const last = r.rounds[r.rounds.length - 1];
  const build = (last?.results ?? []).filter((x) => x.spec.kind === 'build' || x.spec.kind === 'lint');
  const tests = (last?.results ?? []).filter((x) => x.spec.kind === 'test');
  const cost = r.aiCalls.reduce((s, c) => s + (c.costUsd ?? 0), 0);
  const failedOutput = last && !last.passed
    ? last.results.filter((x) => !x.passed).map((x) => `#### ${x.spec.command}\n\`\`\`\n${tail(`${x.stdout}\n${x.stderr}`.trim(), 3000)}\n\`\`\``).join('\n')
    : '';

  return `# Factory Run ${r.runId}

**Final status: ${r.status === 'COMPLETED' ? '✅ COMPLETED' : '❌ FAILED'}**${r.failureReason ? `\n\n> ${r.failureReason}` : ''}

## Feature request
${r.featureRequest}

## Repository
- Path: \`${r.repoPath}\`
- Provider: ${r.provider}
- Base commit: \`${r.baseCommit ?? 'n/a'}\`
- Result branch: \`${r.branch ?? 'n/a'}\`${r.resultCommit ? ` @ \`${r.resultCommit.slice(0, 8)}\`` : ''}
- Original repo had uncommitted changes: ${r.originalRepoWasDirty ? 'yes (untouched, not included in the worktree)' : 'no'}
${r.analysis ? `- Languages: ${Object.entries(r.analysis.languages).map(([l, n]) => `${l} (${n})`).join(', ') || 'n/a'}
- Frameworks/tools: ${r.analysis.frameworks.join(', ') || 'n/a'}
- Package manager: ${r.analysis.packageManager ?? 'n/a'}
- Files: ${r.analysis.fileCount}, existing test files: ${r.analysis.testFiles.length}` : ''}

## Implementation plan
${r.plan ?? '_not generated_'}

## Modified files
${r.modifiedFiles.length ? r.modifiedFiles.map((f) => `- \`${f.status}\` ${f.file}`).join('\n') : '_none_'}

## Baseline (before any change)
${table(r.baseline)}

## Build / lint results (final round)
${table(build)}

## Test results (final round)
${table(tests)}

${r.rounds.length > 1 ? `### Rounds\n${r.rounds.map((x) => `- Round ${x.round}${x.round ? ` (after repair ${x.round})` : ''}: ${x.passed ? 'PASS' : `FAIL — ${x.failures.join('; ')}`}`).join('\n')}\n` : ''}${failedOutput ? `\n### Failing output\n${failedOutput}\n` : ''}
## Retries
Repair cycles used: **${r.repairCycles}**

${r.guardViolations.length ? `## Test-integrity guard\n${r.guardViolations.map((v) => `- ${v}`).join('\n')}\n` : ''}
${r.warnings.length ? `## Warnings\n${r.warnings.map((w) => `- ⚠️ ${w}`).join("\n")}\n` : ''}
## Execution
- Duration: ${(r.durationMs / 1000).toFixed(1)}s
- AI calls: ${r.aiCalls.map((c) => `${c.label} (${(c.durationMs / 1000).toFixed(0)}s)`).join(', ') || 'none'}${cost ? ` — reported cost $${cost.toFixed(4)}` : ''}
- States: ${r.stateHistory.map((s) => s.state).join(' → ')}
- Run dir (logs, raw AI output): \`${r.runDir}\`

## Git diff
\`\`\`diff
${r.diff || '(no changes)'}
\`\`\`
`;
}
