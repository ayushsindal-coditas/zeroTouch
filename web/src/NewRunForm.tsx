import { useState, type FormEvent } from 'react';
import {
  Alert, AlertDescription, Button, Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
  Field, FieldDescription, FieldGroup, FieldLabel, Input, Label, Stack, Switch, Textarea,
} from '@coditas-ai/sunset-ui';
import { startRun } from './api';

/** The "New ticket" form: a one-step create form, so it opens in a Dialog. */
export function NewRunDialog({ open, onOpenChange, onStarted }: { open: boolean; onOpenChange: (open: boolean) => void; onStarted: (runId: string) => void }) {
  const [repoPath, setRepoPath] = useState('');
  const [featureRequest, setFeatureRequest] = useState('');
  const [requireApproval, setRequireApproval] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setError(null);
    try {
      const { runId } = await startRun(repoPath.trim(), featureRequest.trim(), requireApproval);
      setFeatureRequest('');
      onOpenChange(false);
      onStarted(runId);
    } catch (err) { setError((err as Error).message); }
    setBusy(false);
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) setError(null); onOpenChange(o); }} confirmDiscard>
      <DialogContent size="md" closeDisabled={busy}>
        <form onSubmit={submit}>
          <Stack>
            <DialogHeader>
              <DialogTitle>New ticket</DialogTitle>
              <DialogDescription>Describe the change. The factory plans, builds, tests and reviews it.</DialogDescription>
            </DialogHeader>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="repo" required>Repository</FieldLabel>
                <Input id="repo" required value={repoPath} onChange={(e) => setRepoPath(e.target.value)} placeholder="https://github.com/owner/repo or C:\path\to\repo" />
                <FieldDescription>A GitHub URL (the factory clones it) or the path of a local git repository.</FieldDescription>
              </Field>
              <Field>
                <FieldLabel htmlFor="feat" required>Requirement</FieldLabel>
                <Textarea id="feat" required value={featureRequest} onChange={(e) => setFeatureRequest(e.target.value)} placeholder="Describe what to build, in plain English…" />
              </Field>
              <Field>
                <Stack direction="row" align="center" gap={2}>
                  <Switch id="approval" checked={requireApproval} onCheckedChange={setRequireApproval} />
                  <Label htmlFor="approval">Require human approval</Label>
                </Stack>
                <FieldDescription>Off: a gate merges when the reviewer approves and every check is green. On: you approve the plan and every merge.</FieldDescription>
              </Field>
            </FieldGroup>
            {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
            <DialogFooter>
              <DialogClose><Button variant="secondary" type="button">Cancel</Button></DialogClose>
              <Button type="submit" loading={busy}>Start the factory</Button>
            </DialogFooter>
          </Stack>
        </form>
      </DialogContent>
    </Dialog>
  );
}
