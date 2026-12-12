import { useState, type FormEvent } from 'react';
import { Banner, Button, Card, CardContent, CardHeader, CardTitle, Field, FieldDescription, FieldGroup, FieldLabel, Input, Label, Stack, Switch, Textarea } from '@coditas-ai/sunset-ui';
import { startRun } from './api';

export function NewRunForm({ onStarted }: { onStarted: (runId: string) => void }) {
  const [repoPath, setRepoPath] = useState('');
  const [featureRequest, setFeatureRequest] = useState('');
  const [requireApproval, setRequireApproval] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setError(null);
    try { onStarted((await startRun(repoPath.trim(), featureRequest.trim(), requireApproval)).runId); }
    catch (err) { setError((err as Error).message); }
    setBusy(false);
  };

  return (
    <Card as="form" onSubmit={submit}>
      <CardHeader><CardTitle>New ticket</CardTitle></CardHeader>
      <CardContent>
        <Stack>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="repo" required>Local git repository path</FieldLabel>
              <Input id="repo" required value={repoPath} onChange={(e) => setRepoPath(e.target.value)} placeholder="C:\path\to\repo" />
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
              <FieldDescription>Off: fully autonomous. A gate merges when the reviewer approves and every check is green. On: you approve the plan and every merge.</FieldDescription>
            </Field>
          </FieldGroup>
          {error && <Banner tone="destructive">{error}</Banner>}
          <div><Button type="submit" loading={busy}>Start the factory</Button></div>
        </Stack>
      </CardContent>
    </Card>
  );
}
