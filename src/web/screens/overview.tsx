// Workspace overview.
// Readiness follows the deployed agent's own resources; it is configuration, not a live health check.
import { ICON_PROPS, Icon } from "../../brand/icons";
import { IlloTile, Illustration } from "../../brand/illustrations";
import {
  Button,
  EmptyState,
  ErrorNotice,
  PageHeader,
  PageSkeleton,
  Panel,
  Skeleton,
  StatCard,
  StatusChip,
  Tag,
  cn,
} from "../../components/ui";
import {
  DEFAULT_MODEL_LABEL,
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
import { fmtDate, useAsync } from "../ui";

const EXECUTION_STATUS: Record<ExecutionStatus, string> = {
  queued: "Queued",
  planning: "Working",
  waiting_approval: "Needs approval",
  awaiting_surface: "Waiting for the page",
  verifying: "Checking the result",
  waiting_user: "Visitor's turn",
  guiding: "Guiding the visitor",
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
          illo: "providers" as const,
          title: "Connect a model",
          description: `Connect OpenAI to use ${DEFAULT_MODEL_LABEL} (recommended), or Anthropic.`,
          href: "/dashboard/providers",
          create: data.connections === 0,
          done: data.connections > 0,
          detail: `${plural(data.connections, "active connection")}`,
        },
        {
          id: "agent",
          illo: "agents" as const,
          title: "Give your agent a purpose",
          description: "Set its instructions, planning model and boundaries.",
          href: "/dashboard/agents",
          create: data.agents === 0,
          done: data.configuredAgents > 0,
          detail: `${plural(data.configuredAgents, "agent")} with a planning model`,
        },
        {
          id: "knowledge",
          illo: "knowledge" as const,
          title: data.indexedSources && !data.knowledgeAgents ? "Attach business knowledge (optional)" : "Add business knowledge (optional)",
          optional: true as boolean,
          description:
            data.indexedSources && !data.knowledgeAgents
              ? "Attach a knowledge base to your agent in its Knowledge step."
              : "Optional. Without knowledge, Ami answers from its instructions and the website it's installed on.",
          href: "/dashboard/knowledge",
          create: data.sources === 0,
          done: data.knowledgeAgents > 0,
          detail: `${data.indexedSources} of ${plural(data.sources, "source")} indexed · ${plural(data.knowledgeAgents, "agent")} with knowledge`,
        },
        {
          id: "deployment",
          illo: "deployments" as const,
          title: "Prepare your website assistant",
          optional: false as boolean,
          description: "Put your agent on your website. Published knowledge, if any, is what visitors can be answered from.",
          href: "/dashboard/deployments",
          create: data.configuredAgents > 0 && data.deployments === 0,
          done: data.deployments > 0,
          detail: `${plural(data.deployments, "deployment")} · ${data.readyDeployments} with published knowledge`,
        },
      ]
    : [];
  // Knowledge is optional: it never blocks "configured" and isn't counted.
  const required = steps.filter((s) => !s.optional);
  const next = required.find((s) => !s.done) ?? steps.find((s) => !s.done && s.optional);
  const completed = required.filter((s) => s.done).length;
  const allSet = required.every((s) => s.done);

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
      {!data && !error && <OverviewSkeleton />}

      {data && (
        <div className="ami-stagger flex flex-col gap-5">
          <section aria-labelledby="setup-heading" className="overflow-hidden rounded-panel border border-border bg-surface shadow-card">
            <header className="flex items-center gap-6 border-b border-border bg-surface-2 py-3 pr-3 pl-5">
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <p className="eyebrow">{!allSet ? "Get started" : "All set"}</p>
                <h2 id="setup-heading" className="text-h2 text-text">
                  {!allSet ? "Bring your assistant to life" : "Your assistant is configured"}
                </h2>
                <p className="text-label text-text-2">
                  {!allSet ? "One step at a time. You can change your setup anytime." : "Try it on your website before sharing."}
                </p>
                <div className="mt-2 flex items-center gap-3">
                  <div
                    className="h-1.5 w-48 overflow-hidden rounded-full bg-border"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={required.length}
                    aria-valuenow={completed}
                    aria-label="Setup progress"
                  >
                    <div
                      className="h-full rounded-full bg-accent transition-[width] duration-700 ease-gc-out"
                      style={{ width: `${(completed / Math.max(required.length, 1)) * 100}%` }}
                    />
                  </div>
                  <span className="text-caption nums text-text-3">
                    {completed} of {required.length} done
                  </span>
                </div>
              </div>
              <Illustration name={!allSet ? "launch" : "success"} size={168} className="-my-2" />
            </header>

            <ol className="flex flex-col">
              {steps.map((s) => {
                const isNext = s === next;
                return (
                  <li
                    key={s.id}
                    aria-current={isNext ? "step" : undefined}
                    className={cn(
                      "flex items-center gap-4 border-t border-border px-5 py-3.5 transition-colors first:border-t-0",
                      isNext && "bg-accent-wash/40",
                    )}
                  >
                    <span className="relative">
                      <IlloTile name={s.illo} size={44} className={cn(s.done && "opacity-70")} />
                      {s.done && (
                        <span className="absolute -right-1 -bottom-1 grid size-4.5 place-items-center rounded-full border-2 border-surface bg-accent text-paper">
                          <Icon.check {...ICON_PROPS} size={10} strokeWidth={3} />
                        </span>
                      )}
                    </span>
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <h3 className="flex items-center gap-2 text-row text-text">
                        <span className={cn(s.done && "text-text-2")}>{s.title}</span>
                        {isNext && (
                          <span className="rounded-pill bg-accent px-1.5 py-px text-caption font-medium text-paper">Next</span>
                        )}
                        <span className="sr-only">{s.done ? "(done)" : isNext ? "(next)" : ""}</span>
                      </h3>
                      <p className="truncate text-label text-text-2">{s.description}</p>
                      <p className="text-caption nums text-text-3">{s.detail}</p>
                    </div>
                    <Button
                      size="sm"
                      variant={isNext ? "primary" : s.done ? "ghost" : "secondary"}
                      icon={isNext ? Icon.next : undefined}
                      aria-label={`${s.done ? "Review" : "Set up"}: ${s.title}`}
                      onClick={() => go(!s.done && s.create ? `${s.href}?new` : s.href)}
                    >
                      {s.done ? "Review" : "Set up"}
                    </Button>
                  </li>
                );
              })}
            </ol>
          </section>

          <div className="grid grid-cols-3 gap-3">
            <StatCard label="Agents" value={data.agents} hint={`${data.configuredAgents} with a planning model`} />
            <StatCard label="Knowledge sources" value={data.sources} hint={`${data.indexedSources} indexed · ${data.publishedSources} published`} />
            <StatCard label="Website deployments" value={data.deployments} hint={`${data.readyDeployments} ready for visitors`} />
          </div>

          <Panel
            aria-labelledby="recent-heading"
            title={<span id="recent-heading">Recent work</span>}
            actions={
              <Button variant="ghost" size="sm" icon={Icon.next} onClick={() => go("/dashboard/executions")}>
                All executions
              </Button>
            }
          >
            {data.executions.length ? (
              <ul className="-mx-4 -mb-4 flex flex-col">
                {data.executions.map((e) => (
                  <li key={e.id}>
                    <button
                      type="button"
                      onClick={() => go("/dashboard/executions")}
                      className="flex w-full items-center justify-between gap-4 border-t border-border px-4 py-2.5 text-left transition-colors hover:bg-surface-2"
                    >
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate text-label font-medium text-text">{e.summary || e.message || "Website task"}</span>
                        <span className="text-caption nums text-text-3">{fmtDate(e.created_at)}</span>
                      </span>
                      <ExecutionChip status={e.status} />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                size="compact"
                framed={false}
                illustration="executions"
                title="No work to show yet"
                body="Visitor questions and approved actions appear here once installed."
              />
            )}
          </Panel>

          <footer className="flex flex-wrap items-center justify-end gap-2">
            <Button variant="ghost" size="sm" icon={Icon.chart} onClick={() => go("/dashboard/usage")}>
              View usage and budget
            </Button>
          </footer>
        </div>
      )}
    </>
  );
}

function OverviewSkeleton() {
  return (
    <PageSkeleton label="Checking your workspace…">
      <div className="flex flex-col gap-5">
        <div className="overflow-hidden rounded-panel border border-border bg-surface shadow-card">
          <div className="flex items-center gap-6 border-b border-border bg-surface-2 px-5 py-5">
            <div className="flex flex-1 flex-col gap-2.5">
              <Skeleton width={72} height={9} />
              <Skeleton width="45%" height={16} />
              <Skeleton width="60%" height={10} />
              <Skeleton width={192} height={6} round />
            </div>
            <Skeleton width={150} height={100} className="rounded-tile" />
          </div>
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="flex items-center gap-4 border-t border-border px-5 py-4 first:border-t-0">
              <Skeleton width={44} height={44} className="rounded-tile" />
              <div className="flex flex-1 flex-col gap-2">
                <Skeleton width={["34%", "42%", "38%", "46%"][i]} height={11} />
                <Skeleton width={["52%", "58%", "48%", "55%"][i]} height={9} />
              </div>
              <Skeleton width={72} height={32} className="rounded-button" />
            </div>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-3">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="flex flex-col gap-2.5 rounded-panel border border-border bg-surface p-4 shadow-card">
              <Skeleton width="40%" height={9} />
              <Skeleton width="25%" height={22} />
              <Skeleton width="60%" height={9} />
            </div>
          ))}
        </div>
      </div>
    </PageSkeleton>
  );
}
