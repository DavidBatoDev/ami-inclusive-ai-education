// Website deployments: install Ami on a business's site, set who can use it, review the learned app map.
import { useState, type FormEvent } from "react";
import { Icon } from "../../brand/icons";
import { Button, Dialog, EmptyState, ErrorNotice, PageHeader, Panel, Select, Tabs, Tag, TextField, Toast, useToast } from "../../components/ui";
import { createDeployment, listAgents, listDeployments, revokeDeployment, type Agent, type Deployment } from "../api";
import { useApp } from "../app";
import { Confirm, Loading, fmtDate, useAsync } from "../ui";
import { AppMapPanel, IdentityPanel, InstallPanel } from "./deployment-panels";
import { Section, StateChip, errText } from "./knowledge-shared";

/** Exact http(s) origins only: no path, query, hash, credentials or wildcard. 1 to 10. */
export function parseOrigins(raw: string): { origins: string[]; error: string } {
  const lines = raw.split(/[\n,]/).map((v) => v.trim()).filter(Boolean);
  const out: string[] = [];
  for (const value of lines) {
    let url: URL;
    try {
      url = new URL(value);
    } catch {
      return { origins: [], error: `"${value}" isn't an origin. Use one like https://www.example.com.` };
    }
    // Host (and port) only; one trailing slash is tolerated.
    const rest = value.replace(/^https?:\/\//i, "").replace(/\/$/, "");
    if (!/^https?:\/\//i.test(value) || !["http:", "https:"].includes(url.protocol) || /[*/?#@\s]/.test(rest)) {
      return { origins: [], error: `"${value}" has a path, wildcard or credentials. Enter the exact origin only.` };
    }
    if (!out.includes(url.origin)) out.push(url.origin);
  }
  if (!out.length) return { origins: [], error: "Enter at least one website origin." };
  if (out.length > 10) return { origins: [], error: "Enter at most 10 origins." };
  return { origins: out, error: "" };
}

type PanelId = "users" | "map" | "install";

export function DeploymentsScreen() {
  const { org, canEdit, go } = useApp();
  const toast = useToast();
  const notify = toast.show;
  const data = useAsync(async () => {
    const [deployments, agents] = await Promise.all([listDeployments(org.id), listAgents(org.id)]);
    return { deployments, agents };
  }, [org.id]);
  const items = data.data?.deployments ?? [];
  const agents = data.data?.agents ?? [];
  const [creating, setCreating] = useState(false);
  const [revoking, setRevoking] = useState<Deployment | null>(null);
  const [tabs, setTabs] = useState<Record<string, PanelId>>({});

  const replace = (next: Deployment) =>
    data.setData((cur) => (cur ? { ...cur, deployments: cur.deployments.map((d) => (d.id === next.id ? next : d)) } : cur));

  const header = (
    <PageHeader
      title="Website deployments"
      hint="One script tag puts Ami inside your app."
      action={canEdit ? <Button icon={Icon.add} disabled={!data.data || !agents.length} onClick={() => setCreating(true)}>New deployment</Button> : undefined}
    />
  );

  let body;
  if (data.loading && !data.data) body = <Loading label="Opening your deployments…" />;
  else if (data.error && !data.data) {
    body = <ErrorNotice title="Deployments could not be loaded." onRetry={() => void data.reload()}>Check your connection, then try again.</ErrorNotice>;
  } else if (!items.length) {
    body = (
      <Section>
        <EmptyState
          title="Give your users a specialist in every screen."
          body="Choose an agent, list your website address, then paste one script tag."
          action={
            !agents.length
              ? { label: "Create an agent first", onClick: () => go("/dashboard/agents") }
              : canEdit ? { label: "New deployment", icon: Icon.add, onClick: () => setCreating(true) } : undefined
          }
          caption="Saving needs the visitor's approval. Anything irreversible, they press."
        />
      </Section>
    );
  } else {
    body = (
      <Section aria-label="Deployments">
        {items.map((d) => {
          const agent = agents.find((a) => a.id === d.agent_id);
          const tab = tabs[d.id] ?? "install";
          return (
            <Panel
              key={d.id}
              as="article"
              aria-label={d.name}
              title={d.name}
              actions={!d.revoked_at && canEdit ? <Button variant="ghost" size="sm" onClick={() => setRevoking(d)}>Revoke deployment</Button> : undefined}
            >
              <div className="flex flex-col gap-5">
                <div className="flex flex-wrap items-center gap-2">
                  <StateChip tone={d.revoked_at ? "neutral" : "ok"}>{d.revoked_at ? "Revoked" : "Active"}</StateChip>
                  <span className="text-label text-text-2">Agent: <span className="text-text">{agent?.name ?? "Unknown agent"}</span></span>
                  {d.allowed_origins.map((o) => <Tag key={o} className="font-mono">{o}</Tag>)}
                </div>
                {d.revoked_at ? (
                  <p className="text-label text-text-2">Revoked {fmtDate(d.revoked_at)}. Visitor sessions can no longer run tasks.</p>
                ) : (
                  <Tabs
                    label={`${d.name} settings`}
                    value={tab}
                    onChange={(v) => setTabs((t) => ({ ...t, [d.id]: v }))}
                    tabs={[
                      { value: "users", label: "Users and limits", panel: tab === "users" ? <IdentityPanel deployment={d} onChange={replace} notify={notify} /> : null },
                      { value: "map", label: "App map", panel: tab === "map" ? <AppMapPanel deployment={d} onChange={replace} notify={notify} /> : null },
                      { value: "install", label: "Install", panel: tab === "install" ? <InstallPanel deployment={d} notify={notify} /> : null },
                    ]}
                  />
                )}
              </div>
            </Panel>
          );
        })}
      </Section>
    );
  }

  return (
    <>
      {header}
      {body}
      <NewDeploymentDialog
        open={creating}
        agents={agents}
        onClose={() => setCreating(false)}
        onCreated={(d) => {
          data.setData((cur) => (cur ? { ...cur, deployments: [d, ...cur.deployments] } : cur));
          setTabs((t) => ({ ...t, [d.id]: "install" }));
          notify("Deployment created. Copy its snippet next.");
        }}
      />
      <Confirm
        open={!!revoking}
        title={`Revoke ${revoking?.name ?? "deployment"}?`}
        body="Ami and its visitor sessions stop taking tasks. To install again, create a new deployment."
        confirmLabel="Revoke deployment"
        onClose={() => setRevoking(null)}
        onConfirm={async () => {
          if (!revoking) return;
          try {
            await revokeDeployment(revoking.id);
            replace({ ...revoking, revoked_at: new Date().toISOString() });
            notify("Deployment revoked");
          } catch (e) {
            notify(errText(e));
          }
        }}
      />
      <Toast {...toast.props} />
    </>
  );
}

function NewDeploymentDialog({ open, agents, onClose, onCreated }: { open: boolean; agents: Agent[]; onClose: () => void; onCreated: (d: Deployment) => void }) {
  const { org } = useApp();
  const [name, setName] = useState("");
  const [agentChoice, setAgentChoice] = useState("");
  const agentId = agents.some((a) => a.id === agentChoice) ? agentChoice : (agents[0]?.id ?? "");
  const [origins, setOrigins] = useState("");
  const [originsError, setOriginsError] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const close = () => {
    if (busy) return;
    setName(""); setOrigins(""); setOriginsError(""); setError("");
    onClose();
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    const parsed = parseOrigins(origins);
    if (parsed.error) return setOriginsError(parsed.error);
    setBusy(true);
    setError("");
    try {
      const d = await createDeployment(org.id, name.trim(), agentId, parsed.origins);
      setName(""); setOrigins("");
      onCreated(d);
      onClose();
    } catch (err) {
      setError(errText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onClose={close} title="New deployment" body="Visitors only get knowledge you have published." className="max-w-lg">
      <form className="flex flex-col gap-4" onSubmit={(e) => void submit(e)}>
        <TextField label="Deployment name" required maxLength={100} placeholder="Customer support website" value={name} onChange={(e) => setName(e.target.value)} />
        <Select label="Agent" value={agentId} onChange={(e) => setAgentChoice(e.target.value)} options={agents.map((a) => ({ value: a.id, label: a.name }))} />
        <TextField
          multiline
          rows={3}
          label="Allowed website origins"
          required
          placeholder="https://www.example.com"
          value={origins}
          error={originsError || undefined}
          helper="One exact origin per line, up to 10. Add the port for local testing."
          onChange={(e) => { setOrigins(e.target.value); setOriginsError(""); }}
        />
        {error && <p role="alert" className="text-label text-danger">{error}</p>}
        <div className="mt-2 flex flex-wrap items-center justify-end gap-3">
          <Button variant="ghost" disabled={busy} onClick={close}>Cancel</Button>
          <Button type="submit" disabled={busy || !name.trim() || !agentId}>{busy ? "Creating…" : "Create deployment"}</Button>
        </div>
      </form>
    </Dialog>
  );
}
