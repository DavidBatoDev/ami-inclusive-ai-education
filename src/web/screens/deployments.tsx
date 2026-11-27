// Website deployments: install Ami on a business's site, set who can use it, review the learned app map.
// Each deployment is a compact card; install opens a dialog, settings open a side drawer.
import { useEffect, useState, type FormEvent } from "react";
import { ICON_PROPS, Icon } from "../../brand/icons";
import { IlloTile, Illustration } from "../../brand/illustrations";
import { AmiMascot } from "../../brand/mascot/AmiMascot";
import {
  Button,
  Dialog,
  DialogFooter,
  EmptyState,
  ErrorNotice,
  Notice,
  PageHeader,
  Tabs,
  Tag,
  TextField,
  Toast,
  cn,
  useToast,
} from "../../components/ui";
import { agentBases, createDeployment, listAgents, listBases, listDeployments, listSources, revokeDeployment, type Agent, type Deployment } from "../api";
import { useApp } from "../app";
import { Confirm, Loading, fmtDate, useAsync } from "../ui";
import { AppMapPanel, IdentityPanel, InstallPanel, hostOf } from "./deployment-panels";
import { originSuggestions } from "./templates/deployments";
import { StateChip, errText } from "./knowledge-shared";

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

type PanelId = "users" | "map";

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
  // /dashboard/deployments?new opens the guided flow (the overview checklist links here). Read once,
  // then strip it so a reload doesn't reopen the dialog.
  const [wantsNew] = useState(() => new URLSearchParams(window.location.search).has("new"));
  useEffect(() => {
    if (!wantsNew) return;
    const url = new URL(window.location.href);
    url.searchParams.delete("new");
    window.history.replaceState(null, "", url.pathname + url.search + url.hash);
  }, [wantsNew]);
  useEffect(() => {
    if (wantsNew && canEdit && data.data) setCreating(true);
  }, [wantsNew, canEdit, data.data]);
  // Which deployment's install dialog / settings drawer is open. The last id stays set while a dialog
  // animates closed, so its content does not vanish mid-fade.
  const [installing, setInstalling] = useState<{ id: string; open: boolean } | null>(null);
  const [managing, setManaging] = useState<{ id: string; open: boolean; tab: PanelId } | null>(null);

  const replace = (next: Deployment) =>
    data.setData((cur) => (cur ? { ...cur, deployments: cur.deployments.map((d) => (d.id === next.id ? next : d)) } : cur));

  const installTarget = installing ? items.find((d) => d.id === installing.id) : undefined;
  const manageTarget = managing ? items.find((d) => d.id === managing.id) : undefined;

  const header = (
    <PageHeader
      title="Website deployments"
      hint="One script tag puts Ami inside your app."
      illustration="deployments"
      action={
        canEdit && items.length > 0 ? (
          <Button icon={Icon.add} disabled={!data.data || !agents.length} aria-haspopup="dialog" onClick={() => setCreating(true)}>
            New deployment
          </Button>
        ) : undefined
      }
    />
  );

  let body;
  if (data.loading && !data.data) body = <Loading variant="list" label="Opening your deployments…" />;
  else if (data.error && !data.data) {
    body = (
      <ErrorNotice title="Deployments could not be loaded." onRetry={() => void data.reload()}>
        Check your connection, then try again.
      </ErrorNotice>
    );
  } else if (!items.length) {
    body = (
      <EmptyState
        title="Give your users a specialist in every screen"
        body="Choose an agent, list your website address, then paste one script tag."
        action={
          !agents.length
            ? { label: "Create an agent first", icon: Icon.agent, onClick: () => go("/dashboard/agents") }
            : canEdit
              ? { label: "New deployment", icon: Icon.add, onClick: () => setCreating(true) }
              : undefined
        }
        caption="Saving needs the visitor's approval. Anything irreversible, they press."
      />
    );
  } else {
    body = (
      <ul className="ami-stagger flex flex-col gap-3" aria-label="Deployments">
        {items.map((d) => {
          const agent = agents.find((a) => a.id === d.agent_id);
          const revoked = !!d.revoked_at;
          return (
            <li key={d.id}>
              <article
                aria-label={d.name}
                className={cn(
                  "flex flex-col gap-3 rounded-panel border border-border p-4 transition-[border-color,box-shadow] duration-200",
                  revoked ? "bg-surface-2" : "bg-surface shadow-card hover:border-border-strong",
                )}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      aria-hidden="true"
                      className={cn(
                        "grid size-10 shrink-0 place-items-center rounded-tile border border-border",
                        revoked ? "bg-surface text-text-3" : "bg-accent-wash text-accent-text",
                      )}
                    >
                      <Icon.globe {...ICON_PROPS} size={20} />
                    </span>
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <div className="flex min-w-0 items-center gap-2">
                        <h2 className="truncate text-title text-text">{d.name}</h2>
                        <StateChip tone={revoked ? "neutral" : "ok"}>{revoked ? "Revoked" : "Active"}</StateChip>
                      </div>
                      <p className="truncate text-caption text-text-2">
                        Agent <span className="text-text">{agent?.name ?? "Unknown agent"}</span>
                        <span className="text-text-3"> · created {fmtDate(d.created_at)}</span>
                      </p>
                    </div>
                  </div>
                  {!revoked && (
                    <div className="flex shrink-0 items-center gap-1.5">
                      <Button size="sm" variant="secondary" icon={Icon.code} aria-haspopup="dialog" onClick={() => setInstalling({ id: d.id, open: true })}>
                        Install
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        icon={Icon.settings}
                        aria-haspopup="dialog"
                        onClick={() => setManaging({ id: d.id, open: true, tab: "users" })}
                      >
                        Settings
                      </Button>
                      {canEdit && (
                        <Button size="sm" variant="ghost" onClick={() => setRevoking(d)}>
                          Revoke
                        </Button>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {d.allowed_origins.map((o) => (
                    <Tag key={o} className="font-mono">
                      {o}
                    </Tag>
                  ))}
                </div>

                {revoked ? (
                  <p className="text-label text-text-2">Revoked {fmtDate(d.revoked_at)}. Visitor sessions can no longer run tasks.</p>
                ) : (
                  <dl className="grid grid-cols-3 overflow-hidden rounded-tile border border-border bg-surface-2">
                    <Fact label="Visitors" value={d.require_signed_users ? "Signed-in users only" : "Anyone on your site"} />
                    <Fact label="Runs per user per day" value={d.daily_user_run_limit.toLocaleString()} numeric />
                    <Fact label="App map" value={d.learn_app_map ? "Learning from visits" : "Paused"} last />
                  </dl>
                )}
              </article>
            </li>
          );
        })}
      </ul>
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
        }}
      />

      <Dialog
        open={!!installing?.open && !!installTarget}
        onClose={() => setInstalling((cur) => (cur ? { ...cur, open: false } : cur))}
        size="lg"
        title={installTarget ? `Install ${installTarget.name}` : "Install"}
        body="Three steps and Ami is on your website."
      >
        {installTarget && <InstallPanel deployment={installTarget} notify={notify} />}
        <Toast {...toast.props} />
      </Dialog>

      <Dialog
        open={!!managing?.open && !!manageTarget}
        onClose={() => setManaging((cur) => (cur ? { ...cur, open: false } : cur))}
        size="drawer"
        title={manageTarget?.name ?? "Deployment"}
        body={manageTarget ? `Who can use it, and the screens Ami has learned.` : undefined}
      >
        {manageTarget && managing && (
          <Tabs
            label={`${manageTarget.name} settings`}
            value={managing.tab}
            onChange={(v) => setManaging((cur) => (cur ? { ...cur, tab: v } : cur))}
            tabs={[
              {
                value: "users",
                label: "Users and limits",
                panel: managing.tab === "users" ? <IdentityPanel deployment={manageTarget} onChange={replace} notify={notify} /> : null,
              },
              {
                value: "map",
                label: "App map",
                panel: managing.tab === "map" ? <AppMapPanel deployment={manageTarget} onChange={replace} notify={notify} /> : null,
              },
            ]}
          />
        )}
        <Toast {...toast.props} />
      </Dialog>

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
      {/* Inside an open dialog the toast renders in that dialog (top layer); otherwise here. */}
      {!installing?.open && !managing?.open && <Toast {...toast.props} />}
    </>
  );
}

function Fact({ label, value, numeric, last }: { label: string; value: string; numeric?: boolean; last?: boolean }) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-0.5 px-3 py-2", !last && "border-r border-border")}>
      <dt className="truncate text-caption text-text-3">{label}</dt>
      <dd className={cn("truncate text-label font-medium text-text", numeric && "nums")}>{value}</dd>
    </div>
  );
}

