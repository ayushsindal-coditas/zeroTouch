/**
 * The factory issue board — a TypeScript port of product-factory's scripts/board.py with the SAME on-disk format,
 * so `python board.py list` works on a board this writes and vice versa.
 *
 *   <root>/config.json      {"prefix": "PF", "next": 1}
 *   <root>/board/PF-<n>.md  frontmatter + body + append-only "## Activity" log
 *
 * The board is "the only record that counts": every agent hand-off is written here.
 * All operations are synchronous, so within one Node process they can never interleave.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync, appendFileSync } from 'node:fs';
import { join } from 'node:path';

export const STATUSES = ['backlog', 'todo', 'in_progress', 'in_review', 'blocked', 'done', 'cancelled'] as const;
export type IssueStatus = (typeof STATUSES)[number];
export const TERMINAL = new Set<IssueStatus>(['done', 'cancelled']);
export const PRIORITIES = ['urgent', 'high', 'medium', 'low', 'none'] as const;
export type Priority = (typeof PRIORITIES)[number];
const FIELDS = ['id', 'title', 'status', 'priority', 'assignee', 'parent', 'stage', 'blocked_by', 'branch', 'pr', 'review_rounds', 'created', 'updated'] as const;
const EDITABLE = new Set(['title', 'priority', 'assignee', 'parent', 'stage', 'blocked_by', 'branch', 'pr', 'review_rounds']);

export interface Activity { at: string; author: string; text: string }

export interface Issue {
  id: string;
  title: string;
  status: IssueStatus;
  priority: Priority;
  assignee: string | null;
  parent: string | null;
  stage: number | null;
  blocked_by: string[];
  branch: string | null;
  pr: string | null;
  review_rounds: number;
  created: string;
  updated: string;
  /** Raw body, including the "## Activity" section (exactly what board.py stores). */
  body: string;
}

export class BoardError extends Error {}

