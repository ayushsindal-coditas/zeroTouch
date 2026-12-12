/**
 * Factory Floor reporting — the buildathon's live screen. Small JSON events over HTTP:
 *   pipeline at the start, a heartbeat every 60s (+ an extra event on every stage/status change), done at the end.
 * Reporting is best-effort by design: every call has a 5s timeout and no error ever reaches the factory.
 */
import type { AICallRecord, FactoryPhase } from '../types/index.js';
import { STATIONS, type TestCounts } from './status.js';

export type FloorStatus = 'working' | 'blocked' | 'waiting_on_human' | 'done';
export type FloorEventType = 'pipeline' | 'heartbeat' | 'stage_change' | 'human_intervention' | 'artifact' | 'done';
export type FloorEvent = { type: FloorEventType } & Record<string, unknown>;

export const FLOOR_STAGES: readonly string[] = STATIONS;

export interface FloorState {
  phase: FactoryPhase;
  request: string;
  /** Station of the lead (setup/planning/delivery). */
  leadStation?: string;
  /** Active issues and the station each one is at. */
  active: { id: string; title: string; station: string }[];
  /** Non-parent issues in scope. */
  issues: { id: string; status: string }[];
  tests: TestCounts | null;
  humanInterventions: number;
  aiCalls: AICallRecord[];
  links?: { repo?: string; deploy?: string };
  failureReason?: string;
}

const TERMINAL = new Set(['done', 'cancelled']);

export function floorStatus(s: FloorState): FloorStatus {
  if (s.phase === 'COMPLETED') return 'done';
  if (s.phase === 'FAILED') return 'blocked';
  if (s.phase === 'AWAITING_APPROVAL' || s.phase === 'AWAITING_HUMAN') return 'waiting_on_human';
  const open = s.issues.filter((i) => !TERMINAL.has(i.status));
  if (s.phase === 'RUNNING' && !s.active.length && open.length && open.every((i) => i.status === 'blocked')) return 'blocked';
  return 'working';
}

export function floorStage(s: FloorState): string {
  const idx = s.active.map((a) => FLOOR_STAGES.indexOf(a.station)).filter((i) => i >= 0);
  if (idx.length) return FLOOR_STAGES[Math.max(...idx)]!;
  return s.leadStation && FLOOR_STAGES.includes(s.leadStation) ? s.leadStation : FLOOR_STAGES[0]!;
}

export function floorNow(s: FloorState): string {
  const done = s.issues.filter((i) => i.status === 'done').length;
  const blocked = s.issues.filter((i) => i.status === 'blocked').map((i) => i.id);
  let t: string;
  switch (s.phase) {
    case 'ANALYZING': t = 'Analyzing the repo and running baseline checks'; break;
    case 'PLANNING': t = `Planning issues for: ${firstLine(s.request)}`; break;
    case 'AWAITING_APPROVAL': t = 'Waiting for a human to approve the plan'; break;
    case 'AWAITING_HUMAN': t = `Waiting for a human${blocked.length ? `: ${blocked.join(', ')} blocked` : ' to approve a merge'}`; break;
    case 'DELIVERING': t = 'Delivering the integrated result'; break;
    case 'COMPLETED': t = `Done: ${done}/${s.issues.length} issues shipped`; break;
    case 'FAILED': t = `Stopped: ${s.failureReason ?? 'not every issue shipped'}`; break;
    default:
      t = s.active.length
        ? s.active.map((a) => `${a.id} ${a.station} · ${a.title}`).join('; ')
        : blocked.length ? `Stuck: ${blocked.join(', ')} blocked` : 'Dispatching the next issue';
  }
  return clip(t, 200);
}

export function floorUsage(calls: AICallRecord[]): { llm_calls: number; by_model: Record<string, unknown>[] } {
  const by = new Map<string, { input: number; output: number; cost: number; hasCost: boolean }>();
  for (const c of calls) {
    const m = c.model || 'unknown';
    const e = by.get(m) ?? { input: 0, output: 0, cost: 0, hasCost: false };
    e.input += c.tokens?.input ?? 0;
    e.output += c.tokens?.output ?? 0;
    if (typeof c.costUsd === 'number' && c.costUsd > 0) { e.cost += c.costUsd; e.hasCost = true; }
    by.set(m, e);
  }
  return {
    llm_calls: calls.length,
    by_model: [...by].map(([model, e]) => ({
      model, input_tokens: e.input, output_tokens: e.output, ...(e.hasCost ? { cost_usd: Math.round(e.cost * 10000) / 10000 } : {}),
    })),
  };
}

