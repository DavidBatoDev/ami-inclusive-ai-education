// Model providers. Two ways to pay: the business's own API key (stored in Vault via the `providers`
// Edge Function, never read back; the table exposes a hint) or Ami credits (Ami's key, metered per workspace).
import { useState, type FormEvent } from "react";
import { Icon } from "../../brand/icons";
import {
  Button,
  Dialog,
  EmptyState,
  ErrorNotice,
  Notice,
  PageHeader,
  SegmentedControl,
  Panel,
  Select,
  StatusChip,
  Surface,
  Tag,
  TextField,
  Toast,
  useToast,
} from "../../components/ui";
import {
  createConnection,
  fundingLabel,
  getCredits,
  connectionModels,
  listConnections,
  revokeConnection,
  testConnection,
  updateConnection,
  type Funding,
  type ModelInfo,
  type Provider,
  type ProviderConnection,
} from "../api";
import { useApp } from "../app";
import { Confirm, Loading, fmtUsd, useAsync } from "../ui";
import { PROVIDER_NAME } from "./agent-studio";

type Editor = { mode: "create" } | { mode: "update"; connection: ProviderConnection } | null;

export function ProvidersScreen() {
  const { org, canEdit, go } = useApp();
  const { data: connections, error, reload, setData } = useAsync(() => listConnections(org.id), [org.id]);
  const [editor, setEditor] = useState<Editor>(null);
  const [provider, setProvider] = useState<Provider>("openai");
  const [label, setLabel] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [funding, setFunding] = useState<Funding>("byok");
  const { data: credits } = useAsync(() => getCredits(org.id), [org.id]);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState("");
  const [results, setResults] = useState<Record<string, { ok: boolean; message: string }>>({});
  const [models, setModels] = useState<Record<string, ModelInfo[]>>({});
  const [actionError, setActionError] = useState("");
  const [revoking, setRevoking] = useState<ProviderConnection | null>(null);
  const toast = useToast();

  const openEditor = (next: Editor) => {
    setFormError("");
    setApiKey("");
    setLabel(next?.mode === "update" ? next.connection.label : "");
    if (next?.mode === "create") {
      setProvider("openai");
      setFunding("byok");
    }
    setEditor(next);
  };
  const closeEditor = () => {
    if (saving) return;
    setApiKey("");
    setEditor(null);
  };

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
      setEditor(null);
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
  const platform = updating ? updating.funding_source === "platform" : funding === "platform";

  return (
    <>
      <PageHeader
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
      {!connections && !error && <Loading label="Loading provider connections…" />}
      {actionError && (
        <ErrorNotice title="That didn't work." className="mb-6">
          {actionError}
        </ErrorNotice>
      )}

      {connections?.length === 0 && (
        <Surface texture="footprints" intensity="subtle" className="rounded-panel p-8">
          <EmptyState
            title="Choose your first provider"
            body={canEdit ? "Bring an OpenAI or Anthropic key. Agents can mix providers." : "Workspace owners and admins connect providers."}
            action={canEdit ? { label: "Connect provider", icon: Icon.add, onClick: () => openEditor({ mode: "create" }) } : undefined}
            caption={canEdit ? "Stored encrypted · your provider bills you directly" : undefined}
          />
        </Surface>
      )}

      {connections && connections.length > 0 && (
        <Surface texture="none" className="rounded-panel">
          <ul className="flex flex-col gap-3">
            {connections.map((c) => {
              const result = results[c.id];
              const catalog = models[c.id];
              const revoked = !!c.revoked_at;
              return (
                <li key={c.id}>
                  <Panel as="article" tone={revoked ? "well" : "surface"} elevation={revoked ? 0 : 1}>
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex min-w-0 flex-col gap-2">
                        <h2 className="truncate font-display text-title text-text">{c.label}</h2>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {revoked ? <Tag>Revoked</Tag> : <StatusChip status="ready">Active</StatusChip>}
                          <Tag>{PROVIDER_NAME[c.provider]}</Tag>
                          <Tag>{fundingLabel(c.funding_source)}</Tag>
                          {c.key_hint && <Tag className="font-mono nums">{c.key_hint}</Tag>}
                        </div>
                      </div>
                      {!revoked && (
                        <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
                          {canEdit && (
                            <Button size="sm" variant="secondary" disabled={!!busy} onClick={() => void run(c, "test")}>
                              Test connection
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="secondary"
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
                              <Button size="sm" variant="ghost" disabled={!!busy} onClick={() => openEditor({ mode: "update", connection: c })}>
                                Update
                              </Button>
                              <Button size="sm" variant="ghost" disabled={!!busy} onClick={() => setRevoking(c)}>
                                Revoke
                              </Button>
                            </>
                          )}
                        </div>
                      )}
                    </div>

                    {busy === c.id && (
                      <p role="status" className="mt-4">
                        <StatusChip status="processing">Contacting provider…</StatusChip>
                      </p>
                    )}
                    {result && busy !== c.id && (
                      <div className="mt-4 flex flex-col gap-2">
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
                      <div className="mt-4 overflow-x-auto rounded-button border border-border">
                        {catalog.length === 0 ? (
                          <p className="p-4 text-label text-text-2">No account models returned.</p>
                        ) : (
                          <table className="w-full text-left text-label">
                            <caption className="sr-only">Models on {c.label}</caption>
                            <thead className="bg-surface-2 text-text-2">
                              <tr>
                                <th scope="col" className="px-4 py-2 font-semibold">
                                  Model
                                </th>
                                <th scope="col" className="px-4 py-2 font-semibold">
                                  Capabilities
                                </th>
                              </tr>
                            </thead>
                            <tbody>
                              {catalog.map((m) => (
                                <tr key={m.id} className="border-t border-border">
                                  <td className="px-4 py-2 font-mono text-keys text-text">{m.id}</td>
                                  <td className="px-4 py-2 text-text-2">
                                    {m.capabilities.length ? m.capabilities.join(" · ").replace(/_/g, " ") : "Needs capability review"}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        )}
                      </div>
                    )}
                  </Panel>
                </li>
              );
            })}
          </ul>
        </Surface>
      )}

      <Dialog
        open={!!editor}
        onClose={closeEditor}
        dismissOnScrim={!saving}
        title={updating ? "Update connection" : "Connect a provider"}
        body="Save it, test it, then choose a model for your agent."
      >
        <form className="flex flex-col gap-4" onSubmit={(e) => void save(e)}>
          {!updating && (
            <Select
              label="Provider"
              value={provider}
              onChange={(e) => setProvider(e.target.value as Provider)}
              options={[
                { value: "openai", label: "OpenAI" },
                { value: "anthropic", label: "Anthropic" },
              ]}
            />
          )}
          {!updating && (
            <fieldset className="flex flex-col gap-1.5">
              <legend className="mb-1.5 text-label font-medium text-text">Pay with</legend>
              <SegmentedControl
                label="Pay with"
                block
                value={funding}
                onChange={setFunding}
                options={[
                  { value: "byok", label: "Your API key" },
                  { value: "platform", label: "Ami credits" },
                ]}
              />
            </fieldset>
          )}
          <TextField label="Connection name" required maxLength={100} value={label} onChange={(e) => setLabel(e.target.value)} />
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
          <TextField
            label={updating ? "Replacement API key" : "API key"}
            type="password"
            autoComplete="off"
            spellCheck={false}
            required={!updating}
            helper={updating ? "Leave blank to keep the current key. Saved keys are never shown." : "Stored encrypted. Your provider bills you directly."}
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
          />
          )}
          {formError && <ErrorNotice title="The connection wasn't saved.">{formError}</ErrorNotice>}
          <div className="mt-2 flex flex-wrap items-center justify-end gap-3">
            <Button variant="ghost" disabled={saving} onClick={closeEditor}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving || !label.trim() || (!updating && !platform && !apiKey.trim())}>
              {saving ? "Saving…" : "Save connection"}
            </Button>
          </div>
        </form>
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
