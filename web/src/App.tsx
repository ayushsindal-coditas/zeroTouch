import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircleIcon, ClockCountdownIcon, FactoryIcon, HandPalmIcon, PlayCircleIcon, PlusIcon, RocketIcon, SquaresFourIcon, XCircleIcon,
  type Icon,
} from '@phosphor-icons/react';
import {
  Badge, Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator, Button,
  Page, PageHeader, Section, Sidebar, SidebarBrand, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel,
  SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuBadge, SidebarMenuButton, SidebarMenuItem, SidebarNav, SidebarProvider,
  StatCard, StatCardRow, toast, TopBar, useCanvasScrollReset,
} from '@coditas-ai/sunset-ui';
import { cancelRun, getHealth, listRuns, PHASE_LABEL, phaseVariant, type FactoryPhase, type Health, type RunSummary } from './api';
import { NewRunDialog } from './NewRunForm';
import { RunList } from './RunList';
import { RunDetailView } from './RunDetailView';

const RECENT = 8;
const needsHuman = (p: FactoryPhase) => p === 'AWAITING_APPROVAL' || p === 'AWAITING_HUMAN';

/** One picture icon per phase, for the sidebar's recent runs. */
function phaseIcon(p: FactoryPhase): Icon {
  if (p === 'COMPLETED') return CheckCircleIcon;
  if (p === 'FAILED') return XCircleIcon;
  if (needsHuman(p)) return HandPalmIcon;
  if (p === 'DELIVERING') return RocketIcon;
  if (p === 'ANALYZING' || p === 'PLANNING') return ClockCountdownIcon;
  return PlayCircleIcon;
}

