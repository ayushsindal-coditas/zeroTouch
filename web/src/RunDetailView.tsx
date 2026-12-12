import { useEffect, useState } from 'react';
import { CoinsIcon, GitCommitIcon, ListChecksIcon, TestTubeIcon } from '@phosphor-icons/react';
import {
  Alert, AlertDescription, Badge, Banner, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, CodeBlock,
  Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, InlineCode, Stack, StatCard, StatCardRow,
  Step, Stepper, Table, TableBody, TableCell, TableHead, TableHeader, TableRow, Tabs, TabsContent, TabsList, TabsTrigger, Text,
} from '@coditas-ai/sunset-ui';
import {
  approvePlan, cancelRun, getBoard, getLog, getReport, getRun, getStatusLog, PHASE_LABEL, phaseVariant, STATUS_LABEL, statusVariant,
  type FactoryReport, type IssueView, type RunDetail,
} from './api';
import { IssueSheet } from './IssueSheet';

const STATIONS = ['understand', 'specify', 'plan', 'build', 'test', 'review', 'deploy', 'watch'];

/** "key: value" lines of the status block. */
function statusField(status: string, key: string): string {
  return new RegExp(`^${key}: (.*)$`, 'm').exec(status)?.[1] ?? '';
}

function ChecksTable({ title, results }: { title: string; results: FactoryReport['baseline'] }) {
  return (
    <Card>
      <CardHeader><CardTitle>{title}</CardTitle></CardHeader>
      <CardContent>
        {results.length === 0 ? <Text tone="muted">None</Text> : (
          <Table>
            <TableHeader><TableRow><TableHead>Kind</TableHead><TableHead>Command</TableHead><TableHead>Result</TableHead></TableRow></TableHeader>
            <TableBody>
              {results.map((r, i) => (
                <TableRow key={i}>
                  <TableCell>{r.spec.kind}</TableCell>
                  <TableCell><InlineCode>{r.spec.command}</InlineCode></TableCell>
                  <TableCell><Badge variant={r.passed ? 'success' : 'destructive'}>{r.passed ? 'pass' : r.timedOut ? 'timeout' : `exit ${r.exitCode}`}</Badge></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}

function BoardTable({ issues, onOpen }: { issues: IssueView[]; onOpen: (id: string) => void }) {
  if (!issues.length) return <Card><CardContent><Text tone="muted">The planner hasn't filed any issues yet.</Text></CardContent></Card>;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Board</CardTitle>
        <CardDescription>Every hand-off is written to the issue. Open one to see who did what, and why.</CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow><TableHead>ID</TableHead><TableHead>Title</TableHead><TableHead>Stage</TableHead><TableHead>Status</TableHead><TableHead>Station</TableHead><TableHead>Rework</TableHead></TableRow>
          </TableHeader>
          <TableBody>
            {issues.map((i) => (
              <TableRow key={i.id} clickable onClick={() => onOpen(i.id)}>
                <TableCell>{i.id}</TableCell>
                <TableCell maxWidth={280} truncate>{i.isParent ? `${i.title} (parent)` : i.title}</TableCell>
                <TableCell>{i.stage ?? '–'}</TableCell>
                <TableCell>
                  <Stack direction="row" gap={1} wrap>
                    <Badge variant={statusVariant(i.status)}>{STATUS_LABEL[i.status]}</Badge>
                    {i.awaitingShip && <Badge variant="warning">Approve merge</Badge>}
                    {i.waitsOn.length > 0 && i.status === 'todo' && <Badge variant="outline">Waits on {i.waitsOn.join(', ')}</Badge>}
                  </Stack>
                </TableCell>
                <TableCell>{i.station ? <Badge variant="info" dot>{i.station}</Badge> : '–'}</TableCell>
                <TableCell>{i.reviewRounds}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

export function RunDetailView({ runId }: { runId: string | null }) {
  const [run, setRun] = useState<RunDetail | null>(null);
  const [board, setBoard] = useState<IssueView[]>([]);
  const [log, setLog] = useState('');
  const [statusLog, setStatusLog] = useState('');
  const [report, setReport] = useState<FactoryReport | null>(null);
  const [openIssue, setOpenIssue] = useState<string | null>(null);
  const [planOpen, setPlanOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setRun(null); setBoard([]); setLog(''); setStatusLog(''); setReport(null); setOpenIssue(null);
    if (!runId) return;
    let stop = false;
    const tick = async () => {
      try {
        const [r, b, l, s] = await Promise.all([getRun(runId), getBoard(runId), getLog(runId), getStatusLog(runId)]);
        if (stop) return;
        setRun(r); setBoard(b); setLog(l); setStatusLog(s);
        if (r.finished) { const rep = await getReport(runId); if (!stop) setReport(rep); }
      } catch { /* transient: retry on next tick */ }
    };
    tick();
    const t = setInterval(tick, 2500);
    return () => { stop = true; clearInterval(t); };
  }, [runId]);

  if (!runId) return <Card><CardContent><Text tone="muted">Start the factory, or select a run to watch it work.</Text></CardContent></Card>;
  if (!run) return <Card><CardContent><Text tone="muted">Loading…</Text></CardContent></Card>;

  const live = !run.finished;
  const station = statusField(run.status, 'station');
  const reached = run.finished ? STATIONS.length : Math.max(0, ...STATIONS.map((s, i) => (station.includes(s) ? i : -1)));
  const work = board.filter((i) => !i.isParent);
  const done = work.filter((i) => i.status === 'done').length;
  const tests = statusField(run.status, 'tests');
  const t = run.totals;
  const tokens = t ? t.tokensIn + t.tokensOut : 0;

  const act = async (fn: () => Promise<unknown>) => {
    setBusy(true); setError(null);
    try { await fn(); setPlanOpen(false); } catch (e) { setError((e as Error).message); }
    setBusy(false);
  };

  return (
    <Stack>
      <Card>
        <CardHeader>
          <CardTitle>Run {run.runId}</CardTitle>
          <CardDescription>{run.featureRequest}</CardDescription>
        </CardHeader>
        <CardContent>
          <Stack>
            <Stack direction="row" gap={2} wrap>
              <Badge variant={phaseVariant(run.phase)} dot={live}>{PHASE_LABEL[run.phase]}</Badge>
              <Badge variant="outline">{run.requireApproval ? 'Human gates' : 'Autonomous'}</Badge>
              {run.integrationBranch && <Badge variant="outline">{run.integrationBranch}</Badge>}
            </Stack>
            <Text tone="muted">{run.repoPath}</Text>
            <Stepper compact>
              {STATIONS.map((s, i) => (
                <Step key={s} label={s}
                  status={run.finished || i < reached ? 'complete' : i === reached ? 'current' : 'upcoming'}
                  tone={run.phase === 'FAILED' && i === reached - 1 ? 'destructive' : undefined} />
              ))}
            </Stepper>
          </Stack>
        </CardContent>
      </Card>

      {run.phase === 'AWAITING_APPROVAL' && (
        <Banner tone="warning" action={<Button size="small" onClick={() => { setError(null); setPlanOpen(true); }}>Review plan</Button>}>
          The planner filed {work.length} issue(s). Approve the plan to start building.
        </Banner>
      )}
      {run.phase === 'AWAITING_HUMAN' && (
        <Banner tone="warning">The factory needs a human: open the issues marked Blocked or Approve merge.</Banner>
      )}
      {run.finished && (
        <Banner tone={run.phase === 'COMPLETED' ? 'success' : 'destructive'}>
          {run.phase === 'COMPLETED' ? `Shipped. ${run.delivery?.detail ?? ''}` : `${run.failureReason ?? 'Failed'}${run.delivery ? ` · ${run.delivery.detail}` : ''}`}
        </Banner>
      )}

      <StatCardRow wrap>
        <StatCard icon={<ListChecksIcon weight="duotone" />} value={`${done} of ${work.length}`} label="Tasks done"
          description={statusField(run.status, 'task').split(' · ').slice(1).join(' · ') || '—'} />
        <StatCard icon={<TestTubeIcon weight="duotone" />} value={tests.replace(' passing', '') || '—'} label="Tests passing" description={station || '—'} />
        <StatCard icon={<GitCommitIcon weight="duotone" />} value={String(t?.commits ?? 0)} label="Commits" description={`${t?.aiCalls ?? 0} agent calls`} />
        <StatCard icon={<CoinsIcon weight="duotone" />} value={`$${(t?.costUsd ?? 0).toFixed(2)}`} label="Cost"
          description={tokens ? `${Math.round((t!.tokensIn) / 1000)}k in / ${Math.round(t!.tokensOut / 1000)}k out tokens` : 'No tokens yet'} />
      </StatCardRow>

      <Tabs defaultValue="board">
        <TabsList variant="line">
          <TabsTrigger value="board" count={work.length || undefined}>Board</TabsTrigger>
          <TabsTrigger value="status">Status reports</TabsTrigger>
          <TabsTrigger value="log">Log</TabsTrigger>
          <TabsTrigger value="result" locked={report ? false : 'Ready when the run finishes'}>Result</TabsTrigger>
        </TabsList>
        <TabsContent value="board">
          <BoardTable issues={board} onOpen={setOpenIssue} />
        </TabsContent>
        <TabsContent value="status">
          <Stack>
            <Card>
              <CardHeader><CardTitle>Latest status</CardTitle><CardDescription>Written by the factory itself, every few minutes and at every station change.</CardDescription></CardHeader>
              <CardContent><CodeBlock>{run.status || '(no report yet)'}</CodeBlock></CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>All reports</CardTitle></CardHeader>
              <CardContent><CodeBlock maxHeight={420}>{statusLog || '(none yet)'}</CodeBlock></CardContent>
            </Card>
          </Stack>
        </TabsContent>
        <TabsContent value="log">
          <Card>
            <CardHeader>
              <CardTitle>Live log</CardTitle>
            </CardHeader>
            <CardContent><CodeBlock maxHeight={480}>{log || '(no log yet)'}</CodeBlock></CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="result">
          {report && (
            <Stack>
              {report.warnings.length > 0 && <Banner tone="warning">{report.warnings.join(' · ')}</Banner>}
              <ChecksTable title="Baseline (before any change)" results={report.baseline} />
              <ChecksTable title="Final checks (after the last merge)" results={report.finalChecks} />
              <Card>
                <CardHeader><CardTitle>Modified files</CardTitle></CardHeader>
                <CardContent>
                  {report.modifiedFiles.length === 0 ? <Text tone="muted">None</Text> : (
                    <Stack>{report.modifiedFiles.map((f) => <InlineCode key={f.file}>{`${f.status} ${f.file}`}</InlineCode>)}</Stack>
                  )}
                </CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle>Diff</CardTitle><CardDescription>{report.baseBranch} → {report.integrationBranch}</CardDescription></CardHeader>
                <CardContent><CodeBlock lineNumbers maxHeight={480}>{report.diff || '(no changes)'}</CodeBlock></CardContent>
              </Card>
            </Stack>
          )}
        </TabsContent>
      </Tabs>

      {live && run.phase !== 'AWAITING_APPROVAL' && (
        <div><Button variant="secondary" loading={busy} onClick={() => act(() => cancelRun(run.runId))}>Stop after the current step</Button></div>
      )}

      <Dialog open={planOpen} onOpenChange={setPlanOpen}>
        <DialogContent size="lg" closeDisabled={busy}>
          <DialogHeader>
            <DialogTitle>Approve the plan</DialogTitle>
            <DialogDescription>{work.length} issue(s) will be built, tested and reviewed. You approve each merge.</DialogDescription>
          </DialogHeader>
          <Stack>
            <Table>
              <TableHeader><TableRow><TableHead>ID</TableHead><TableHead>Title</TableHead><TableHead>Stage</TableHead></TableRow></TableHeader>
              <TableBody>
                {work.map((i) => <TableRow key={i.id}><TableCell>{i.id}</TableCell><TableCell>{i.title}</TableCell><TableCell>{i.stage ?? '–'}</TableCell></TableRow>)}
              </TableBody>
            </Table>
            {run.openQuestions.length > 0 && <Text>Open questions: {run.openQuestions.join(' · ')}</Text>}
            {run.risks.length > 0 && <Text>Risks: {run.risks.join(' · ')}</Text>}
          </Stack>
          {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
          <DialogFooter>
            <Button variant="secondary" loading={busy} onClick={() => act(() => cancelRun(run.runId))}>Reject and stop</Button>
            <DialogClose><Button variant="secondary">Later</Button></DialogClose>
            <Button loading={busy} onClick={() => act(() => approvePlan(run.runId))}>Approve and build</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <IssueSheet runId={run.runId} issueId={openIssue} live={live} onClose={() => setOpenIssue(null)} />
    </Stack>
  );
}
