import { Badge, Card, CardContent, CardHeader, CardTitle, Table, TableBody, TableCell, TableHead, TableHeader, TableRow, Text } from '@coditas-ai/sunset-ui';
import { PHASE_LABEL, phaseVariant, type RunSummary } from './api';

export function RunList({ runs, selected, onSelect }: { runs: RunSummary[]; selected: string | null; onSelect: (id: string) => void }) {
  return (
    <Card>
      <CardHeader><CardTitle>Runs</CardTitle></CardHeader>
      <CardContent>
        {runs.length === 0 ? (
          <Text tone="muted">No runs yet.</Text>
        ) : (
          <Table>
            <TableHeader>
              <TableRow><TableHead>Requirement</TableHead><TableHead>Phase</TableHead></TableRow>
            </TableHeader>
            <TableBody>
              {runs.map((r) => (
                <TableRow key={r.runId} clickable aria-selected={r.runId === selected} onClick={() => onSelect(r.runId)}>
                  <TableCell maxWidth={200} truncate>{r.featureRequest}</TableCell>
                  <TableCell><Badge variant={phaseVariant(r.phase)}>{PHASE_LABEL[r.phase]}</Badge></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
