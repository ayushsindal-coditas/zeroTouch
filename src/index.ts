import express from 'express';
import { resolve, sep, join } from 'node:path';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadConfig, loadEnvFileIfPresent, type FactoryConfig } from './core/config.js';
import { newRunId } from './core/orchestrator.js';
import { OpenCodeProvider } from './ai/opencode.js';
import { Factory, type ProviderFor } from './factory/lead.js';
import { Board, splitBody } from './factory/board.js';
import { cloneDirFor, cloneOrUpdate, looksLikeUrl, parseGithubUrl } from './tools/clone.js';
import type { AgentRole, AIProvider, FactoryPhase, FactoryReport, IssueDetail } from './types/index.js';

interface RunRecord {
  runId: string;
  phase: FactoryPhase;
  repoPath: string;
  featureRequest: string;
  requireApproval: boolean;
  startedAt: string;
  /** GitHub URL the repo was cloned from, when the run was started with one. */
  repoUrl?: string;
  /** Set while the repo is being cloned (before the factory starts). */
  preparing?: string;
  /** Stop was requested while the repo was still cloning: the factory never starts. */
  stopRequested?: boolean;
  /** Why the run failed before the factory started (e.g. the clone failed). */
  error?: string;
  factory?: Factory; // live runs
  report?: FactoryReport; // finished runs
}

/** One opencode provider per role, so each role can use its own (free) model. */
export function opencodeAgents(cfg: FactoryConfig): ProviderFor {
  const cache = new Map<string, OpenCodeProvider>();
  return (role: AgentRole) => {
    const model = cfg.roleModels[role] ?? cfg.opencodeModel;
    const key = model ?? '';
    if (!cache.has(key)) cache.set(key, new OpenCodeProvider({ bin: cfg.opencodeBin, model, fallbacks: cfg.fallbackModels }));
    return cache.get(key)!;
  };
}

function loadFinishedRuns(cfg: FactoryConfig): RunRecord[] {
  const dir = join(cfg.homeDir, 'runs');
  if (!existsSync(dir)) return [];
  const out: RunRecord[] = [];
  for (const id of readdirSync(dir)) {
    const f = join(dir, id, 'report.json');
    if (!existsSync(f)) continue;
    try {
      const r = JSON.parse(readFileSync(f, 'utf8')) as FactoryReport;
      if (r.kind !== 'factory') continue; // single-agent v0.1 reports are not shown
      out.push({ runId: r.runId, phase: r.status, repoPath: r.repoPath, featureRequest: r.featureRequest, requireApproval: r.requireApproval, startedAt: r.startedAt, report: r });
    } catch { /* skip unreadable */ }
  }
  return out;
}