// ---- New deployment: a guided, template-assisted stepper -------------------------------------------

const STEPS = ["Agent", "Website", "Install", "Done"] as const;
const POSES = ["wave", "pointing", "idle", "celebrate", "thinking", "speaking"];

/** Small progress stepper for multi-step dialogs. */
function Stepper({ step }: { step: number }) {
  return (
    <ol aria-label="Progress" className="flex items-center gap-2">
      {STEPS.map((label, i) => {
        const done = i < step;
        const current = i === step;
        return (
          <li key={label} className="flex min-w-0 flex-1 items-center gap-2" aria-current={current ? "step" : undefined}>
            <span
              aria-hidden="true"
              className={cn(
                "grid size-6 shrink-0 place-items-center rounded-full border text-caption font-semibold nums transition-[background-color,border-color,color] duration-300",
                done && "border-accent bg-accent text-paper",
                current && "border-accent bg-accent-wash text-accent-text ring-4 ring-accent-wash",
                !done && !current && "border-border bg-surface text-text-3",
              )}
            >
              {done ? <Icon.check {...ICON_PROPS} size={12} strokeWidth={2.75} /> : i + 1}
            </span>
            <span className={cn("truncate text-label", current ? "font-medium text-text" : done ? "text-text-2" : "text-text-3")}>
              {label}
              <span className="sr-only">{done ? " (done)" : current ? " (current step)" : ""}</span>
            </span>
            {i < STEPS.length - 1 && (
              <span aria-hidden="true" className="relative h-px min-w-4 flex-1 overflow-hidden bg-border">
                <span className="absolute inset-y-0 left-0 bg-accent transition-[width] duration-500 ease-gc-out" style={{ width: done ? "100%" : "0%" }} />
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

type Readiness = Record<string, { model: boolean; knowledge: boolean | null }>;

/** Which agents have a planning model and published knowledge (read-only, same reads as Overview). */
function useReadiness(orgId: string, agents: Agent[], active: boolean): Readiness {
  const [knowledge, setKnowledge] = useState<Record<string, boolean> | null>(null);
  useEffect(() => {
    if (!active || !agents.length) return;
    let live = true;
    (async () => {
      const bases = await listBases(orgId);
      const sources = (await Promise.all(bases.map((b) => listSources(b.id)))).flat();
      const published = new Set(sources.filter((s) => s.published_version_id).map((s) => s.base_id));
      const pairs = await Promise.all(agents.map(async (a) => [a.id, (await agentBases(a.id)).some((b) => published.has(b))] as const));
      if (live) setKnowledge(Object.fromEntries(pairs));
    })().catch(() => {
      /* chips simply stay hidden */
    });
    return () => {
      live = false;
    };
  }, [orgId, agents, active]);
  return Object.fromEntries(agents.map((a) => [a.id, { model: !!a.model_routes?.planning, knowledge: knowledge ? !!knowledge[a.id] : null }]));
}

function Ready({ ok, yes, no }: { ok: boolean; yes: string; no: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-5 items-center gap-1 rounded-pill px-1.5 text-caption font-medium",
        ok ? "bg-accent-wash text-accent-text" : "bg-surface-2 text-text-3",
      )}
    >
      {ok ? <Icon.check {...ICON_PROPS} size={11} strokeWidth={2.75} /> : <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />}
      {ok ? yes : no}
    </span>
  );
}

/** One origin per line, checked as you type (same rules as parseOrigins). */
function originChecks(raw: string) {
  return raw
    .split(/[\n,]/)
    .map((v) => v.trim())
    .filter(Boolean)
    .map((value) => {
      const r = parseOrigins(value);
      return { value, ok: !r.error, origin: r.origins[0] ?? value };
    });
}

/** A tiny browser showing Ami's bubble on the business's site. */
function SitePreview({ origin, agentName }: { origin: string; agentName: string }) {
  const host = origin ? hostOf(origin) : "your-website.com";
  return (
    <div aria-hidden="true" className="flex h-full flex-col overflow-hidden rounded-tile border border-border bg-surface shadow-card">
      <div className="flex items-center gap-2 border-b border-border bg-surface-2 px-3 py-2">
        <span className="flex gap-1">
          <span className="size-2 rounded-full bg-border-strong" />
          <span className="size-2 rounded-full bg-border-strong" />
          <span className="size-2 rounded-full bg-border-strong" />
        </span>
        <span className="flex h-6 min-w-0 flex-1 items-center gap-1.5 rounded-md border border-border bg-surface px-2 text-caption text-text-2">
          <Icon.lock {...ICON_PROPS} size={11} className="shrink-0 text-text-3" />
          <span key={host} className="ami-fade-in truncate font-mono">
            {host}
          </span>
        </span>
      </div>
      <div className="relative flex-1 p-4">
        <div className="flex flex-col gap-2.5">
          <span className="ami-bone h-3 w-2/5 [animation:none]" />
          <span className="ami-bone h-2 w-4/5 [animation:none]" />
          <span className="ami-bone h-2 w-3/5 [animation:none]" />
          <div className="mt-2 grid grid-cols-3 gap-2">
            <span className="ami-bone h-14 [animation:none]" />
            <span className="ami-bone h-14 [animation:none]" />
            <span className="ami-bone h-14 [animation:none]" />
          </div>
          <span className="ami-bone mt-1 h-2 w-3/4 [animation:none]" />
          <span className="ami-bone h-2 w-1/2 [animation:none]" />
        </div>
        <div className="absolute right-3 bottom-3 flex flex-col items-end gap-2">
          <div key={agentName} className="ami-page-in max-w-48 rounded-bubble rounded-br-md border border-border bg-surface px-3 py-2 text-caption text-text shadow-overlay">
            <span className="block font-medium">{agentName || "Your agent"}</span>
            <span className="text-text-2">Hi! Ask me anything about {host}.</span>
          </div>
          <span className="grid size-11 place-items-center rounded-full bg-accent shadow-overlay">
            <AmiMascot pose="wave" height={30} label="" />
          </span>
        </div>
      </div>
    </div>
  );
}

function NewDeploymentDialog({ open, agents, onClose, onCreated }: { open: boolean; agents: Agent[]; onClose: () => void; onCreated: (d: Deployment) => void }) {
  const { org, go } = useApp();
  const readiness = useReadiness(org.id, agents, open);
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [nameEdited, setNameEdited] = useState(false);
  const [agentChoice, setAgentChoice] = useState("");
  const agentId = agents.some((a) => a.id === agentChoice) ? agentChoice : (agents.find((a) => a.model_routes?.planning)?.id ?? agents[0]?.id ?? "");
  const agent = agents.find((a) => a.id === agentId);
  const [origins, setOrigins] = useState("");
  const [originsError, setOriginsError] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState<Deployment | null>(null);
  const toast = useToast();

  // Fresh flow every time it opens.
  useEffect(() => {
    if (!open) return;
    setStep(0);
    setName("");
    setNameEdited(false);
    setAgentChoice("");
    setOrigins("");
    setOriginsError("");
    setError("");
    setCreated(null);
  }, [open]);

  const checks = originChecks(origins);
  const firstValid = checks.find((c) => c.ok)?.origin ?? "";
  const suggestions = originSuggestions(origins).filter((s) => !checks.some((c) => c.origin === s));
  // Template-assisted name: follows the site until edited.
  const autoName = firstValid ? hostOf(firstValid).replace(/^www\./, "") : "";
  const effectiveName = nameEdited ? name : name || autoName;

  const close = () => {
    if (busy) return;
    onClose();
  };

  function addOrigin(o: string) {
    const lines = origins.split("\n").map((l) => l.trim()).filter(Boolean);
    // Replace a half-typed first line (not an origin yet) with the suggestion.
    const keep = lines.filter((l) => !parseOrigins(l).error);
    setOrigins([...keep, o].join("\n"));
    setOriginsError("");
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (step === 0) {
      if (agentId) setStep(1);
      return;
    }
    if (step !== 1) return;
    const parsed = parseOrigins(origins);
    if (parsed.error) return setOriginsError(parsed.error);
    const finalName = effectiveName.trim();
    if (!finalName) return;
    setBusy(true);
    setError("");
    try {
      const d = await createDeployment(org.id, finalName, agentId, parsed.origins);
      setCreated(d);
      onCreated(d);
      setStep(2);
    } catch (err) {
      setError(errText(err));
    } finally {
      setBusy(false);
    }
  }

  const titles = ["Choose an agent", "Where will Ami live?", "Install on your website", "You're all set"];
  const bodies = [
    "Pick who answers your visitors. Ready agents have a model and published knowledge.",
    "Add your website address. Ami only runs on the origins you list.",
    "Pick your platform and follow its steps. It takes about a minute.",
    "Your deployment is live. Visitors can start asking once the snippet is on your site.",
  ];

  return (
    <Dialog open={open} onClose={close} dismissOnScrim={!busy} size="xl" title={titles[step]} body={bodies[step]}>
      <form className="flex flex-col gap-5" onSubmit={(e) => void submit(e)}>
        <Stepper step={step} />

        {step === 0 && !agents.length && (
          <EmptyState
            size="compact"
            illustration="agents"
            title="Create an agent first"
            body="A deployment puts one of your agents on your website."
            action={{
              label: "Design an agent",
              icon: Icon.agent,
              onClick: () => {
                onClose();
                go("/dashboard/agents");
              },
            }}
          />
        )}

        {step === 0 && agents.length > 0 && (
          <div key="agent" className="ami-page-in flex flex-col gap-3">
            <div role="radiogroup" aria-label="Agent" className="ami-stagger grid grid-cols-2 gap-3">
              {agents.map((a, i) => {
                const on = a.id === agentId;
                const r = readiness[a.id];
                return (
                  <button
                    key={a.id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setAgentChoice(a.id)}
                    className={cn(
                      "ami-lift group relative flex items-start gap-3 rounded-panel border bg-surface p-3 text-left shadow-card",
                      on ? "border-accent ring-2 ring-accent-wash" : "border-border",
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn("grid size-14 shrink-0 place-items-center rounded-tile transition-colors", on ? "bg-accent-wash" : "bg-surface-2")}
                    >
                      <AmiMascot pose={POSES[i % POSES.length]} height={42} label="" />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-1 pr-5">
                      <span className="truncate text-row text-text">{a.name}</span>
                      <span className="line-clamp-2 text-caption text-text-2">{a.description || "No description yet."}</span>
                      {r && (
                        <span className="mt-1 flex flex-wrap gap-1">
                          <Ready ok={r.model} yes="Model set" no="No model" />
                          {r.knowledge !== null && <Ready ok={r.knowledge} yes="Published knowledge" no="No published knowledge" />}
                        </span>
                      )}
                    </span>
                    <span
                      aria-hidden="true"
                      className={cn(
                        "absolute top-3 right-3 grid size-5 place-items-center rounded-full border transition-[background-color,border-color]",
                        on ? "border-accent bg-accent text-paper" : "border-border-strong bg-surface",
                      )}
                    >
                      {on && <Icon.check {...ICON_PROPS} size={12} strokeWidth={2.75} />}
                    </span>
                  </button>
                );
              })}
            </div>
            {agent && readiness[agent.id] && (!readiness[agent.id].model || readiness[agent.id].knowledge === false) && (
              <Notice
                tone="info"
                title={!readiness[agent.id].model ? "This agent has no model yet." : "This agent has no published knowledge yet."}
                action={
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      onClose();
                      go(!readiness[agent.id].model ? "/dashboard/agents" : "/dashboard/knowledge");
                    }}
                  >
                    {!readiness[agent.id].model ? "Choose a model" : "Publish knowledge"}
                  </Button>
                }
              >
                You can deploy now and finish it later. Visitors get better answers once it's ready.
              </Notice>
            )}
          </div>
        )}

        {step === 1 && (
          <div key="site" className="ami-page-in grid grid-cols-5 gap-5">
            <div className="col-span-3 flex flex-col gap-4">
              <TextField
                multiline
                rows={3}
                label="Website address"
                required
                autoFocus
                placeholder="https://www.example.com"
                inputClassName="font-mono"
                value={origins}
                error={originsError || undefined}
                helper="One exact origin per line, up to 10. Add the port for local testing."
                onChange={(e) => {
                  setOrigins(e.target.value);
                  setOriginsError("");
                }}
              />
              {checks.length > 0 && (
                <ul aria-label="Checked origins" className="-mt-1 flex flex-wrap gap-1.5">
                  {checks.map((c) => (
                    <li
                      key={c.value}
                      className={cn(
                        "ami-fade-in inline-flex h-6 max-w-full items-center gap-1 rounded-pill px-2 text-caption font-medium",
                        c.ok ? "bg-accent-wash text-accent-text" : "bg-danger-wash text-danger",
                      )}
                    >
                      {c.ok ? <Icon.check {...ICON_PROPS} size={12} strokeWidth={2.5} /> : <Icon.failed {...ICON_PROPS} size={12} />}
                      <span className="truncate font-mono">{c.ok ? c.origin : c.value}</span>
                      <span className="sr-only">{c.ok ? "looks right" : "needs fixing"}</span>
                    </li>
                  ))}
                </ul>
              )}
              {suggestions.length > 0 && (
                <div className="flex flex-col gap-1.5">
                  <p className="text-caption font-medium text-text-3">Suggestions</p>
                  <div className="flex flex-wrap gap-1.5">
                    {suggestions.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => addOrigin(s)}
                        className="inline-flex h-7 items-center gap-1 rounded-pill border border-dashed border-border-strong px-2.5 font-mono text-caption text-text-2 transition-colors hover:border-accent hover:bg-accent-wash hover:text-accent-text"
                      >
                        <Icon.add {...ICON_PROPS} size={12} />
                        {s}
                        {s.includes("localhost") && <span className="font-sans text-text-3">· testing</span>}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <TextField
                label="Deployment name"
                required
                maxLength={100}
                placeholder="Customer support website"
                value={effectiveName}
                helper={!nameEdited && autoName ? "Named after your site. Change it anytime." : undefined}
                onChange={(e) => {
                  setName(e.target.value);
                  setNameEdited(true);
                }}
              />
              {error && <ErrorNotice title="The deployment wasn't created.">{error}</ErrorNotice>}
            </div>
            <div className="col-span-2 flex min-h-64 flex-col gap-2">
              <p className="text-caption font-medium text-text-3">Preview</p>
              <div className="flex-1">
                <SitePreview origin={firstValid} agentName={agent?.name ?? ""} />
              </div>
            </div>
          </div>
        )}

        {step === 2 && created && (
          <div key="install" className="ami-page-in">
            <InstallPanel deployment={created} notify={toast.show} showLinks={false} />
          </div>
        )}

        {step === 3 && created && (
          <div key="done" className="ami-page-in flex flex-col items-center gap-4 py-4 text-center">
            <Illustration name="success" size={176} />
            <div className="flex flex-col gap-1">
              <p className="text-h2 text-text">{created.name} is ready</p>
              <p className="text-body text-text-2">Open your site and ask something you published. Each visitor request shows up in Executions.</p>
            </div>
            <div className="grid w-full grid-cols-3 gap-3 pt-2">
              <a
                href={created.allowed_origins[0]}
                target="_blank"
                rel="noreferrer"
                className="ami-lift flex items-center gap-3 rounded-panel border border-border bg-surface p-3 text-left no-underline shadow-card"
              >
                <IlloTile name="website" size={48} />
                <span className="flex min-w-0 flex-col">
                  <span className="text-row text-text">Open your website</span>
                  <span className="truncate font-mono text-caption text-text-3">{hostOf(created.allowed_origins[0] ?? "")}</span>
                </span>
              </a>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  go("/dashboard/executions");
                }}
                className="ami-lift flex items-center gap-3 rounded-panel border border-border bg-surface p-3 text-left shadow-card"
              >
                <IlloTile name="executions" size={48} />
                <span className="flex min-w-0 flex-col">
                  <span className="text-row text-text">Watch executions</span>
                  <span className="truncate text-caption text-text-3">See each visitor request live</span>
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  go("/dashboard");
                }}
                className="ami-lift flex items-center gap-3 rounded-panel border border-border bg-surface p-3 text-left shadow-card"
              >
                <IlloTile name="launch" size={48} />
                <span className="flex min-w-0 flex-col">
                  <span className="text-row text-text">Back to overview</span>
                  <span className="truncate text-caption text-text-3">See what's left to set up</span>
                </span>
              </button>
            </div>
          </div>
        )}

        <DialogFooter className="justify-between">
          <span className="text-caption nums text-text-3">
            Step {step + 1} of {STEPS.length}
          </span>
          <div className="flex items-center gap-2">
            {step === 0 && (
              <>
                <Button variant="ghost" onClick={close}>
                  Cancel
                </Button>
                <Button type="submit" disabled={!agentId}>
                  Continue
                  <Icon.next {...ICON_PROPS} size={15} />
                </Button>
              </>
            )}
            {step === 1 && (
              <>
                <Button variant="ghost" icon={Icon.back} disabled={busy} onClick={() => setStep(0)}>
                  Back
                </Button>
                <Button type="submit" disabled={busy || !effectiveName.trim() || !agentId || !origins.trim()}>
                  {busy ? "Creating…" : "Create deployment"}
                </Button>
              </>
            )}
            {step === 2 && (
              <Button onClick={() => setStep(3)}>
                I've added the snippet
                <Icon.next {...ICON_PROPS} size={15} />
              </Button>
            )}
            {step === 3 && <Button onClick={close}>Done</Button>}
          </div>
        </DialogFooter>
      </form>
      <Toast {...toast.props} />
    </Dialog>
  );
}
