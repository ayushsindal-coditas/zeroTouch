import { useCallback, useEffect, useState } from 'react';
import { Badge, Grid, GridItem, Page, PageHeader, Section, Stack } from '@coditas-ai/sunset-ui';
import { getHealth, listRuns, type Health, type RunSummary } from './api';
import { NewRunForm } from './NewRunForm';
import { RunList } from './RunList';
import { RunDetailView } from './RunDetailView';

export function App() {
  const [health, setHealth] = useState<Health | null>(null);
  const [runs, setRuns] = useState<RunSummary[]>([]);
  const [selected, setSelected] = useState<string | null>(null);

  const refresh = useCallback(() => { listRuns().then(setRuns).catch(() => setRuns([])); }, []);

  useEffect(() => {
    getHealth().then(setHealth).catch((e: Error) => setHealth({ ready: false, detail: e.message, provider: 'opencode', team: '', model: null, roleModels: {} }));
    refresh();
    const t = setInterval(refresh, 2500);
    return () => clearInterval(t);
  }, [refresh]);

  return (
    <Page padded width="wide">
      <Section>
        <PageHeader
          title="Product Factory"
          description="Ticket in, tested software out. A planner, a tester, builders and a reviewer work through the issue board. Nobody marks their own homework."
          badge={<Badge dot variant={health === null ? 'secondary' : health.ready ? 'success' : 'destructive'}>{health === null ? 'Checking opencode…' : `${health.team ? `team ${health.team} · ` : ''}${health.detail}`}</Badge>}
        />
      </Section>
      <Section>
        <Grid>
          <GridItem span={12} spanLg={4}>
            <Stack>
              <NewRunForm onStarted={(id) => { setSelected(id); refresh(); }} />
              <RunList runs={runs} selected={selected} onSelect={setSelected} />
            </Stack>
          </GridItem>
          <GridItem span={12} spanLg={8}>
            <RunDetailView runId={selected} />
          </GridItem>
        </Grid>
      </Section>
    </Page>
  );
}
