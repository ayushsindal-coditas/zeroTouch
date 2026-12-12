import type { AIProvider, AIResult, CommandResult, RepoAnalysis, ToolPermissions } from '../types/index.js';
import { tail } from '../tools/exec.js';

/** Files the AI may never read or modify. Deny rules win over allow rules. */
const SECRET_GLOBS = ['**/.env*', '**/*.pem', '**/*.key', '**/id_rsa*', '**/.npmrc', '**/secrets/**', '**/.git/**'];
const secretDeny = (): string[] => SECRET_GLOBS.flatMap((g) => [`Read(${g})`, `Edit(${g})`, `Write(${g})`]);

export const PLAN_PERMISSIONS: ToolPermissions = {
  allow: ['Read', 'Glob', 'Grep'],
  deny: ['Edit', 'Write', 'Bash', 'WebFetch', 'WebSearch', ...secretDeny()],
};

/** Edit permissions + Bash limited to the exact verification commands discovered for this repo. */
export function editPermissions(analysis: RepoAnalysis): ToolPermissions {
  const verify = analysis.commands.filter((c) => c.kind !== 'install').map((c) => `Bash(${c.command})`);
  return {
    allow: ['Read', 'Glob', 'Grep', 'Edit', 'Write', ...verify],
    deny: ['WebFetch', 'WebSearch', 'Bash(git:*)', 'Bash(curl:*)', 'Bash(wget:*)', 'Bash(rm:*)', ...secretDeny()],
  };
}

/** Tester: read + edit, no shell. The factory runs the suite right after the tester, so its own runs are pure cost. */
export function testerPermissions(analysis: RepoAnalysis): ToolPermissions {
  const p = editPermissions(analysis);
  return { allow: p.allow.filter((a) => !a.startsWith('Bash')), deny: [...p.deny, 'Bash'] };
}

export function contextBlock(a: RepoAnalysis): string {
  const langs = Object.entries(a.languages).sort((x, y) => y[1] - x[1]).map(([l, n]) => `${l} (${n})`).join(', ');
  return [
    `Languages: ${langs || 'unknown'}`,
    `Frameworks/tools: ${a.frameworks.join(', ') || 'none detected'}`,
    `Package manager: ${a.packageManager ?? 'n/a'}`,
    `Verification commands: ${a.commands.filter((c) => c.kind !== 'install').map((c) => `${c.kind}: ${c.command}`).join(' | ') || 'none'}`,
    `Config files: ${a.configFiles.join(', ') || 'none'}`,
    `Existing test files: ${a.testFiles.slice(0, 30).join(', ') || 'none'}`,
    `Likely relevant source files: ${a.relevantFiles.slice(0, 25).join(', ')}`,
    a.readmeExcerpt ? `README excerpt:\n${a.readmeExcerpt}` : '',
  ].filter(Boolean).join('\n');
}

const RULES = `Rules:
- Follow the existing code style, module system and conventions of this repository.
- Make the smallest change that fully implements the request. No unrelated refactoring.
- NEVER delete, skip, or weaken existing tests or assertions. You may ADD new tests (prefer new test cases in the existing test files' style).
- Do not read or modify .env files, keys or other secrets. Do not touch git; the factory handles version control.
- Do not install dependencies unless the request requires it.`;

export async function createPlan(ai: AIProvider, cwd: string, a: RepoAnalysis, feature: string, timeoutMs: number): Promise<AIResult> {
  const prompt = `You are the planning stage of an autonomous software factory. Explore this repository (read-only) and write a concrete implementation plan for the feature request below.

## Feature request
${feature}

## Repository context
${contextBlock(a)}

Output a concise plan in markdown with: (1) Understanding of the request, (2) Files to change/create and exactly what changes in each, (3) Tests to add, (4) Risks/edge cases. Do not modify anything.`;
  return ai.run({ label: 'plan', prompt, cwd, permissions: PLAN_PERMISSIONS, timeoutMs });
}

export async function implementPlan(ai: AIProvider, cwd: string, a: RepoAnalysis, feature: string, plan: string, timeoutMs: number): Promise<AIResult> {
  const prompt = `You are the implementation stage of an autonomous software factory. Implement the feature below by editing files in the current working directory, following the plan.

## Feature request
${feature}

## Plan
${plan}

## Repository context
${contextBlock(a)}

${RULES}
- Add or update tests that cover the new behaviour.
- You may run the verification commands listed above to check your work.
When finished, reply with a short summary of what you changed.`;
  return ai.run({ label: 'implement', prompt, cwd, permissions: editPermissions(a), timeoutMs });
}

export function failureContext(results: CommandResult[]): string {
  return results
    .filter((r) => !r.passed)
    .map((r) => `### ${r.spec.kind} \`${r.spec.command}\` — ${r.timedOut ? 'TIMED OUT' : `exit code ${r.exitCode}`}\n\`\`\`\n${tail(`${r.stdout}\n${r.stderr}`.trim(), 6000)}\n\`\`\``)
    .join('\n\n');
}
