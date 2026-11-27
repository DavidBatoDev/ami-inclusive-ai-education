// Agents list. The studio lives in ./agent-studio; templates in ./templates/agents.
import { useEffect, useState } from "react";
import { ICON_PROPS, Icon } from "../../brand/icons";
import { Button, Dialog, EmptyState, ErrorNotice, OptionCard, PageHeader, StatusChip, Tag, Toast, useToast } from "../../components/ui";
import { bindingsByAgent, deleteAgent, listAgents, listConnections, type Agent, type ProviderConnection } from "../api";
import { useApp } from "../app";
import { Confirm, Loading, useAsync } from "../ui";
import { AgentAvatar, AgentStudio } from "./agent-studio";
import { AGENT_TEMPLATES } from "./templates/agents";

const ACTIONS = new Set(["form_input", "left_click", "navigate"]);

function actionSummary(agent: Agent) {
  const acts = agent.permission_policy.allowed_tools.filter((t) => ACTIONS.has(t));
  if (!acts.length) return "Answers and guidance";
  return agent.permission_policy.approval_mode === "consequential_only" ? "Acts · approves changes" : "Acts · approves every step";
}

/** Read and strip `?new` (the overview checklist links here to start the create flow). */
function takeNewParam(): boolean {
  const params = new URLSearchParams(window.location.search);
  if (!params.has("new")) return false;
  params.delete("new");
  const rest = params.toString();
  window.history.replaceState(window.history.state, "", window.location.pathname + (rest ? `?${rest}` : ""));
  return true;
}

