import { FactoryIcon } from '@phosphor-icons/react';
import {
  Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle,
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@coditas-ai/sunset-ui';
import { PHASE_LABEL, phaseVariant, type RunSummary } from './api';

const started = (iso: string) => new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

export function RunList({ runs, onSelect, onNew }: { runs: RunSummary[]; onSelect: (id: string) => void; onNew: () => void }) {
  if (runs.length === 0) {
    return (
      <Card>
        <CardContent>
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon"><FactoryIcon weight="duotone" /></EmptyMedia>
              <EmptyTitle>No runs yet</EmptyTitle>
              <EmptyDescription>File a ticket and the factory takes it from plan to merge.</EmptyDescription>
            </EmptyHeader>
            <EmptyContent><Button onClick={onNew}>New ticket</Button></EmptyContent>
          </Empty>
        </CardContent>
      </Card>
    );
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle>Runs</CardTitle>
        <CardDescription>Every ticket the factory has worked on, newest first. Open one to watch it work.</CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Requirement</TableHead>
              <TableHead>Repository</TableHead>
              <TableHead>Mode</TableHead>
              <TableHead>Phase</TableHead>
              <TableHead>Started</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {runs.map((r) => (
              <TableRow key={r.runId} clickable onClick={() => onSelect(r.runId)}>
                <TableCell maxWidth={360} truncate>{r.featureRequest}</TableCell>
                <TableCell maxWidth={240} truncate>{r.repoUrl ?? r.repoPath}</TableCell>
                <TableCell>{r.requireApproval ? 'Human gates' : 'Autonomous'}</TableCell>
                <TableCell><Badge variant={phaseVariant(r.phase)} dot={!r.finished}>{PHASE_LABEL[r.phase]}</Badge></TableCell>
                <TableCell>{started(r.startedAt)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
