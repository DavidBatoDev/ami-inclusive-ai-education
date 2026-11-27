// Model providers. Business API keys only:
// keys go to the `providers` Edge Function and are never read back; the table exposes a hint.
// Connecting is a short wizard: choose the provider → paste the key (with a "get your key" guide)
// → saved and tested automatically, then on to creating an agent.
import { useEffect, useState, type FormEvent } from "react";
import { ICON_PROPS, Icon } from "../../brand/icons";
import { IlloTile, Illustration } from "../../brand/illustrations";
import {
  Button,
  Dialog,
  DialogFooter,
  EmptyState,
  ErrorNotice,
  IconButton,
  Notice,
  OptionCard,
  PageHeader,
  StatusChip,
  Tag,
  TextField,
  Toast,
  cn,
  useToast,
} from "../../components/ui";
import {
  createConnection,
  connectionModels,
  fundingLabel,
  getCredits,
  type Funding,
  DEFAULT_MODEL,
  DEFAULT_MODEL_LABEL,
  sortDefaultFirst,
  listConnections,
  revokeConnection,
  testConnection,
  updateConnection,
  type ModelInfo,
  type Provider,
  type ProviderConnection,
} from "../api";
import { useApp } from "../app";
import { Confirm, Loading, fmtUsd, useAsync } from "../ui";
import { PROVIDER_NAME } from "./agent-studio";

type Editor = { mode: "create" } | { mode: "update"; connection: ProviderConnection } | null;
type WizardStep = "provider" | "key" | "done";
type TestResult = { ok: boolean; message: string };

/** Where each provider issues keys, and what a key looks like. */
const PROVIDER_GUIDE: Record<Provider, { url: string; console: string; prefix: string; models: string }> = {
  openai: { url: "https://platform.openai.com/api-keys", console: "OpenAI platform", prefix: "sk-", models: "GPT-6 Luna recommended" },
  anthropic: { url: "https://console.anthropic.com/settings/keys", console: "Anthropic console", prefix: "sk-ant-", models: "Claude models" },
};

/** Advisory hint while typing a key. Never blocks saving. */
function keyHint(provider: Provider, key: string): { tone: "ok" | "warn"; text: string; switchTo?: Provider } | null {
  const k = key.trim();
  if (!k) return null;
  if (provider === "openai") {
    if (k.startsWith("sk-ant-")) return { tone: "warn", text: "This looks like an Anthropic key.", switchTo: "anthropic" };
    if (!k.startsWith("sk-")) return { tone: "warn", text: "OpenAI keys start with sk-" };
  } else if (!k.startsWith("sk-ant-")) {
    return k.startsWith("sk-") ? { tone: "warn", text: "This looks like an OpenAI key.", switchTo: "openai" } : { tone: "warn", text: "Anthropic keys start with sk-ant-" };
  }
  if (k.length < 24) return { tone: "warn", text: "That key looks too short. Copy the whole key." };
  return { tone: "ok", text: `Looks like ${provider === "openai" ? "an OpenAI" : "an Anthropic"} key` };
}

/** Read and strip `?new` (the overview checklist links here to start the connect flow). */
function takeNewParam(): boolean {
  const params = new URLSearchParams(window.location.search);
  if (!params.has("new")) return false;
  params.delete("new");
  const rest = params.toString();
  window.history.replaceState(window.history.state, "", window.location.pathname + (rest ? `?${rest}` : ""));
  return true;
}

/** Compact progress for a multi-step modal. */
function WizardSteps({ steps, current }: { steps: string[]; current: number }) {
  return (
    <ol className="mb-5 flex items-center gap-2" aria-label="Progress">
      {steps.map((s, i) => {
        const done = i < current;
        const on = i === current;
        return (
          <li key={s} className="flex flex-1 items-center gap-2" aria-current={on ? "step" : undefined}>
            <span
              aria-hidden="true"
              className={cn(
                "grid size-5.5 shrink-0 place-items-center rounded-full border text-caption font-medium transition-[background-color,border-color,color] duration-300",
                done ? "border-accent bg-accent text-paper" : on ? "border-accent bg-accent-wash text-accent-text" : "border-border-strong bg-surface text-text-3",
              )}
            >
              {done ? <Icon.check {...ICON_PROPS} size={11} strokeWidth={3} /> : <span className="nums">{i + 1}</span>}
            </span>
            <span className={cn("text-caption whitespace-nowrap", on ? "font-medium text-text" : "text-text-3")}>{s}</span>
            {i < steps.length - 1 && <span aria-hidden="true" className={cn("h-px flex-1 transition-colors duration-300", done ? "bg-accent" : "bg-border")} />}
          </li>
        );
      })}
    </ol>
  );
}