export function AgentsScreen() {
  const { org, canEdit, go } = useApp();
  const { data, error, reload, setData } = useAsync(
    async () => {
      const [agents, connections, bindings] = await Promise.all([listAgents(org.id), listConnections(org.id), bindingsByAgent(org.id).catch(() => ({}) as Record<string, string[]>)]);
      return { agents, connections, bindings };
    },
    [org.id],
  );
  // undefined = closed, null = new agent.
  const [editing, setEditing] = useState<Agent | null | undefined>(undefined);
  const [template, setTemplate] = useState<string | undefined>(undefined);
  const [deleting, setDeleting] = useState<Agent | null>(null);
  const [created, setCreated] = useState<Agent | null>(null);
  const [actionError, setActionError] = useState("");
  const [wantsNew] = useState(() => takeNewParam());
  const toast = useToast();

  const agents = data?.agents;
  const connections: ProviderConnection[] = data?.connections ?? [];
  const activeIds = new Set(connections.filter((c) => !c.revoked_at).map((c) => c.id));
  const hasModels = activeIds.size > 0;

  // ?new: open the creation start screen once the data the studio needs is here.
  useEffect(() => {
    if (wantsNew && canEdit && data) setEditing((cur) => (cur === undefined ? null : cur));
  }, [wantsNew, canEdit, data]);

  async function remove(agent: Agent) {
    setActionError("");
    try {
      await deleteAgent(agent.id);
      setData((d) => (d ? { ...d, agents: d.agents.filter((a) => a.id !== agent.id) } : d));
      toast.show("Agent deleted");
    } catch (e) {
      setActionError(e instanceof Error ? e.message : String(e));
    }
  }

  const open = (agent: Agent | null, templateId?: string) => {
    setActionError("");
    setTemplate(templateId);
    setEditing(agent);
  };

  return (
    <>
      <PageHeader
        illustration="agents"
        title="Your agents"
        hint="Describe what you need. Ami drafts the agent; you review it."
        action={
          canEdit && agents && agents.length > 0 ? (
            <Button icon={Icon.add} onClick={() => open(null)}>
              Create agent
            </Button>
          ) : undefined
        }
      />

      {error && !data && (
        <ErrorNotice title="Agents could not be loaded." onRetry={() => void reload()}>
          {error}
        </ErrorNotice>
      )}
      {!data && !error && <Loading variant="cards" label="Loading agents…" />}
      {actionError && (
        <ErrorNotice title="That didn't work." className="mb-4">
          {actionError}
        </ErrorNotice>
      )}

      {agents?.length === 0 && (
        <div className="flex flex-col gap-6">
          <EmptyState
            title="Tell Ami what your visitors need."
            body={canEdit ? "Describe your business. Ami drafts the brief, tone and permissions." : "Workspace owners and admins create agents."}
            action={canEdit ? { label: "Design an agent with Ami", icon: Icon.sparkle, onClick: () => open(null) } : undefined}
            secondary={canEdit && !hasModels ? { label: "Connect a model provider", icon: Icon.key, onClick: () => go("/dashboard/providers?new") } : undefined}
            caption={canEdit && !hasModels ? "Ami drafts with one of your model connections. Templates work without one." : undefined}
          />
          {canEdit && (
            <section aria-labelledby="agent-templates" className="flex flex-col gap-3">
              <div>
                <h2 id="agent-templates" className="text-title text-text">
                  Or start from a template
                </h2>
                <p className="text-caption text-text-3">Prefills the brief, tone and website actions. You review every field.</p>
              </div>
              <div className="ami-stagger grid grid-cols-3 gap-3">
                {AGENT_TEMPLATES.map((t) => (
                  <OptionCard key={t.id} illustration={t.illustration} title={t.title} description={t.blurb} onClick={() => open(null, t.id)} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {agents && agents.length > 0 && (
        <ul className="ami-stagger grid grid-cols-2 gap-3">
          {agents.map((agent) => {
            const planning = agent.model_routes.planning;
            const connected = !!planning && activeIds.has(planning.connection_id);
            return (
              <li key={agent.id}>
                <article className="ami-lift relative flex h-full flex-col gap-3 rounded-panel border border-border bg-surface p-4 shadow-card">
                  <div className="flex items-start gap-3">
                    <AgentAvatar />
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <h2 className="truncate text-title text-text">
                        {canEdit ? (
                          <button
                            type="button"
                            onClick={() => open(agent)}
                            className="text-left after:absolute after:inset-0 after:rounded-panel after:content-[''] focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-focus"
                          >
                            {agent.name}
                          </button>
                        ) : (
                          agent.name
                        )}
                      </h2>
                      <p className="line-clamp-2 text-label text-text-2">
                        {agent.description || agent.instructions || "Add instructions to give this agent a clear role."}
                      </p>
                    </div>
                    {canEdit && (
                      <button
                        type="button"
                        aria-label={`Delete ${agent.name}`}
                        title="Delete agent"
                        onClick={() => setDeleting(agent)}
                        className="relative z-raised -mt-1 -mr-1 grid size-8 shrink-0 place-items-center rounded-button text-text-3 transition-colors hover:bg-danger-wash hover:text-danger"
                      >
                        <Icon.delete {...ICON_PROPS} size={16} />
                      </button>
                    )}
                  </div>
                  <div className="mt-auto flex flex-wrap items-center gap-1.5">
                    {connected ? <StatusChip status="ready">Model connected</StatusChip> : <Tag>Planning model needed</Tag>}
                    <Tag>{agent.communication_style}</Tag>
                    <Tag>{actionSummary(agent)}</Tag>
                    <Tag>{(() => { const n = data?.bindings[agent.id]?.length ?? 0; return `${n} knowledge ${n === 1 ? "base" : "bases"}`; })()}</Tag>
                  </div>
                  {canEdit && (
                    <div className="flex items-center justify-between border-t border-border pt-3">
                      <span className="min-w-0 truncate text-caption text-text-3">
                        {planning?.model ? <span className="font-mono">{planning.model}</span> : "No planning model"}
                      </span>
                      <span className="inline-flex shrink-0 items-center gap-1 text-label font-medium text-text-2">
                        Open in studio
                        <Icon.chevronRight {...ICON_PROPS} size={14} />
                      </span>
                    </div>
                  )}
                </article>
              </li>
            );
          })}
        </ul>
      )}

      {editing !== undefined && data && (
        <AgentStudio
          key={editing?.id ?? `new:${template ?? ""}`}
          orgId={org.id}
          initial={editing}
          template={template}
          connections={connections}
          onClose={() => setEditing(undefined)}
          onNavigate={(path) => {
            setEditing(undefined);
            go(path);
          }}
          onSaved={(agent, isNew) => {
            void bindingsByAgent(org.id).then((bindings) => setData((d) => (d ? { ...d, bindings } : d)), () => undefined);
            setData((d) => (d ? { ...d, agents: isNew ? [...d.agents, agent] : d.agents.map((a) => (a.id === agent.id ? agent : a)) } : d));
            setEditing(undefined);
            if (isNew) setCreated(agent);
            else toast.show("Agent saved");
          }}
        />
      )}

      {/* Success: the next step of the end-to-end flow is knowledge. */}
      <Dialog
        open={!!created}
        onClose={() => setCreated(null)}
        size="sm"
        illustration="success"
        title={created ? `${created.name} is ready` : ""}
        body="Next, give it something to know: publish what your business knows so answers come from your sources."
        actions={
          <>
            <Button variant="ghost" onClick={() => setCreated(null)}>
              Stay here
            </Button>
            <Button
              icon={Icon.knowledgeBase}
              onClick={() => {
                setCreated(null);
                go("/dashboard/knowledge?new");
              }}
            >
              Next: add knowledge
            </Button>
          </>
        }
      />

      <Confirm
        open={!!deleting}
        title={deleting ? `Delete ${deleting.name}?` : ""}
        body="This removes the agent's configuration."
        confirmLabel="Delete agent"
        onConfirm={() => (deleting ? remove(deleting) : undefined)}
        onClose={() => setDeleting(null)}
      />
      <Toast {...toast.props} />
    </>
  );
}
