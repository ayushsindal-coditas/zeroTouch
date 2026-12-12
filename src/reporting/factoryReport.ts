import type { CommandResult, FactoryReport } from '../types/index.js';

const row = (r: CommandResult) => `| ${r.spec.kind} | \`${r.spec.command}\` | ${r.passed ? '✅ pass' : r.timedOut ? '⏱ timeout' : `❌ exit ${r.exitCode}`} | ${(r.durationMs / 1000).toFixed(1)}s |`;
const table = (rs: CommandResult[]) => (rs.length ? ['| Kind | Command | Result | Time |', '|---|---|---|---|', ...rs.map(row)].join('\n') : '_none_');

export function renderFactoryMarkdown(r: FactoryReport): string {
  const t = r.totals;
  return `# Factory run ${r.runId} — ${r.status}

${r.failureReason ? `> **Failure:** ${r.failureReason}\n` : ''}
**Request:** ${r.featureRequest}

| | |
|---|---|
| Repo | \`${r.repoPath}\` |
| Base | \`${r.baseBranch ?? '?'}\` @ \`${r.baseCommit?.slice(0, 8) ?? '?'}\` |
| Integration branch | \`${r.integrationBranch ?? '-'}\` |
| Delivery | ${r.delivery ? `${r.delivery.mode} — ${r.delivery.detail}` : '-'} |
| Mode | ${r.requireApproval ? 'human gates (plan + merge)' : 'autonomous (gate merges on reviewer APPROVE + green checks)'} |
| Provider | ${r.provider} |
| AI calls | ${t.aiCalls} |
| Tokens | ${t.tokensIn} in / ${t.tokensOut} out |
| Cost | $${t.costUsd.toFixed(4)} |
| Estimated cost (paid rates for free models) | ~$${(t.estCostUsd ?? 0).toFixed(4)} |
| Commits | ${t.commits} |
| Duration | ${(r.durationMs / 1000).toFixed(0)}s |
| Board | \`${r.boardDir ?? '-'}\` |

## Last status report
\`\`\`
${r.lastStatus}
\`\`\`

## Issues
| ID | Title | Status | Stage | Review rounds | Branch |
|---|---|---|---|---|---|
${r.issues.map((i) => `| ${i.id}${i.isParent ? ' (parent)' : ''} | ${i.title.replace(/\|/g, '\\|')} | ${i.status} | ${i.stage ?? '-'} | ${i.reviewRounds} | ${i.branch ? `\`${i.branch}\`` : '-'} |`).join('\n')}

${r.openQuestions.length ? `## Open questions\n${r.openQuestions.map((q) => `- ${q}`).join('\n')}\n` : ''}
${r.risks.length ? `## Risks\n${r.risks.map((q) => `- ${q}`).join('\n')}\n` : ''}
${r.warnings.length ? `## Warnings\n${r.warnings.map((w) => `- ${w}`).join('\n')}\n` : ''}
## Baseline checks (before any change)
${table(r.baseline)}

## Final checks (integration branch, after the last merge)
${table(r.finalChecks)}

## AI calls
| Label | Role | Issue | Time | Tokens | Cost | Error |
|---|---|---|---|---|---|---|
${r.aiCalls.map((c) => `| ${c.label} | ${c.role} | ${c.issue ?? '-'} | ${(c.durationMs / 1000).toFixed(0)}s | ${c.tokens ? `${c.tokens.input}/${c.tokens.output}` : '-'} | ${c.costUsd ? `$${c.costUsd.toFixed(4)}` : c.estCostUsd ? `~$${c.estCostUsd.toFixed(4)}` : '-'} | ${c.isError ? 'yes' : ''} |`).join('\n')}

## Modified files
${r.modifiedFiles.map((f) => `- \`${f.status}\` ${f.file}`).join('\n') || '_none_'}

## Phases
${r.phaseHistory.map((h) => `- ${h.at} ${h.phase}`).join('\n')}

## Diff (base → integration branch)
\`\`\`diff
${r.diff}
\`\`\`
`;
}
