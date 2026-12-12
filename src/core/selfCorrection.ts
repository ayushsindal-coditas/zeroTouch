import type { AIProvider, AIResult, CommandResult, RepoAnalysis } from '../types/index.js';
import { editPermissions, contextBlock, failureContext } from './implementation.js';

export async function repair(
  ai: AIProvider, cwd: string, a: RepoAnalysis, feature: string, plan: string,
  failed: CommandResult[], attempt: number, previousViolations: string[], timeoutMs: number,
): Promise<AIResult> {
  const prompt = `You are the repair stage of an autonomous software factory. The feature below was implemented, but verification failed (repair attempt ${attempt}). Fix the problem by editing the code.

## Feature request
${feature}

## Plan that was followed
${plan}

## Failing verification output
${failureContext(failed)}

## Repository context
${contextBlock(a)}

Rules:
- Fix the root cause in the implementation. Do NOT delete, skip, or weaken tests or assertions to make them pass; existing tests are the source of truth.
- If a test you added is itself wrong, you may correct that new test, but never loosen existing ones.
- Keep changes minimal and follow existing conventions. Do not touch .env/secret files or git.
${previousViolations.length ? `- The factory reverted these illegal edits last time, do not repeat them:\n${previousViolations.map((v) => `  * ${v}`).join('\n')}\n` : ''}
When finished, reply with a short summary of what you fixed.`;
  return ai.run({ label: `fix-${attempt}`, prompt, cwd, permissions: editPermissions(a), timeoutMs });
}