export function createApp(cfg: FactoryConfig, agents: ProviderFor | AIProvider) {
  const providerFor: ProviderFor = typeof agents === 'function' ? agents : () => agents;
  const app = express();
  app.use(express.json({ limit: '256kb' }));
  // Block cross-site requests to this local API (browsers always send Origin on cross-origin POSTs).
  app.use((req, res, next) => {
    const o = req.headers.origin;
    if (o && req.method !== 'GET' && new URL(o).host !== req.headers.host) { res.status(403).json({ error: 'cross-origin request refused' }); return; }
    next();
  });
  const here = fileURLToPath(new URL('.', import.meta.url)); // src/ (tsx) or dist/src/ (built)
  const publicDir = [join(here, '..', 'web', 'dist'), join(here, '..', '..', 'web', 'dist'), join(here, '..', 'public'), join(here, '..', '..', 'public')]
    .find((p) => existsSync(join(p, 'index.html'))) ?? resolve('public');
  app.use(express.static(publicDir));

  const runs = new Map<string, RunRecord>(loadFinishedRuns(cfg).map((r) => [r.runId, r]));
  const get = (id: string, res: express.Response): RunRecord | undefined => {
    const rec = runs.get(id);
    if (!rec) res.status(404).json({ error: 'unknown run' });
    return rec;
  };
  /** Board for a finished run (read from disk, filtered to the run's issues). */
  const finishedBoard = (rec: RunRecord) => (rec.report?.boardDir && existsSync(rec.report.boardDir) ? new Board(rec.report.boardDir) : null);

  app.get('/health', async (_req, res) => {
    const ai = providerFor('builder');
    const ready = await ai.checkReady();
    res.status(ready.ready ? 200 : 503).json({ provider: ai.name, team: cfg.team, model: cfg.opencodeModel ?? null, roleModels: cfg.roleModels, ...ready });
  });

  app.post('/runs', (req, res) => {
    const { featureRequest, requireApproval } = req.body ?? {};
    let { repoPath, repoUrl } = req.body ?? {};
    if (typeof repoPath === 'string' && !repoUrl && looksLikeUrl(repoPath)) { repoUrl = repoPath; repoPath = undefined; }
    if ((typeof repoPath !== 'string' && typeof repoUrl !== 'string') || typeof featureRequest !== 'string' || !featureRequest.trim()) {
      res.status(400).json({ error: 'Body must be { repoPath: string | repoUrl: string, featureRequest: string, requireApproval?: boolean }' });
      return;
    }
    let abs: string;
    let ref: ReturnType<typeof parseGithubUrl> = null;
    if (typeof repoUrl === 'string') {
      ref = parseGithubUrl(repoUrl);
      if (!ref) { res.status(400).json({ error: 'Only https://github.com/<owner>/<repo> URLs can be cloned' }); return; }
      abs = cloneDirFor(cfg.reposDir, ref);
    } else {
      abs = resolve(repoPath as string);
      if (cfg.allowedRepoRoots.length && !cfg.allowedRepoRoots.some((r) => abs === r || abs.startsWith(r + sep))) {
        res.status(403).json({ error: 'repoPath is outside ALLOWED_REPO_ROOTS' });
        return;
      }
    }
    const busy = [...runs.values()].find((r) => (r.factory || r.preparing) && r.repoPath === abs);
    if (busy) { res.status(409).json({ error: `run ${busy.runId} is still working on this repository` }); return; }
    const runId = newRunId();
    const approval = typeof requireApproval === 'boolean' ? requireApproval : cfg.requireApproval;
    const rec: RunRecord = { runId, phase: 'ANALYZING', repoPath: abs, featureRequest, requireApproval: approval, startedAt: new Date().toISOString() };
    runs.set(runId, rec);
    const start = () => {
      const factory = new Factory(cfg, providerFor, { repoPath: abs, featureRequest, requireApproval: approval }, runId, { onPhase: (p) => { rec.phase = p; } });
      rec.factory = factory;
      return factory.run()
        .then((r) => { rec.report = r; rec.phase = r.status; })
        .catch((e) => { rec.phase = 'FAILED'; console.error('run crashed', e); })
        .finally(() => { rec.factory = undefined; });
    };
    if (ref) {
      const r = ref;
      rec.repoUrl = `https://github.com/${r.owner}/${r.repo}`;
      rec.preparing = `Cloning ${rec.repoUrl}…`;
      cloneOrUpdate(r, abs, { token: cfg.githubToken, log: (m) => { rec.preparing = m; console.log(`[${runId}] ${m}`); } })
        .then((c) => {
          console.log(`[${runId}] ${rec.repoUrl}: ${c.action} at ${c.path}`);
          rec.preparing = undefined;
          if (rec.stopRequested) { rec.phase = 'FAILED'; rec.error = 'Run cancelled by a human before it started'; return; }
          return start();
        })
        .catch((e) => { rec.preparing = undefined; rec.phase = 'FAILED'; rec.error = (e as Error).message; console.error(`[${runId}] clone failed`, e); });
    } else {
      void start();
    }
    res.status(202).json({ runId, status: `/runs/${runId}`, repoPath: abs });
  });

  app.get('/runs', (_req, res) => {
    const list = [...runs.values()].map((r) => ({
      runId: r.runId, phase: r.phase, repoPath: r.repoPath, repoUrl: r.repoUrl, featureRequest: r.featureRequest, requireApproval: r.requireApproval,
      startedAt: r.startedAt, finished: !!r.report || !!r.error, failureReason: r.report?.failureReason ?? r.error,
    }));
    res.json(list.sort((a, b) => b.startedAt.localeCompare(a.startedAt)));
  });

  app.get('/runs/:id', (req, res) => {
    const rec = get(req.params.id, res);
    if (!rec) return;
    const live = rec.factory?.report ?? rec.report;
    res.json({
      runId: rec.runId, phase: rec.phase, repoPath: rec.repoPath, repoUrl: rec.repoUrl, featureRequest: rec.featureRequest, requireApproval: rec.requireApproval,
      startedAt: rec.startedAt, finished: !!rec.report || !!rec.error, failureReason: rec.report?.failureReason ?? rec.error,
      status: rec.factory?.statusText() ?? rec.report?.lastStatus ?? rec.preparing ?? rec.error ?? '',
      totals: live?.totals, openQuestions: live?.openQuestions ?? [], risks: live?.risks ?? [], warnings: live?.warnings ?? [],
      integrationBranch: live?.integrationBranch, baseBranch: live?.baseBranch, delivery: live?.delivery,
    });
  });

  app.get('/runs/:id/board', (req, res) => {
    const rec = get(req.params.id, res);
    if (!rec) return;
    if (rec.factory) { res.json(rec.factory.boardView()); return; }
    const b = finishedBoard(rec);
    if (!b || !rec.report) { res.json(rec.report?.issues ?? []); return; }
    // Refresh statuses from disk (a human may have used board.py since), keep the run's own view otherwise.
    const all = b.all();
    res.json(rec.report.issues.map((v) => {
      const i = all.find((x) => x.id === v.id);
      return i ? { ...v, status: i.status, reviewRounds: i.review_rounds, updated: i.updated, station: undefined, awaitingShip: false } : v;
    }));
  });

  app.get('/runs/:id/issues/:issueId', (req, res) => {
    const rec = get(req.params.id, res);
    if (!rec) return;
    let detail: IssueDetail | null = rec.factory?.issueDetail(req.params.issueId) ?? null;
    if (!detail && rec.report) {
      const v = rec.report.issues.find((i) => i.id === req.params.issueId.toUpperCase());
      const b = finishedBoard(rec);
      if (v && b?.has(v.id)) {
        const i = b.get(v.id);
        detail = { ...v, status: i.status, ...splitBody(i.body) };
      }
    }
    if (!detail) { res.status(404).json({ error: 'unknown issue' }); return; }
    res.json(detail);
  });

  app.get('/runs/:id/status', (req, res) => {
    const rec = get(req.params.id, res);
    if (!rec) return;
    const f = join(cfg.homeDir, 'runs', rec.runId, 'status.log');
    res.type('text/plain').send(existsSync(f) ? readFileSync(f, 'utf8') : '');
  });

  app.get('/runs/:id/log', (req, res) => {
    const rec = get(req.params.id, res);
    if (!rec) return;
    const f = join(cfg.homeDir, 'runs', rec.runId, 'run.log');
    res.type('text/plain').send(existsSync(f) ? readFileSync(f, 'utf8') : '');
  });

  app.get('/runs/:id/report', (req, res) => {
    const rec = get(req.params.id, res);
    if (!rec) return;
    if (!rec.report) { res.status(404).json({ error: 'report not available yet (run still going)' }); return; }
    res.json(rec.report);
  });

  const control = (fn: (f: Factory, req: express.Request) => boolean, what: string) => (req: express.Request, res: express.Response) => {
    const rec = get(String(req.params.id), res);
    if (!rec) return;
    if (!rec.factory) { res.status(409).json({ error: rec.preparing ? 'run is still cloning its repository' : 'run is finished' }); return; }
    if (!fn(rec.factory, req)) { res.status(409).json({ error: `cannot ${what} right now` }); return; }
    res.json({ ok: true });
  };
  app.post('/runs/:id/approve-plan', control((f) => f.approvePlan(), 'approve the plan'));
  app.post('/runs/:id/cancel', (req, res, next) => {
    const rec = runs.get(String(req.params.id));
    if (rec?.preparing && !rec.factory) { rec.stopRequested = true; rec.preparing = 'Stopping after the clone finishes…'; res.json({ ok: true }); return; }
    next();
  }, control((f) => { f.cancel(); return true; }, 'cancel'));
  app.post('/runs/:id/issues/:issueId/ship', control((f, req) => f.ship(String(req.params.issueId)), 'ship this issue'));
  app.post('/runs/:id/issues/:issueId/answer', control((f, req) => typeof req.body?.text === 'string' && f.answer(String(req.params.issueId), req.body.text), 'answer this issue'));

  return app;
}

if (import.meta.url === new URL(`file:///${process.argv[1]?.replace(/\\/g, '/')}`).href || process.argv[1]?.endsWith('index.ts')) {
  loadEnvFileIfPresent();
  const cfg = loadConfig();
  createApp(cfg, opencodeAgents(cfg)).listen(cfg.port, '127.0.0.1', () => {
    console.log(`Product factory listening on http://127.0.0.1:${cfg.port} (team ${cfg.team}, model ${cfg.opencodeModel ?? 'opencode default'})`);
  });
}
