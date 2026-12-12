import { useEffect, useState } from 'react';
import {
  Alert, AlertDescription, Badge, Button, CodeBlock, Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
  Field, FieldLabel, InlineCode, Sheet, SheetBody, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, Stack, Text, Textarea,
  Timeline, TimelineItem,
} from '@coditas-ai/sunset-ui';
import { answerIssue, getIssue, shipIssue, STATUS_LABEL, statusVariant, type IssueDetail } from './api';

const toneFor = (author: string, text: string) => {
  if (/VERDICT:\s*APPROVE/i.test(text) || /→ `done`/.test(text)) return 'success' as const;
  if (/CHANGES_REQUESTED|→ `blocked`|failed|rolled back/i.test(text)) return 'destructive' as const;
  if (author === 'human') return 'gold' as const;
  if (author === 'reviewer') return 'violet' as const;
  if (author === 'tester') return 'info' as const;
  return undefined;
};

const headline = (text: string) => (text.split('\n').find((l) => l.trim()) ?? '').replace(/^#+\s*/, '').replace(/`/g, '').slice(0, 120);

export function IssueSheet({ runId, issueId, live, onClose }: { runId: string; issueId: string | null; live: boolean; onClose: () => void }) {
  const [issue, setIssue] = useState<IssueDetail | null>(null);
  const [dialog, setDialog] = useState<'ship' | 'answer' | null>(null);
  const [answer, setAnswer] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setIssue(null);
    if (!issueId) return;
    let stop = false;
    const tick = () => getIssue(runId, issueId).then((i) => { if (!stop) setIssue(i); }).catch(() => undefined);
    tick();
    const t = setInterval(tick, 2500);
    return () => { stop = true; clearInterval(t); };
  }, [runId, issueId]);

  const act = async (fn: () => Promise<unknown>) => {
    setBusy(true); setError(null);
    try { await fn(); setDialog(null); setAnswer(''); }
    catch (e) { setError((e as Error).message); }
    setBusy(false);
  };

  const canShip = live && !!issue?.awaitingShip;
  const canAnswer = live && issue?.status === 'blocked';

  return (
    <Sheet open={!!issueId} onOpenChange={(o) => { if (!o) onClose(); }}>
      <SheetContent size="2xl">
        <SheetHeader>
          <SheetTitle>{issue ? `${issue.id} · ${issue.title}` : issueId}</SheetTitle>
          <SheetDescription>
            {issue ? `${STATUS_LABEL[issue.status]}${issue.stage ? ` · stage ${issue.stage}` : ''}${issue.reviewRounds ? ` · ${issue.reviewRounds} review round(s)` : ''}` : 'Loading…'}
          </SheetDescription>
        </SheetHeader>
        <SheetBody>
          {issue && (
            <Stack>
              <Stack direction="row" gap={2} wrap>
                <Badge variant={statusVariant(issue.status)}>{STATUS_LABEL[issue.status]}</Badge>
                {issue.station && <Badge variant="info" dot>{issue.station}</Badge>}
                {issue.awaitingShip && <Badge variant="warning">Awaiting merge approval</Badge>}
                {issue.waitsOn.length > 0 && <Badge variant="outline">Waits on {issue.waitsOn.join(', ')}</Badge>}
              </Stack>
              {issue.branch && <Text tone="muted">Branch <InlineCode>{issue.branch}</InlineCode></Text>}
              <CodeBlock maxHeight={320}>{issue.description || '(no description)'}</CodeBlock>
              <Text>Activity</Text>
              <Timeline variant="log">
                {issue.activity.map((a, i) => (
                  <TimelineItem key={i} actor={a.author} title={headline(a.text)} time={a.at.slice(11)} tone={toneFor(a.author, a.text)}
                    current={i === issue.activity.length - 1} collapsible={a.text.includes('\n')}>
                    {a.text.includes('\n') ? <CodeBlock maxHeight={360}>{a.text}</CodeBlock> : null}
                  </TimelineItem>
                ))}
              </Timeline>
            </Stack>
          )}
        </SheetBody>
        {(canShip || canAnswer) && (
          <SheetFooter>
            {canAnswer && <Button variant="secondary" onClick={() => { setError(null); setDialog('answer'); }}>Answer</Button>}
            {canShip && <Button onClick={() => { setError(null); setDialog('ship'); }}>Approve merge</Button>}
          </SheetFooter>
        )}
      </SheetContent>

      <Dialog open={dialog === 'ship'} onOpenChange={(o) => { if (!o) setDialog(null); }}>
        <DialogContent closeDisabled={busy}>
          <DialogHeader>
            <DialogTitle>Merge {issue?.id}?</DialogTitle>
            <DialogDescription>
              The reviewer approved and the checks are green. The branch is merged into the run's integration branch, and the checks run again. A regression rolls the merge back.
            </DialogDescription>
          </DialogHeader>
          {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
          <DialogFooter>
            <DialogClose><Button variant="secondary">Cancel</Button></DialogClose>
            <Button loading={busy} onClick={() => act(() => shipIssue(runId, issue!.id))}>Merge</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={dialog === 'answer'} onOpenChange={(o) => { if (!o) setDialog(null); }}>
        <DialogContent size="md" closeDisabled={busy}>
          <DialogHeader>
            <DialogTitle>Answer {issue?.id}</DialogTitle>
            <DialogDescription>Your answer goes on the board, and the issue goes back to the builder.</DialogDescription>
          </DialogHeader>
          <Field>
            <FieldLabel htmlFor="answer" required>Answer</FieldLabel>
            <Textarea id="answer" value={answer} onChange={(e) => setAnswer(e.target.value)} />
          </Field>
          {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
          <DialogFooter>
            <DialogClose><Button variant="secondary">Cancel</Button></DialogClose>
            <Button loading={busy} disabled={!answer.trim()} onClick={() => act(() => answerIssue(runId, issue!.id, answer))}>Send</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Sheet>
  );
}
