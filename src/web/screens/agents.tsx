// Agents list. The studio lives in ./agent-studio.
import { useState } from "react";
import { AmiHeadMark } from "../../brand";
import { Icon } from "../../brand/icons";
import { Button, EmptyState, ErrorNotice, PageHeader, Panel, StatusChip, Surface, Tag, Toast, useToast } from "../../components/ui";
import { deleteAgent, listAgents, listConnections, type Agent, type ProviderConnection } from "../api";
import { useApp } from "../app";
import { Confirm, Loading, useAsync } from "../ui";
import { AgentStudio } from "./agent-studio";

const ACTIONS = new Set(["form_input", "left_click", "navigate"]);

function actionSummary(agent: Agent) {
  const acts = agent.permission_policy.allowed_tools.filter((t) => ACTIONS.has(t));
  if (!acts.length) return "Answers and guidance";
  return agent.permission_policy.approval_mode === "consequential_only" ? "Acts · approves changes" : "Acts · approves every step";
}

export function AgentsScreen() {
  const { org, canEdit, go } = useApp();
  const { data, error, reload, setData } = useAsync(
    async () => {
      const [agents, connections] = await Promise.all([listAgents(org.id), listConnections(org.id)]);
      return { agents, connections };
    },
    [org.id],
  );
  // undefined = closed, null = new agent.
  const [editing, setEditing] = useState<Agent | null | undefined>(undefined);
  const [deleting, setDeleting] = useState<Agent | null>(null);
  const [actionError, setActionError] = useState("");
  const toast = useToast();

  const agents = data?.agents;
  const connections: ProviderConnection[] = data?.connections ?? [];
  const activeIds = new Set(connections.filter((c) => !c.revoked_at).map((c) => c.id));
  const hasModels = activeIds.size > 0;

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

  const open = (agent: Agent | null) => {
    setActionError("");
    setEditing(agent);
  };

  return (
    <>
      <PageHeader
        title="Your agents"
        hint="Describe what you need. Ami drafts the agent; you review it."
        action={
          canEdit && agents && agents.length > 0 ? (
            <Button icon={Icon.newAgent} onClick={() => open(null)}>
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
      {!data && !error && <Loading label="Loading agents…" />}
      {actionError && (
        <ErrorNotice title="That didn't work." className="mb-6">
          {actionError}
        </ErrorNotice>
      )}

      {agents?.length === 0 && (
        <Surface texture="footprints" intensity="subtle" className="rounded-panel p-8">
          <EmptyState
            title="Tell Ami what your visitors need."
            body={canEdit ? "Describe your business. Ami drafts the brief, tone and permissions." : "Workspace owners and admins create agents."}
            action={canEdit ? { label: "Design an agent with Ami", onClick: () => open(null) } : undefined}
            caption={
              canEdit && !hasModels ? (
                <Button variant="ghost" size="sm" onClick={() => go("/dashboard/providers")}>
                  Connect a model provider first →
                </Button>
              ) : undefined
            }
          />
        </Surface>
      )}

      {agents && agents.length > 0 && (
        <Surface texture="none" className="rounded-panel">
          <ul className="flex flex-col gap-3">
            {agents.map((agent) => {
              const planning = agent.model_routes.planning;
              const connected = !!planning && activeIds.has(planning.connection_id);
              return (
                <li key={agent.id}>
                  <Panel as="article" className="flex items-start gap-4">
                    <AmiHeadMark size={40} label="" className="shrink-0" />
                    <div className="flex min-w-0 flex-1 flex-col gap-2">
                      <h2 className="font-display text-title text-text">{agent.name}</h2>
                      <p className="line-clamp-2 text-label text-text-2">
                        {agent.description || agent.instructions || "Add instructions to give this agent a clear role."}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {connected ? <StatusChip status="ready">Model connected</StatusChip> : <Tag>Planning model needed</Tag>}
                        <Tag>{agent.communication_style}</Tag>
                        <Tag>{actionSummary(agent)}</Tag>
                      </div>
                    </div>
                    {canEdit && (
                      <div className="flex shrink-0 items-center gap-2">
                        <Button size="sm" variant="secondary" onClick={() => open(agent)}>
                          Open in studio
                        </Button>
                        <Button size="sm" variant="ghost" aria-label={`Delete ${agent.name}`} onClick={() => setDeleting(agent)}>
                          Delete
                        </Button>
                      </div>
                    )}
                  </Panel>
                </li>
              );
            })}
          </ul>
        </Surface>
      )}

      {editing !== undefined && data && (
        <AgentStudio
          key={editing?.id ?? "new"}
          orgId={org.id}
          initial={editing}
          connections={connections}
          onClose={() => setEditing(undefined)}
          onNavigate={(path) => {
            setEditing(undefined);
            go(path);
          }}
          onSaved={(agent, created) => {
            setData((d) => (d ? { ...d, agents: created ? [...d.agents, agent] : d.agents.map((a) => (a.id === agent.id ? agent : a)) } : d));
            setEditing(undefined);
            toast.show(created ? "Agent created" : "Agent saved");
          }}
        />
      )}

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
