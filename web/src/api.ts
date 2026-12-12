import type { FactoryPhase, FactoryReport, FactoryTotals, IssueDetail, IssueView } from '../../src/types/index';

export type { FactoryPhase, FactoryReport, IssueDetail, IssueView };

export interface RunSummary {
  runId: string;
  phase: FactoryPhase;
  repoPath: string;
  /** GitHub URL the repo was cloned from, when the run was started with one. */
  repoUrl?: string;
  featureRequest: string;
  requireApproval: boolean;
  startedAt: string;
  finished: boolean;
  failureReason?: string;
}

export interface RunDetail extends RunSummary {
  status: string;
  totals?: FactoryTotals;
  openQuestions: string[];
  risks: string[];
  warnings: string[];
  integrationBranch?: string;
  baseBranch?: string;
  delivery?: FactoryReport['delivery'];
}

export interface Health { provider: string; ready: boolean; detail: string; team: string; model: string | null; roleModels: Record<string, string> }

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const r = await fetch(path, init);
  if (r.status === 405 || r.status === 501) throw new Error('This page is not being served by the factory server. Open http://127.0.0.1:3000 instead.');
  const body = r.headers.get('content-type')?.includes('json') ? await r.json() : await r.text();
  const b = body as { error?: string; detail?: string };
  if (!r.ok) throw new Error(b.error || b.detail || r.statusText);
  return body as T;
}

const post = <T,>(path: string, body?: unknown) =>
  call<T>(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body ?? {}) });

export const getHealth = () => call<Health>('/health');
export const listRuns = () => call<RunSummary[]>('/runs');
export const getRun = (id: string) => call<RunDetail>(`/runs/${id}`);
export const getBoard = (id: string) => call<IssueView[]>(`/runs/${id}/board`);
export const getIssue = (id: string, issue: string) => call<IssueDetail>(`/runs/${id}/issues/${issue}`);
export const getLog = (id: string) => call<string>(`/runs/${id}/log`);
export const getStatusLog = (id: string) => call<string>(`/runs/${id}/status`);
export const getReport = (id: string) => call<FactoryReport>(`/runs/${id}/report`);
export const startRun = (repoPath: string, featureRequest: string, requireApproval: boolean) =>
  post<{ runId: string }>('/runs', { repoPath, featureRequest, requireApproval });
export const approvePlan = (id: string) => post<{ ok: true }>(`/runs/${id}/approve-plan`);
export const cancelRun = (id: string) => post<{ ok: true }>(`/runs/${id}/cancel`);
export const shipIssue = (id: string, issue: string) => post<{ ok: true }>(`/runs/${id}/issues/${issue}/ship`);
export const answerIssue = (id: string, issue: string, text: string) => post<{ ok: true }>(`/runs/${id}/issues/${issue}/answer`, { text });

export const PHASE_LABEL: Record<FactoryPhase, string> = {
  ANALYZING: 'Understanding', PLANNING: 'Planning', AWAITING_APPROVAL: 'Awaiting plan approval', RUNNING: 'Running',
  AWAITING_HUMAN: 'Needs a human', DELIVERING: 'Delivering', COMPLETED: 'Completed', FAILED: 'Failed',
};

export const phaseVariant = (p: FactoryPhase) =>
  (p === 'COMPLETED' ? 'success' : p === 'FAILED' ? 'destructive' : p === 'AWAITING_APPROVAL' || p === 'AWAITING_HUMAN' ? 'warning' : 'info') as
    'success' | 'destructive' | 'warning' | 'info';

export const STATUS_LABEL: Record<IssueView['status'], string> = {
  backlog: 'Backlog', todo: 'To do', in_progress: 'In progress', in_review: 'In review', blocked: 'Blocked', done: 'Done', cancelled: 'Cancelled',
};

export const statusVariant = (s: IssueView['status']) =>
  ({ backlog: 'outline', todo: 'secondary', in_progress: 'info', in_review: 'violet', blocked: 'destructive', done: 'success', cancelled: 'outline' } as const)[s];
