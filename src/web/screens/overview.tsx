// Workspace overview.
// Readiness follows the deployed agent's own resources; it is configuration, not a live health check.
import { AmiSprite, MOMENT_POSE } from "../../brand";
import { ICON_PROPS, Icon } from "../../brand/icons";
import { AmiDot, Button, ErrorNotice, PageHeader, Panel, StatusChip, Surface, Tag, TargetHalo, cn } from "../../components/ui";
import {
  TERMINAL,
  agentBases,
  listAgents,
  listBases,
  listConnections,
  listDeployments,
  listExecutions,
  listSources,
  type Agent,
  type Deployment,
  type Execution,
  type ExecutionStatus,
  type KnowledgeSource,
  type ProviderConnection,
} from "../api";
import { useApp } from "../app";
import { Loading, fmtDate, useAsync } from "../ui";

const EXECUTION_STATUS: Record<ExecutionStatus, string> = {
  queued: "Queued",
  planning: "Working",
  waiting_approval: "Needs approval",
  awaiting_surface: "Waiting for the page",
  verifying: "Checking the result",
  waiting_user: "Visitor's turn",
  succeeded: "Completed",
  failed: "Failed",
  cancelled: "Cancelled",
  needs_assistance: "Needs your help",
  declined: "Declined",
  handed_back: "Handed back",
};