export function App() {
  const [health, setHealth] = useState<Health | null>(null);
  const [runs, setRuns] = useState<RunSummary[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [newOpen, setNewOpen] = useState(false);
  /** Runs a stop was sent for: their button stays busy until the run finishes. */
  const [stopping, setStopping] = useState<ReadonlySet<string>>(new Set());

  const refresh = useCallback(() => {
    listRuns()
      .then((r) => setRuns([...r].sort((a, b) => b.startedAt.localeCompare(a.startedAt))))
      .catch(() => setRuns([]))
      .finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    getHealth().then(setHealth).catch((e: Error) => setHealth({ ready: false, detail: e.message, provider: 'opencode', team: '', model: null, roleModels: {} }));
    refresh();
    const t = setInterval(refresh, 2500);
    return () => clearInterval(t);
  }, [refresh]);

  useCanvasScrollReset(selected);

  const run = runs.find((r) => r.runId === selected) ?? null;
  const counts = useMemo(() => ({
    live: runs.filter((r) => !r.finished && !needsHuman(r.phase)).length,
    human: runs.filter((r) => needsHuman(r.phase)).length,
    done: runs.filter((r) => r.phase === 'COMPLETED').length,
    failed: runs.filter((r) => r.phase === 'FAILED').length,
  }), [runs]);

  const healthBadge = (
    <Badge dot variant={health === null ? 'secondary' : health.ready ? 'success' : 'destructive'}>
      {health === null ? 'Checking opencode…' : `${health.team ? `team ${health.team} · ` : ''}${health.detail}`}
    </Badge>
  );

  const stop = async (id: string) => {
    setStopping((s) => new Set(s).add(id));
    try {
      await cancelRun(id);
      toast('Stopping the run', { description: 'Running agents and commands are being stopped.' });
      refresh();
    } catch (e) {
      setStopping((s) => { const n = new Set(s); n.delete(id); return n; });
      toast.error("Couldn't stop the run", { description: (e as Error).message });
    }
  };

  return (
    <SidebarProvider persist="factory_sidebar" enableKeyboardShortcut>
      <Sidebar collapsible="icon">
        <SidebarContent>
          <SidebarHeader>
            <SidebarBrand name="Product Factory" description="zeroTouch" logo={<FactoryIcon weight="duotone" />} collapsedLogo={<FactoryIcon weight="duotone" />} themeToggle={false} />
          </SidebarHeader>
          <SidebarNav>
            <SidebarGroup>
              <SidebarGroupContent>
                <SidebarMenu>
                  <SidebarMenuItem>
                    <SidebarMenuButton variant="highlighted" tooltip="New ticket" onClick={() => setNewOpen(true)}><PlusIcon /><span>New ticket</span></SidebarMenuButton>
                  </SidebarMenuItem>
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
            <SidebarGroup>
              <SidebarGroupLabel>Factory</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  <SidebarMenuItem>
                    <SidebarMenuButton isActive={selected === null} tooltip="Overview" onClick={() => setSelected(null)}>
                      <SquaresFourIcon weight="duotone" /><span>Overview</span>
                    </SidebarMenuButton>
                    {runs.length > 0 && <SidebarMenuBadge>{runs.length}</SidebarMenuBadge>}
                  </SidebarMenuItem>
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
            {runs.length > 0 && (
              <SidebarGroup>
                <SidebarGroupLabel>Recent runs</SidebarGroupLabel>
                <SidebarGroupContent>
                  <SidebarMenu>
                    {runs.slice(0, RECENT).map((r) => {
                      const PhaseIcon = phaseIcon(r.phase);
                      return (
                        <SidebarMenuItem key={r.runId}>
                          <SidebarMenuButton isActive={r.runId === selected} tooltip={`${r.featureRequest} · ${PHASE_LABEL[r.phase]}`} onClick={() => setSelected(r.runId)}>
                            <PhaseIcon weight="duotone" /><span>{r.featureRequest}</span>
                          </SidebarMenuButton>
                        </SidebarMenuItem>
                      );
                    })}
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            )}
          </SidebarNav>
        </SidebarContent>
      </Sidebar>

      <SidebarInset>
        <TopBar
          breadcrumb={
            <Breadcrumb>
              <BreadcrumbList>
                {selected ? (
                  <>
                    <BreadcrumbItem><BreadcrumbLink href="#" onClick={(e) => { e.preventDefault(); setSelected(null); }}>Overview</BreadcrumbLink></BreadcrumbItem>
                    <BreadcrumbSeparator />
                    <BreadcrumbItem><BreadcrumbPage>Run {selected}</BreadcrumbPage></BreadcrumbItem>
                  </>
                ) : (
                  <BreadcrumbItem><BreadcrumbPage>Overview</BreadcrumbPage></BreadcrumbItem>
                )}
              </BreadcrumbList>
            </Breadcrumb>
          }
          status={healthBadge}
          actions={<Button size="small" onClick={() => setNewOpen(true)}><PlusIcon /> New ticket</Button>}
        />

        {selected ? (
          <>
            <PageHeader
              back={{ onClick: () => setSelected(null), label: 'Back to overview' }}
              title={`Run ${selected}`}
              description={run?.featureRequest}
              meta={run?.repoUrl ?? run?.repoPath}
              badge={run && (
                <>
                  <Badge variant={phaseVariant(run.phase)} dot={!run.finished}>{PHASE_LABEL[run.phase]}</Badge>
                  <Badge variant="outline">{run.requireApproval ? 'Human gates' : 'Autonomous'}</Badge>
                </>
              )}
              actions={run && !run.finished && run.phase !== 'AWAITING_APPROVAL'
                ? <Button variant="secondary" loading={stopping.has(run.runId)} onClick={() => stop(run.runId)}>{stopping.has(run.runId) ? 'Stopping…' : 'Stop the run'}</Button>
                : undefined}
            />
            <Page>
              <RunDetailView runId={selected} />
            </Page>
          </>
        ) : (
          <>
            <PageHeader
              title="Overview"
              description="Ticket in, tested software out. A planner, a tester, builders and a reviewer work through the issue board. Nobody marks their own homework."
            >
              <StatCardRow wrap>
                <StatCard icon={<PlayCircleIcon weight="duotone" />} value={String(counts.live)} label="In progress" description="Planning, building or delivering" loading={!loaded} />
                <StatCard icon={<HandPalmIcon weight="duotone" />} value={String(counts.human)} label="Needs a human" description="Plan approval or a blocked issue" loading={!loaded} />
                <StatCard icon={<CheckCircleIcon weight="duotone" />} value={String(counts.done)} label="Completed" description="Merged with every check green" loading={!loaded} />
                <StatCard icon={<XCircleIcon weight="duotone" />} value={String(counts.failed)} label="Failed" description="Stopped or could not deliver" loading={!loaded} />
              </StatCardRow>
            </PageHeader>
            <Page>
              <Section>
                <RunList runs={runs} onSelect={setSelected} onNew={() => setNewOpen(true)} />
              </Section>
            </Page>
          </>
        )}
      </SidebarInset>

      <NewRunDialog open={newOpen} onOpenChange={setNewOpen} onStarted={(id) => { setSelected(id); refresh(); }} />
    </SidebarProvider>
  );
}