export function now(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

const num = (id: string) => Number(/(\d+)$/.exec(id ?? '')?.[1] ?? 0);

function fmt(v: unknown): string {
  if (Array.isArray(v)) return `[${v.join(', ')}]`;
  return v === null || v === undefined ? '' : String(v);
}

function parseValue(key: string, raw: string): unknown {
  const v = raw.trim();
  if (key === 'blocked_by') {
    const inner = v.replace(/^\[|\]$/g, '').trim();
    return inner ? inner.split(',').map((s) => s.trim()).filter(Boolean) : [];
  }
  if (key === 'stage' || key === 'review_rounds') return /^\d+$/.test(v) ? Number(v) : key === 'review_rounds' ? 0 : null;
  return v || null;
}

export function parseIssue(text: string): Issue {
  const m = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(text.replace(/\r\n/g, '\n'));
  if (!m) throw new BoardError('issue file has no frontmatter');
  const meta: Record<string, unknown> = {};
  for (const line of m[1]!.split('\n')) {
    const i = line.indexOf(':');
    if (i < 0) continue;
    const k = line.slice(0, i).trim();
    meta[k] = parseValue(k, line.slice(i + 1));
  }
  meta.body = m[2] ?? '';
  meta.blocked_by ??= [];
  meta.review_rounds ??= 0;
  meta.priority ??= 'none';
  return meta as unknown as Issue;
}

export function serializeIssue(issue: Issue): string {
  const head = FIELDS.map((k) => `${k}: ${fmt(issue[k])}`).join('\n');
  return `---\n${head}\n---\n${issue.body ?? ''}`;
}

/** Split a body into its description and its Activity entries. */
export function splitBody(body: string): { description: string; activity: Activity[] } {
  const idx = ('\n' + body).indexOf('\n## Activity');
  if (idx < 0) return { description: body.trim(), activity: [] };
  const description = body.slice(0, Math.max(0, idx - 1)).trim();
  const log = body.slice(idx - 1 + '\n## Activity'.length);
  const activity: Activity[] = [];
  for (const chunk of log.split(/\n### /).slice(1)) {
    const nl = chunk.indexOf('\n');
    const head = nl < 0 ? chunk : chunk.slice(0, nl);
    const [at, author] = head.split(' · ');
    activity.push({ at: (at ?? '').trim(), author: (author ?? '').trim(), text: (nl < 0 ? '' : chunk.slice(nl)).trim() });
  }
  return { description, activity };
}

export interface CreateOpts {
  title: string;
  body?: string;
  status?: IssueStatus;
  priority?: Priority;
  assignee?: string;
  parent?: string;
  stage?: number;
  blockedBy?: string[];
  author?: string;
}

export class Board {
  readonly root: string;
  private dir: string;

  constructor(root: string) {
    this.root = root;
    this.dir = join(root, 'board');
  }

  /** Create the board (idempotent). `gitInfoDir` is <git-common-dir>/info — `.factory/` is appended to its exclude file. */
  init(prefix = 'PF', gitInfoDir?: string): this {
    mkdirSync(this.dir, { recursive: true });
    const cfg = join(this.root, 'config.json');
    if (!existsSync(cfg)) writeFileSync(cfg, JSON.stringify({ prefix: prefix.toUpperCase(), next: 1 }, null, 2));
    if (gitInfoDir) {
      mkdirSync(gitInfoDir, { recursive: true });
      const ex = join(gitInfoDir, 'exclude');
      const cur = existsSync(ex) ? readFileSync(ex, 'utf8') : '';
      if (!cur.split(/\r?\n/).includes('.factory/')) appendFileSync(ex, `${cur && !cur.endsWith('\n') ? '\n' : ''}.factory/\n`);
    }
    return this;
  }

  private config(): { prefix: string; next: number } {
    const p = join(this.root, 'config.json');
    return existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : { prefix: 'PF', next: 1 };
  }

  private path(id: string) {
    return join(this.dir, `${id.toUpperCase()}.md`);
  }

  private write(issue: Issue): void {
    issue.updated = now();
    const p = this.path(issue.id);
    writeFileSync(`${p}.tmp`, serializeIssue(issue));
    renameSync(`${p}.tmp`, p);
  }

  private appendActivity(issue: Issue, author: string, text: string): void {
    let body = (issue.body ?? '').replace(/\n+$/, '');
    if (!('\n' + body).includes('\n## Activity')) body += '\n\n## Activity';
    issue.body = `${body}\n\n### ${now()} · ${author}\n\n${text.trim()}\n`;
  }

  all(): Issue[] {
    if (!existsSync(this.dir)) throw new BoardError('no board here yet: init first');
    return readdirSync(this.dir)
      .filter((f) => f.endsWith('.md'))
      .map((f) => parseIssue(readFileSync(join(this.dir, f), 'utf8')))
      .sort((a, b) => num(a.id) - num(b.id));
  }

  get(id: string): Issue {
    const p = this.path(id);
    if (!existsSync(p)) throw new BoardError(`no issue ${id}`);
    return parseIssue(readFileSync(p, 'utf8'));
  }

  has(id: string): boolean {
    return existsSync(this.path(id));
  }

  create(o: CreateOpts): Issue {
    if (o.parent && !this.has(o.parent)) throw new BoardError(`parent ${o.parent} does not exist`);
    if (o.priority && !PRIORITIES.includes(o.priority)) throw new BoardError(`bad priority ${o.priority}`);
    const cfg = this.config();
    const existing = existsSync(this.dir) ? this.all().map((i) => num(i.id)) : [];
    const n = Math.max(cfg.next ?? 1, existing.length ? Math.max(...existing) + 1 : 1);
    cfg.next = n + 1;
    writeFileSync(join(this.root, 'config.json'), JSON.stringify(cfg, null, 2));
    const t = now();
    const status = o.status ?? 'backlog';
    const issue: Issue = {
      id: `${cfg.prefix}-${n}`, title: o.title.trim(), status, priority: o.priority ?? 'none', assignee: o.assignee ?? null,
      parent: o.parent?.toUpperCase() ?? null, stage: o.stage ?? null, blocked_by: (o.blockedBy ?? []).map((b) => b.toUpperCase()),
      branch: null, pr: null, review_rounds: 0, created: t, updated: t, body: (o.body ?? '').trim(),
    };
    this.appendActivity(issue, o.author ?? 'lead', `Created with status \`${status}\`.`);
    this.write(issue);
    return issue;
  }

  waitsOn(issue: Issue, issues: Issue[] = this.all()): string[] {
    const byId = new Map(issues.map((i) => [i.id, i]));
    const waits = issue.blocked_by.filter((b) => !TERMINAL.has(byId.get(b)?.status as IssueStatus));
    if (issue.parent && issue.stage) {
      for (const s of issues) {
        if (s.id !== issue.id && s.parent === issue.parent && s.stage && s.stage < issue.stage && !TERMINAL.has(s.status)) waits.push(s.id);
      }
    }
    return [...new Set(waits)].sort((a, b) => num(a) - num(b));
  }

  /** todo issues with nothing left to wait on. `scope` restricts to a set of ids (one run's issues). */
  ready(scope?: Set<string>): Issue[] {
    const all = this.all();
    return all.filter((i) => i.status === 'todo' && (!scope || scope.has(i.id)) && this.waitsOn(i, all).length === 0);
  }

  children(id: string): Issue[] {
    return this.all().filter((i) => i.parent === id.toUpperCase());
  }

  setStatus(id: string, next: IssueStatus, o: { author?: string; note?: string; humanApproved?: boolean; duplicateOf?: string } = {}): Issue {
    if (!STATUSES.includes(next)) throw new BoardError(`bad status ${next}`);
    if (next === 'done' && !o.humanApproved) throw new BoardError('done requires human approval (--human-approved)');
    if (o.duplicateOf && next !== 'cancelled') throw new BoardError('duplicateOf only with cancelled');
    const i = this.get(id);
    const old = i.status;
    i.status = next;
    let text = `Status \`${old}\` → \`${next}\`.`;
    if (o.duplicateOf) text += ` Duplicate of ${o.duplicateOf.toUpperCase()}.`;
    if (o.note?.trim()) text += `\n\n${o.note.trim()}`;
    this.appendActivity(i, o.author ?? 'lead', text);
    this.write(i);
    return i;
  }

  comment(id: string, text: string, author = 'lead'): Issue {
    if (!text.trim()) throw new BoardError('empty comment');
    const i = this.get(id);
    this.appendActivity(i, author, text);
    this.write(i);
    return i;
  }

  set(id: string, values: Partial<Record<'title' | 'priority' | 'assignee' | 'parent' | 'stage' | 'blocked_by' | 'branch' | 'pr' | 'review_rounds', unknown>>, author = 'lead'): Issue {
    const i = this.get(id) as unknown as Record<string, unknown>;
    const changes: string[] = [];
    for (const [k, v] of Object.entries(values)) {
      if (!EDITABLE.has(k)) throw new BoardError(`cannot set ${k}`);
      if (k === 'priority' && !PRIORITIES.includes(v as Priority)) throw new BoardError(`bad priority ${v}`);
      i[k] = k === 'blocked_by' ? (v as string[]).map((s) => s.toUpperCase()) : v;
      changes.push(`${k}=${fmt(v)}`);
    }
    this.appendActivity(i as unknown as Issue, author, `Updated ${changes.join(', ')}.`);
    this.write(i as unknown as Issue);
    return i as unknown as Issue;
  }
}