function ExecutionChip({ status }: { status: ExecutionStatus }) {
  const label = EXECUTION_STATUS[status] ?? String(status).replace(/_/g, " ");
  if (status === "succeeded") return <StatusChip status="ready">{label}</StatusChip>;
  if (status === "failed") return <StatusChip status="failed">{label}</StatusChip>;
  if (TERMINAL.includes(status) || status === "waiting_approval" || status === "waiting_user") return <Tag>{label}</Tag>;
  return <StatusChip status="processing">{label}</StatusChip>;
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

function readiness(input: {
  connections: ProviderConnection[];
  agents: Agent[];
  sources: KnowledgeSource[];
  deployments: Deployment[];
  assignments: Map<string, string[]>;
}) {
  const { connections, agents, sources, deployments, assignments } = input;
  const live = new Set(connections.filter((c) => !c.revoked_at).map((c) => c.id));
  const configured = agents.filter((a) => a.model_routes.planning && live.has(a.model_routes.planning.connection_id));
  // Indexed = the active version finished ingesting (versions come with the source rows).
  const indexed = sources.filter((s) => {
    if (!s.active_version_id) return false;
    const v = s.versions?.find((x) => x.id === s.active_version_id);
    return !v || v.status === "succeeded";
  });
  const published = sources.filter((s) => s.published_version_id);
  const indexedBases = new Set(indexed.map((s) => s.base_id));
  const publishedBases = new Set(published.map((s) => s.base_id));
  const hasBase = (agentId: string, bases: Set<string>) => assignments.get(agentId)?.some((b) => bases.has(b)) ?? false;
  const visitorReady = new Set(configured.filter((a) => hasBase(a.id, publishedBases)).map((a) => a.id));
  const activeDeployments = deployments.filter((d) => !d.revoked_at);
  return {
    connections: live.size,
    agents: agents.length,
    configuredAgents: configured.length,
    sources: sources.length,
    indexedSources: indexed.length,
    publishedSources: published.length,
    knowledgeAgents: agents.filter((a) => hasBase(a.id, indexedBases)).length,
    visitorReadyAgents: visitorReady.size,
    deployments: activeDeployments.length,
    readyDeployments: activeDeployments.filter((d) => visitorReady.has(d.agent_id)).length,
  };
}

async function loadOverview(org: string): Promise<ReturnType<typeof readiness> & { executions: Execution[] }> {
  const [connections, agents, bases, deployments, executions] = await Promise.all([
    listConnections(org),
    listAgents(org),
    listBases(org),
    listDeployments(org),
    listExecutions(org),
  ]);
  const [sourceLists, assigned] = await Promise.all([
    Promise.all(bases.map((b) => listSources(b.id))),
    Promise.all(agents.map(async (a) => [a.id, await agentBases(a.id)] as const)),
  ]);
  return {
    ...readiness({ connections, agents, sources: sourceLists.flat(), deployments, assignments: new Map(assigned) }),
    executions: executions.slice(0, 4),
  };
}

export function OverviewScreen() {
  const { org, go } = useApp();
  const { data, error, loading, reload } = useAsync(() => loadOverview(org.id), [org.id]);

  const steps = data
    ? [
        {
          id: "provider",
          title: "Connect a model",
          description: "Choose the provider that powers your assistant.",
          href: "/dashboard/providers",
          done: data.connections > 0,
          detail: `${plural(data.connections, "active connection")}`,
        },
        {
          id: "agent",
          title: "Give your agent a purpose",
          description: "Set its instructions, planning model and boundaries.",
          href: "/dashboard/agents",
          done: data.configuredAgents > 0,
          detail: `${plural(data.configuredAgents, "agent")} with a planning model`,
        },
        {
          id: "knowledge",
          title: data.indexedSources && !data.knowledgeAgents ? "Assign your business knowledge" : "Add your business knowledge",
          description:
            data.indexedSources && !data.knowledgeAgents
              ? "In Knowledge, assign an indexed base to your agent."
              : "Import your documents, then assign their base to an agent.",
          href: "/dashboard/knowledge",
          done: data.knowledgeAgents > 0,
          detail: `${data.indexedSources} of ${plural(data.sources, "source")} indexed · ${plural(data.knowledgeAgents, "agent")} with knowledge`,
        },
        {
          id: "deployment",
          title: "Prepare your website assistant",
          description: data.visitorReadyAgents
            ? "Deploy the agent that has published knowledge assigned."
            : data.publishedSources
              ? "In Knowledge, assign the published base to the agent you'll deploy."
              : "In Knowledge, publish a visitor-safe source, then deploy.",
          href: data.visitorReadyAgents ? "/dashboard/deployments" : "/dashboard/knowledge",
          done: data.readyDeployments > 0,
          detail: `${data.readyDeployments} of ${plural(data.deployments, "deployment")} ready with published knowledge`,
        },
      ]
    : [];
  const next = steps.find((s) => !s.done);
  const completed = steps.filter((s) => s.done).length;

  return (
    <>
      <PageHeader
        eyebrow="Your workspace"
        title={org.name}
        hint="Ami answers from your knowledge and guides your visitors."
        action={
          <Button variant="secondary" size="sm" icon={Icon.retry} disabled={loading} aria-label="Refresh workspace" onClick={() => void reload()}>
            {loading && data ? "Checking…" : "Refresh"}
          </Button>
        }
      />

      {error && !data && (
        <ErrorNotice title="Workspace summary is unavailable." onRetry={() => void reload()}>
          {error}
        </ErrorNotice>
      )}
      {!data && !error && <Loading label="Checking your workspace…" />}

      {data && (
        <div className="flex flex-col gap-6">
          <Surface texture="footprints" intensity="subtle" className="rounded-panel p-6">
            <Panel
              aria-labelledby="setup-heading"
              eyebrow="Get started"
              title={<span id="setup-heading">Bring your assistant to life</span>}
              actions={
                <span className="flex items-center gap-2 text-label text-text-2">
                  <span className="flex gap-1" aria-hidden="true">
                    {steps.map((s) => (
                      <span key={s.id} className={cn("size-2", s.done ? "bg-accent" : "bg-border-strong")} />
                    ))}
                  </span>
                  <span className="font-mono text-keys nums">{completed} of 4 configured</span>
                </span>
              }
            >
              <ol className="flex flex-col">
                {steps.map((s, i) => (
                  <li
                    key={s.id}
                    aria-current={s === next ? "step" : undefined}
                    className="flex items-start gap-4 border-t border-border py-4 first:border-t-0 first:pt-0"
                  >
                    <span className="flex w-8 shrink-0 justify-center pt-0.5" aria-hidden="true">
                      {s.done ? (
                        <Icon.ready {...ICON_PROPS} className="text-accent-text" />
                      ) : (
                        <span className="font-mono text-keys nums text-text-3">{`0${i + 1}`}</span>
                      )}
                    </span>
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <h3 className="flex items-center gap-2 text-row font-semibold text-text">
                        {s.title}
                        {s === next && <AmiDot />}
                        <span className="sr-only">{s.done ? "(done)" : s === next ? "(next)" : ""}</span>
                      </h3>
                      <p className="text-label text-text-2">{s.description}</p>
                      <p className="font-mono text-caption nums text-text-3">{s.detail}</p>
                    </div>
                    <Button size="sm" variant={s === next ? "secondary" : "ghost"} aria-label={`${s.done ? "Review" : "Set up"}: ${s.title}`} onClick={() => go(s.href)}>
                      {s.done ? "Review" : "Set up"}
                    </Button>
                  </li>
                ))}
              </ol>
              <div className="mt-2 flex items-end justify-between gap-6 border-t border-border pt-4">
                <p className="pb-3 text-label text-text-2">
                  {next ? "One step at a time. You can change your setup anytime." : "Configuration is in place. Try it on your website before sharing."}
                </p>
                <div className="flex shrink-0 items-end gap-3">
                  <AmiSprite
                    pose={next ? MOMENT_POSE.screenHelp : MOMENT_POSE.ready}
                    scale={3}
                    label={next ? "Ami pointing at Continue setup" : "Ami celebrating"}
                  />
                  <TargetHalo className="mb-1">
                    <Button icon={Icon.next} onClick={() => go(next?.href ?? "/dashboard/executions")}>
                      {next ? "Continue setup" : "View executions"}
                    </Button>
                  </TargetHalo>
                </div>
              </div>
            </Panel>
          </Surface>

          <Panel
            aria-labelledby="recent-heading"
            eyebrow="Activity"
            title={<span id="recent-heading">Recent work</span>}
            actions={
              <Button variant="ghost" size="sm" onClick={() => go("/dashboard/executions")}>
                All executions
              </Button>
            }
          >
            {data.executions.length ? (
              <ul className="flex flex-col">
                {data.executions.map((e) => (
                  <li key={e.id} className="flex items-center justify-between gap-4 border-t border-border py-3 first:border-t-0 first:pt-0">
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <p className="truncate text-label font-semibold text-text">{e.summary || e.message || "Website task"}</p>
                      <p className="font-mono text-caption nums text-text-3">{fmtDate(e.created_at)}</p>
                    </div>
                    <ExecutionChip status={e.status} />
                  </li>
                ))}
              </ul>
            ) : (
              <div className="flex items-start gap-3 rounded-button bg-surface-2 p-4">
                <Icon.sessionBar {...ICON_PROPS} className="shrink-0 text-text-2" />
                <div className="flex flex-col gap-0.5">
                  <p className="text-label font-semibold text-text">No work to show yet</p>
                  <p className="text-label text-text-2">Visitor questions and approved actions appear here once installed.</p>
                </div>
              </div>
            )}
          </Panel>

          <footer className="flex flex-wrap items-center gap-x-4 gap-y-2 text-label text-text-2">
            <span className="font-mono text-keys nums">{plural(data.agents, "agent")}</span>
            <span className="font-mono text-keys nums">{plural(data.sources, "knowledge source")}</span>
            <Button variant="ghost" size="sm" onClick={() => go("/dashboard/usage")}>
              View usage and budget
            </Button>
          </footer>
        </div>
      )}
    </>
  );
}