export function ProvidersScreen() {
  const { org, canEdit, go } = useApp();
  const { data: connections, error, reload, setData } = useAsync(() => listConnections(org.id), [org.id]);
  const [editor, setEditor] = useState<Editor>(null);
  const [wizard, setWizard] = useState<WizardStep>("provider");
  const [provider, setProvider] = useState<Provider>("openai");
  const [funding, setFunding] = useState<Funding>("byok");
  const { data: credits } = useAsync(() => getCredits(org.id), [org.id]);
  const [label, setLabel] = useState("");
  const [labelEdited, setLabelEdited] = useState(false);
  const [apiKey, setApiKey] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [saved, setSaved] = useState<ProviderConnection | null>(null);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<TestResult | null>(null);
  const [busy, setBusy] = useState("");
  const [results, setResults] = useState<Record<string, TestResult>>({});
  const [models, setModels] = useState<Record<string, ModelInfo[]>>({});
  const [actionError, setActionError] = useState("");
  const [revoking, setRevoking] = useState<ProviderConnection | null>(null);
  const toast = useToast();

  const openEditor = (next: Editor) => {
    setFormError("");
    setApiKey("");
    setSaved(null);
    setTestResult(null);
    setLabel(next?.mode === "update" ? next.connection.label : "OpenAI");
    setLabelEdited(next?.mode === "update");
    if (next?.mode === "create") {
      setProvider("openai");
      setFunding("byok");
    }
    setWizard(next?.mode === "update" ? "key" : "provider");
    setEditor(next);
  };
  const closeEditor = () => {
    if (saving) return;
    setApiKey("");
    setEditor(null);
  };

  // ?new from the overview checklist: open the connect flow once.
  useEffect(() => {
    if (takeNewParam() && canEdit) openEditor({ mode: "create" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const chooseProvider = (p: Provider) => {
    setProvider(p);
    if (!labelEdited) setLabel(PROVIDER_NAME[p]);
  };

  async function autoTest(item: ProviderConnection) {
    setTesting(true);
    setTestResult(null);
    try {
      const r = await testConnection(org.id, item.id);
      setTestResult(r);
      setResults((cur) => ({ ...cur, [item.id]: r }));
    } catch (err) {
      const r = { ok: false, message: err instanceof Error ? err.message : String(err) };
      setTestResult(r);
      setResults((cur) => ({ ...cur, [item.id]: r }));
    } finally {
      setTesting(false);
    }
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!editor) return;
    setSaving(true);
    setFormError("");
    const credential = apiKey.trim();
    try {
      const item =
        editor.mode === "update"
          ? await updateConnection(org.id, editor.connection.id, label.trim(), credential || undefined)
          : await createConnection(org.id, provider, label.trim(), funding, funding === "byok" ? credential : undefined);
      setData((cur) => {
        const list = cur ?? [];
        return list.some((c) => c.id === item.id) ? list.map((c) => (c.id === item.id ? item : c)) : [...list, item];
      });
      toast.show(editor.mode === "update" ? "Provider connection updated" : "Provider connection saved");
      setApiKey("");
      setSaved(item);
      setWizard("done");
      void autoTest(item);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  }

  async function run(connection: ProviderConnection, action: "test" | "models") {
    setBusy(connection.id);
    setActionError("");
    try {
      if (action === "test") {
        const r = await testConnection(org.id, connection.id);
        setResults((cur) => ({ ...cur, [connection.id]: r }));
      } else {
        const r = await connectionModels(org.id, connection.id);
        setModels((cur) => ({ ...cur, [connection.id]: r.models }));
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (action === "test") setResults((cur) => ({ ...cur, [connection.id]: { ok: false, message } }));
      else setActionError(`${connection.label}: ${message}`);
    } finally {
      setBusy("");
    }
  }

  async function revoke(connection: ProviderConnection) {
    setActionError("");
    try {
      await revokeConnection(org.id, connection.id);
      setData((cur) => cur?.map((c) => (c.id === connection.id ? { ...c, revoked_at: new Date().toISOString() } : c)));
      toast.show("Provider connection revoked");
    } catch (err) {
      setActionError(err instanceof Error ? err.message : String(err));
    }
  }

  const updating = editor?.mode === "update" ? editor.connection : null;
  /** Ami credits: Ami's own key, charged to this workspace's credits. No API key to paste. */
  const platform = updating ? updating.funding_source === "platform" : funding === "platform";
  const activeCount = connections?.filter((c) => !c.revoked_at).length ?? 0;

  return (
    <>
      <PageHeader
        illustration="providers"
        title="Model providers"
        hint="Choose who powers your agents. Keys never reach visitors."
        action={
          canEdit && connections && connections.length > 0 ? (
            <Button icon={Icon.add} disabled={!!busy} aria-haspopup="dialog" onClick={() => openEditor({ mode: "create" })}>
              Connect provider
            </Button>
          ) : undefined
        }
      />

      {error && !connections && (
        <ErrorNotice title="Provider connections could not be loaded." onRetry={() => void reload()}>
          {error}
        </ErrorNotice>
      )}
      {!connections && !error && <Loading variant="list" label="Loading provider connections…" />}
      {actionError && (
        <ErrorNotice title="That didn't work." className="mb-4">
          {actionError}
        </ErrorNotice>
      )}

      {connections?.length === 0 && (
        <EmptyState
          title="Choose your first provider"
          body={canEdit ? "Bring an OpenAI or Anthropic key. Agents can mix providers." : "Workspace owners and admins connect providers."}
          action={canEdit ? { label: "Connect provider", icon: Icon.add, onClick: () => openEditor({ mode: "create" }) } : undefined}
          caption={canEdit ? "Stored encrypted · your provider bills you directly" : undefined}
        />
      )}

      {connections && connections.length > 0 && (
        <>
          <p className="mb-3 text-caption text-text-3">
            <span className="nums">{activeCount}</span> active · <span className="nums">{connections.length - activeCount}</span> revoked
          </p>
          <ul className="ami-stagger flex flex-col gap-3">
            {connections.map((c) => {
              const result = results[c.id];
              const catalog = models[c.id];
              const revoked = !!c.revoked_at;
              return (
                <li key={c.id}>
                  <article
                    className={cn(
                      "rounded-panel border border-border p-4 transition-colors",
                      revoked ? "bg-surface-2" : "bg-surface shadow-card",
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <IlloTile name={c.provider === "anthropic" ? "anthropic" : "openai"} size={44} className={revoked ? "opacity-50 grayscale" : undefined} />
                      <div className="flex min-w-0 flex-1 flex-col gap-1">
                        <div className="flex min-w-0 items-center gap-2">
                          <h2 className={cn("truncate text-title", revoked ? "text-text-2" : "text-text")}>{c.label}</h2>
                          {revoked ? <Tag>Revoked</Tag> : <StatusChip status="ready">Active</StatusChip>}
                        </div>
                        <p className="flex flex-wrap items-center gap-x-2 text-caption text-text-3">
                          <span>{PROVIDER_NAME[c.provider]}</span>
                          <span aria-hidden="true">·</span>
                          <span>{fundingLabel(c.funding_source)}</span>
                          {c.key_hint && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono nums text-text-2">{c.key_hint}</span>
                            </>
                          )}
                        </p>
                      </div>
                      {!revoked && (
                        <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
                          {canEdit && (
                            <Button size="sm" variant="secondary" icon={Icon.activity} disabled={!!busy} onClick={() => void run(c, "test")}>
                              Test
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="secondary"
                            icon={catalog ? Icon.less : Icon.more}
                            disabled={!!busy}
                            aria-expanded={!!catalog}
                            onClick={() =>
                              catalog
                                ? setModels((cur) => {
                                    const next = { ...cur };
                                    delete next[c.id];
                                    return next;
                                  })
                                : void run(c, "models")
                            }
                          >
                            {catalog ? "Hide models" : "View models"}
                          </Button>
                          {canEdit && (
                            <>
                              <span aria-hidden="true" className="mx-0.5 h-5 w-px bg-border" />
                              <IconButton
                                size="sm"
                                icon={Icon.edit}
                                label={`Update ${c.label}`}
                                disabled={!!busy}
                                onClick={() => openEditor({ mode: "update", connection: c })}
                              />
                              <IconButton
                                size="sm"
                                icon={Icon.delete}
                                label={`Revoke ${c.label}`}
                                disabled={!!busy}
                                className="hover:bg-danger-wash hover:text-danger"
                                onClick={() => setRevoking(c)}
                              />
                            </>
                          )}
                        </div>
                      )}
                    </div>

                    {busy === c.id && (
                      <p role="status" className="ami-fade-in mt-3 border-t border-border pt-3">
                        <StatusChip status="processing">Contacting provider…</StatusChip>
                      </p>
                    )}
                    {result && busy !== c.id && (
                      <div className="ami-expand mt-3 flex flex-col gap-2 border-t border-border pt-3">
                        {result.ok ? (
                          <Notice
                            tone="info"
                            title={result.message}
                            action={
                              !revoked && (
                                <Button variant="ghost" size="sm" onClick={() => go("/dashboard/agents")}>
                                  Choose a model for your agent →
                                </Button>
                              )
                            }
                          />
                        ) : (
                          <ErrorNotice title="The provider didn't accept this connection.">{result.message}</ErrorNotice>
                        )}
                      </div>
                    )}
                    {catalog && (
                      <div className="ami-expand ami-scroll mt-3 max-h-80 overflow-auto rounded-tile border border-border">
                        {catalog.length === 0 ? (
                          <p className="p-4 text-label text-text-2">No account models returned.</p>
                        ) : (
                          <table className="w-full text-left text-label">
                            <caption className="sr-only">Models on {c.label}</caption>
                            <thead className="sticky top-0 bg-surface-2 text-caption text-text-3">
                              <tr>
                                <th scope="col" className="px-3 py-2 font-medium">
                                  Model <span className="nums">({catalog.length})</span>
                                </th>
                                <th scope="col" className="px-3 py-2 font-medium">
                                  Capabilities
                                </th>
                              </tr>
                            </thead>
                            <tbody>
                              {sortDefaultFirst(catalog).map((m) => (
                                <tr key={m.id} className="border-t border-border transition-colors hover:bg-surface-2">
                                  <td className="px-3 py-2 font-mono text-keys text-text">
                                    <span className="inline-flex items-center gap-2">
                                      {m.id}
                                      {(m.id === DEFAULT_MODEL || m.id.startsWith(`${DEFAULT_MODEL}-`)) && (
                                        <span className="rounded-pill bg-accent-wash px-1.5 font-sans text-caption font-medium text-accent-text">Recommended</span>
                                      )}
                                    </span>
                                  </td>
                                  <td className="px-3 py-2 text-caption text-text-2">
                                    {m.capabilities.length ? m.capabilities.join(" · ").replace(/_/g, " ") : "Needs capability review"}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        )}
                      </div>
                    )}
                  </article>
                </li>
              );
            })}
          </ul>
        </>
      )}

      <Dialog
        open={!!editor}
        onClose={closeEditor}
        dismissOnScrim={!saving && !testing}
        size="lg"
        title={
          wizard === "provider"
            ? "Connect a model provider"
            : wizard === "key"
              ? updating
                ? `Update ${updating.label}`
                : platform
                  ? `Use ${PROVIDER_NAME[provider]} on Ami credits`
                  : `Add your ${PROVIDER_NAME[provider]} key`
              : testing
                ? "Testing your connection…"
                : testResult?.ok
                  ? "You're connected"
                  : "Saved, but the test didn't pass"
        }
        body={
          wizard === "provider"
            ? "Pick who powers your agents. You can add more providers later."
            : wizard === "key"
              ? updating
                ? platform
                  ? "Rename it. It keeps running on Ami credits."
                  : "Rename it or paste a replacement key. We test it right after saving."
                : platform
                  ? "No key needed. We test it right after saving."
                  : "Paste the key from your provider account. We test it right after saving."
              : undefined
        }
      >
        {!updating && <WizardSteps steps={["Provider", platform ? "Details" : "API key", "Connected"]} current={wizard === "provider" ? 0 : wizard === "key" ? 1 : 2} />}

        {wizard === "provider" && (
          <div className="ami-page-in flex flex-col gap-4">
            <div role="radiogroup" aria-label="Provider" className="grid grid-cols-2 gap-3">
              {(["openai", "anthropic"] as const).map((p) => (
                <OptionCard
                  key={p}
                  illustration={p}
                  title={PROVIDER_NAME[p]}
                  description={p === "openai" ? `${DEFAULT_MODEL_LABEL} recommended` : PROVIDER_GUIDE[p].models}
                  selected={provider === p}
                  onClick={() => chooseProvider(p)}
                  onDoubleClick={() => {
                    chooseProvider(p);
                    setWizard("key");
                  }}
                />
              ))}
            </div>
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 text-label font-medium text-text">Pay with</legend>
              <div role="radiogroup" aria-label="Pay with" className="grid grid-cols-2 gap-2">
                {(
                  [
                    { value: "byok", title: "Your API key", body: "Your provider bills you directly.", icon: Icon.key },
                    {
                      value: "platform",
                      title: "Ami credits",
                      body: credits ? `Uses Ami's key · ${fmtUsd(credits.available)} available` : "Uses Ami's key · checking balance…",
                      icon: Icon.sparkle,
                    },
                  ] as const
                ).map((o) => (
                  <button
                    key={o.value}
                    type="button"
                    role="radio"
                    aria-checked={funding === o.value}
                    onClick={() => setFunding(o.value)}
                    className={cn(
                      "flex items-start gap-2.5 rounded-panel border bg-surface p-3 text-left transition-[border-color,box-shadow,background-color] duration-150",
                      funding === o.value ? "border-accent ring-2 ring-accent-wash" : "border-border hover:border-border-strong",
                    )}
                  >
                    <span className={cn("grid size-7 shrink-0 place-items-center rounded-tile", funding === o.value ? "bg-accent-wash text-accent-text" : "bg-surface-2 text-text-3")}>
                      <o.icon {...ICON_PROPS} size={15} />
                    </span>
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span className="text-label font-medium text-text">{o.title}</span>
                      <span className="text-caption text-text-2">{o.body}</span>
                    </span>
                  </button>
                ))}
              </div>
              {funding === "platform" && credits && credits.available <= 0 && (
                <Notice className="ami-expand" title="This workspace has no Ami credits yet.">
                  You can still connect now; calls start once credits are added.
                </Notice>
              )}
            </fieldset>
            <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-caption text-text-2">
              {(funding === "platform"
                ? ["Charged to this workspace's Ami credits", "No key to manage", "Visitors never see any key"]
                : ["Your provider bills you directly", "Keys are stored encrypted", "Visitors never see your key"]
              ).map((t) => (
                <li key={t} className="flex items-center gap-1.5">
                  <Icon.check {...ICON_PROPS} size={13} strokeWidth={2.25} className="text-accent-text" />
                  {t}
                </li>
              ))}
            </ul>
            <DialogFooter>
              <Button variant="ghost" onClick={closeEditor}>
                Cancel
              </Button>
              <Button onClick={() => setWizard("key")}>
                {funding === "platform" ? "Next" : "Next: add key"}
                <Icon.next {...ICON_PROPS} size={16} className="-mr-0.5" />
              </Button>
            </DialogFooter>
          </div>
        )}

        {wizard === "key" && (
          <form className="ami-page-in flex flex-col" onSubmit={(e) => void save(e)}>
            <div className="grid grid-cols-5 gap-5">
              <div className="col-span-3 flex flex-col gap-4">
                <div className="flex items-center gap-3 rounded-tile border border-border bg-surface-2 p-2 pr-3">
                  <IlloTile name={(updating?.provider ?? provider) === "anthropic" ? "anthropic" : "openai"} size={36} />
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="text-label font-medium text-text">{PROVIDER_NAME[updating?.provider ?? provider]}</span>
                    <span className="truncate text-caption text-text-3">
                      {updating?.key_hint ? <span className="font-mono">{updating.key_hint}</span> : PROVIDER_GUIDE[provider].models}
                    </span>
                  </div>
                  {!updating && (
                    <Button size="sm" variant="ghost" disabled={saving} onClick={() => setWizard("provider")}>
                      Change
                    </Button>
                  )}
                </div>
                <TextField
                  label="Connection name"
                  required
                  maxLength={100}
                  helper="Only your team sees this."
                  value={label}
                  onChange={(e) => {
                    setLabel(e.target.value);
                    setLabelEdited(true);
                  }}
                />
                {platform ? (
                  <Notice tone="info" title="Uses Ami's key. Calls are charged to this workspace's Ami credits.">
                    {credits ? (
                      <>
                        Available: <span className="nums">{fmtUsd(credits.available)}</span>
                      </>
                    ) : (
                      "Checking balance…"
                    )}
                  </Notice>
                ) : (
                <div className="flex flex-col gap-1.5">
                  <TextField
                    label={updating ? "Replacement API key" : "API key"}
                    type="password"
                    autoComplete="off"
                    spellCheck={false}
                    autoFocus
                    required={!updating}
                    placeholder={`${PROVIDER_GUIDE[updating?.provider ?? provider].prefix}…`}
                    inputClassName="font-mono"
                    helper={updating ? "Leave blank to keep the current key. Saved keys are never shown." : undefined}
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                  />
                  {(() => {
                    const hint = keyHint(updating?.provider ?? provider, apiKey);
                    if (!hint) return null;
                    return (
                      <p
                        key={hint.text}
                        aria-live="polite"
                        className={cn("ami-fade-in flex items-center gap-1.5 text-caption", hint.tone === "ok" ? "text-accent-text" : "text-text-2")}
                      >
                        {hint.tone === "ok" ? <Icon.check {...ICON_PROPS} size={13} strokeWidth={2.25} /> : <Icon.info {...ICON_PROPS} size={13} />}
                        {hint.text}
                        {hint.switchTo && !updating && (
                          <button
                            type="button"
                            onClick={() => chooseProvider(hint.switchTo!)}
                            className="font-medium text-accent-text hover:underline"
                          >
                            Switch to {PROVIDER_NAME[hint.switchTo]}
                          </button>
                        )}
                      </p>
                    );
                  })()}
                </div>
                )}
                {formError && <ErrorNotice title="The connection wasn't saved.">{formError}</ErrorNotice>}
              </div>

              {/* Get your key: three steps with the provider's link (not needed on Ami credits). */}
              {platform ? (
                <aside className="col-span-2 flex flex-col items-center justify-center gap-2 rounded-panel bg-surface-2 p-4 text-center">
                  <Illustration name="usage" size={140} />
                  <p className="text-label font-medium text-text">Pay as you go</p>
                  <p className="text-caption text-text-2">Each call is metered and shown in Usage.</p>
                </aside>
              ) : (
              <aside className="col-span-2 flex flex-col gap-3 rounded-panel bg-surface-2 p-4">
                <p className="text-label font-semibold text-text">Get your key</p>
                <ol className="flex flex-col gap-3">
                  {[
                    {
                      title: `Open the ${PROVIDER_GUIDE[updating?.provider ?? provider].console}`,
                      body: (
                        <a
                          href={PROVIDER_GUIDE[updating?.provider ?? provider].url}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="inline-flex items-center gap-1 font-medium text-accent-text no-underline hover:underline"
                        >
                          API keys page
                          <Icon.openExternal {...ICON_PROPS} size={12} />
                        </a>
                      ),
                    },
                    { title: "Create a new secret key", body: "Name it “Ami” so you can find it later." },
                    { title: "Copy it and paste it here", body: "It's shown once by the provider. We store it encrypted." },
                  ].map((s, i) => (
                    <li key={s.title} className="flex gap-2.5">
                      <span aria-hidden="true" className="grid size-5 shrink-0 place-items-center rounded-full bg-surface text-caption font-medium text-text-2 ring-1 ring-border">
                        <span className="nums">{i + 1}</span>
                      </span>
                      <span className="flex min-w-0 flex-col gap-0.5">
                        <span className="text-label text-text">{s.title}</span>
                        <span className="text-caption text-text-2">{s.body}</span>
                      </span>
                    </li>
                  ))}
                </ol>
                <div className="mt-auto -mb-2 flex justify-center">
                  <Illustration name="security" size={120} />
                </div>
              </aside>
              )}
            </div>
            <DialogFooter>
              <span className="mr-auto flex items-center gap-1.5 text-caption text-text-3">
                <Icon.lock {...ICON_PROPS} size={13} />
                {platform ? "Runs on Ami's key · metered per call" : "Encrypted at rest · never shown again"}
              </span>
              <Button variant="ghost" disabled={saving} onClick={updating ? closeEditor : () => setWizard("provider")}>
                {updating ? "Cancel" : "Back"}
              </Button>
              <Button type="submit" icon={saving ? undefined : Icon.check} disabled={saving || !label.trim() || (!updating && !platform && !apiKey.trim())}>
                {saving ? "Saving…" : "Save and test"}
              </Button>
            </DialogFooter>
          </form>
        )}

        {wizard === "done" && saved && (
          <div className="ami-page-in flex flex-col items-center gap-3 pt-2 text-center" aria-live="polite">
            {testing ? (
              <>
                <Illustration name="providers" size={176} float />
                <p role="status" className="flex items-center gap-2 text-label text-text-2">
                  <Icon.processing {...ICON_PROPS} size={14} className="ami-icon-spin text-accent-text" />
                  Contacting {PROVIDER_NAME[saved.provider]}…
                </p>
              </>
            ) : testResult?.ok ? (
              <>
                <Illustration name="success" size={176} />
                <p className="max-w-md text-body text-text-2">
                  <span className="font-medium text-text">{saved.label}</span> is saved and answering. {testResult.message}
                </p>
                <p className="flex max-w-md items-center gap-1.5 rounded-pill bg-accent-wash px-3 py-1 text-caption text-accent-text">
                  <Icon.sparkle {...ICON_PROPS} size={13} />
                  {saved.provider === "openai"
                    ? `New agents default to ${DEFAULT_MODEL_LABEL} when this key offers it.`
                    : "New agents use the first eligible model on this key."}
                </p>
              </>
            ) : (
              <>
                <Illustration name="error" size={176} />
                <div className="w-full max-w-md text-left">
                  <ErrorNotice title="The provider didn't accept this connection.">{testResult?.message ?? "No response."}</ErrorNotice>
                </div>
                <p className="text-caption text-text-3">The connection is saved. Fix the key or try again.</p>
              </>
            )}
            <DialogFooter className="w-full">
              {testing ? (
                <Button variant="ghost" disabled>
                  Testing…
                </Button>
              ) : testResult?.ok ? (
                <>
                  <Button variant="ghost" onClick={closeEditor}>
                    Done
                  </Button>
                  <Button
                    icon={Icon.agent}
                    onClick={() => {
                      setEditor(null);
                      go("/dashboard/agents?new");
                    }}
                  >
                    Next: create your agent
                  </Button>
                </>
              ) : (
                <>
                  <Button variant="ghost" onClick={closeEditor}>
                    Close
                  </Button>
                  <Button variant="secondary" icon={Icon.retry} onClick={() => void autoTest(saved)}>
                    Test again
                  </Button>
                  <Button
                    icon={Icon.edit}
                    onClick={() => {
                      setEditor({ mode: "update", connection: saved });
                      setLabel(saved.label);
                      setApiKey("");
                      setFormError("");
                      setWizard("key");
                    }}
                  >
                    Fix the key
                  </Button>
                </>
              )}
            </DialogFooter>
          </div>
        )}
      </Dialog>

      <Confirm
        open={!!revoking}
        title={revoking ? `Revoke ${revoking.label}?` : ""}
        body="Agents using this connection will need another model assignment."
        confirmLabel="Revoke connection"
        onConfirm={() => (revoking ? revoke(revoking) : undefined)}
        onClose={() => setRevoking(null)}
      />
      <Toast {...toast.props} />
    </>
  );
}