/** Full-state event body (a heartbeat unless another type is given). */
export function floorEvent(s: FloorState, type: FloorEventType = 'heartbeat', message?: string): FloorEvent {
  const ev: FloorEvent = {
    type,
    stage: floorStage(s),
    status: floorStatus(s),
    now: floorNow(s),
    progress: { done: s.issues.filter((i) => i.status === 'done').length, total: s.issues.length },
    agents_active: s.active.length,
    human_interventions: s.humanInterventions,
    usage: floorUsage(s.aiCalls),
  };
  if (s.tests) ev.tests = { passed: s.tests.passed, failed: Math.max(0, s.tests.total - s.tests.passed) };
  if (s.links && Object.keys(s.links).length) ev.links = s.links;
  if (message) ev.message = clip(message, 200);
  return ev;
}

export interface FloorReporterOptions {
  /** Minimum gap between state-change events (ms). Heartbeats are separate. */
  minGapMs?: number;
  heartbeatMs?: number;
  timeoutMs?: number;
}

export class FloorReporter {
  private lastSent = 0;
  private pending?: FloorEvent;
  private flushTimer?: NodeJS.Timeout;
  private heartbeat?: NodeJS.Timeout;
  private stopped = false;
  private logged = new Set<string>();
  private inflight = new Set<Promise<void>>();
  private minGapMs: number;
  private heartbeatMs: number;
  private timeoutMs: number;

  constructor(private url: string, private token: string | undefined, private log: (m: string) => void, opts: FloorReporterOptions = {}) {
    this.minGapMs = opts.minGapMs ?? 5000;
    this.heartbeatMs = opts.heartbeatMs ?? 60_000;
    this.timeoutMs = opts.timeoutMs ?? 5000;
  }

  /** POST one event. Never throws. */
  send(event: FloorEvent): Promise<void> {
    this.lastSent = Date.now();
    const p = this.post(event).finally(() => this.inflight.delete(p));
    this.inflight.add(p);
    return p;
  }

  private async post(event: FloorEvent): Promise<void> {
    try {
      const res = await fetch(this.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(this.token ? { Authorization: `Bearer ${this.token}` } : {}) },
        body: JSON.stringify(event),
        signal: AbortSignal.timeout(this.timeoutMs),
      });
      if (!res.ok) {
        const body = await res.text().catch(() => '');
        this.once(`http-${res.status}`, `Factory Floor rejected a ${event.type} event: HTTP ${res.status} ${body.slice(0, 300)}`);
      }
    } catch (e) {
      this.once('network', `Factory Floor unreachable (${e instanceof Error ? e.message : e}); the run continues without it`);
    }
  }

  /** Queue a state-change event; combined with others so at most one goes out per minGapMs. */
  push(event: FloorEvent): void {
    if (this.stopped) return;
    // A human_intervention keeps its type and message when a later state change is merged into it.
    this.pending = this.pending?.type === 'human_intervention'
      ? { ...event, type: 'human_intervention', message: this.pending.message }
      : event;
    if (this.flushTimer) return;
    const wait = this.lastSent + this.minGapMs - Date.now();
    if (wait <= 0) { void this.flush(); return; }
    this.flushTimer = setTimeout(() => { this.flushTimer = undefined; void this.flush(); }, wait);
    this.flushTimer.unref?.();
  }

  /** Heartbeat on a timer outside the agent loop, so it keeps going while an agent is busy. */
  startHeartbeat(build: () => FloorEvent): void {
    this.heartbeat = setInterval(() => {
      if (this.stopped) return;
      try { void this.send(build()); } catch (e) { this.once('build', `Factory Floor heartbeat skipped: ${e}`); }
    }, this.heartbeatMs);
    this.heartbeat.unref?.();
  }

  /** Stop timers and send one last event (awaited, bounded by the timeout). */
  async final(event: FloorEvent): Promise<void> {
    this.stopped = true;
    clearInterval(this.heartbeat);
    clearTimeout(this.flushTimer);
    this.flushTimer = undefined;
    this.pending = undefined;
    // Anything still in flight must land first: a late "working" after done would clear the finish time.
    await Promise.all([...this.inflight]);
    await this.send(event);
  }

  private async flush(): Promise<void> {
    const ev = this.pending;
    this.pending = undefined;
    if (ev && !this.stopped) await this.send(ev);
  }

  private once(key: string, msg: string): void {
    if (this.logged.has(key)) return;
    this.logged.add(key);
    this.log(msg);
  }
}

function firstLine(s: string): string {
  return (s.trim().split(/\r?\n/)[0] ?? '').trim();
}

function clip(s: string, max: number): string {
  const one = s.replace(/\s+/g, ' ').trim();
  return one.length > max ? `${one.slice(0, max - 1)}…` : one;
}
