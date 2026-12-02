// Knowledge: knowledge bases, their sources and versions, publication, agent access and a retrieval test.
import { useEffect, useRef, useState } from "react";
import { ICON_PROPS, Icon } from "../../brand/icons";
import { IlloTile, type IllustrationName } from "../../brand/illustrations";
import { Button, Dialog, EmptyState, IconButton, cn, ErrorNotice, PageHeader, Panel, Select, TextField, Toast, useToast } from "../../components/ui";
import { baseSourceCounts, bindingsByAgent, cancelIngestion, deleteBase, listAgents, listBases, listSources, retryVersion, updateBase, type KnowledgeSource } from "../api";
import { useApp } from "../app";
import { Confirm, Loading, useAsync, usePoll } from "../ui";
import { AgentAccess } from "./knowledge-access";
import { AddSourceDialog, NewBaseDialog } from "./knowledge-add";
import { ACTIVE_STATES, KIND_LABEL, SourceInspector, TextViewer, ingestion, latestVersion, publication } from "./knowledge-inspector";
import { OptionsMenu, Section, StateChip, errText, plural } from "./knowledge-shared";
import { UploadQueueList, useUploadQueue } from "../uploads";
import type { BaseTemplate } from "./templates/knowledge";

const KIND_ART: Record<KnowledgeSource["kind"], IllustrationName> = { file: "upload", url: "website", text: "text" };

export function KnowledgeScreen() {
  const { org, canEdit, go } = useApp();
  const toast = useToast();
  const notify = toast.show;

  const top = useAsync(async () => {
    const [bases, agents, counts, bindings] = await Promise.all([listBases(org.id), listAgents(org.id), baseSourceCounts(org.id), bindingsByAgent(org.id)]);
    return { bases, agents, counts, bindings };
  }, [org.id]);
  const bases = top.data?.bases ?? [];
  const agents = top.data?.agents ?? [];

  const [baseChoice, setBaseChoice] = useState("");
  const baseId = bases.some((b) => b.id === baseChoice) ? baseChoice : (bases[0]?.id ?? "");
  const base = bases.find((b) => b.id === baseId);

  const sources = useAsync(() => (baseId ? listSources(baseId) : Promise.resolve([] as KnowledgeSource[])), [baseId]);
  const list = sources.data ?? [];
  const currentBase = useRef(baseId);
  currentBase.current = baseId;

  /** Refetch without the loading state (polling, after actions). Drops answers for a base no longer shown. */
  const refreshSources = async () => {
    const id = baseId;
    if (!id) return;
    try {
      const next = await listSources(id);
      if (currentBase.current === id) sources.setData(next);
    } catch {
      /* the next poll tries again */
    }
  };
  const reading = list.filter((s) => ACTIVE_STATES.includes(latestVersion(s)?.status ?? "succeeded"));
  usePoll(() => void refreshSources(), 3000, reading.length > 0);

  // Reading runs as a chain of short server steps. If a chain stops (its worker was stopped), the
  // heartbeat goes stale: ask the server to resume it. The server claims the version, so several
  // open tabs resume it once; early or duplicate asks are refused harmlessly.
  const resumed = useRef(new Map<string, number>());
  useEffect(() => {
    const now = Date.now();
    for (const s of reading) {
      const v = latestVersion(s);
      if (!v || (v.status !== "running" && v.status !== "queued")) continue;
      const wait = v.status === "running" && v.chunk_count > 0 ? 60_000 : 200_000;
      const since = Date.parse(v.heartbeat_at ?? v.created_at);
      if (now - since < wait || now - (resumed.current.get(v.id) ?? 0) < wait) continue;
      resumed.current.set(v.id, now);
      retryVersion(org.id, v.id).catch(() => { /* not stale yet, or not an admin */ });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [list]);

  // Uploads belong to the screen, so they keep going when the "Add content" dialog closes.
  const uploads = useUploadQueue(org.id, {
    onChange: (id) => { if (id === currentBase.current) void refreshSources(); },
    onSettled: (added, failed) => notify(`${plural(added, "file")} added${failed ? `, ${failed.toLocaleString()} failed` : ""}`),
  });
  const [viewing, setViewing] = useState<KnowledgeSource | null>(null);
  const [editingBase, setEditingBase] = useState(false);
  const [filter, setFilter] = useState("");
  const [inspecting, setInspecting] = useState<string | null>(null);
  const inspected = list.find((s) => s.id === inspecting) ?? null;
  // Keep the last inspected source so the drawer can slide out after it closes.
  const lastInspected = useRef<KnowledgeSource | null>(null);
  if (inspected) lastInspected.current = inspected;
  const [adding, setAdding] = useState(false);
  const [creating, setCreating] = useState(false);
  const [removingBase, setRemovingBase] = useState(false);
  const [rowBusy, setRowBusy] = useState<string | null>(null);
  const [rowError, setRowError] = useState("");
  // The template the latest base was made from: guides "Add source" (recommended type, text template).
  const [template, setTemplate] = useState<BaseTemplate | null>(null);
  // Bumped to open the retrieval test from the add-source flow.
  const [testRequest, setTestRequest] = useState(0);

  // ?new (from the overview checklist): open the natural next step once, then drop the param.
  const wantsNew = useRef(new URLSearchParams(window.location.search).has("new"));
  useEffect(() => {
    if (!wantsNew.current || !top.data) return;
    wantsNew.current = false;
    const url = new URL(window.location.href);
    url.searchParams.delete("new");
    window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
    if (!canEdit) return;
    if (top.data.bases.length) setAdding(true);
    else setCreating(true);
  }, [top.data, canEdit]);
  const nextStep = () => go("/dashboard/deployments?new");

  const visible = list.filter((s) => s.title.toLocaleLowerCase().includes(filter.trim().toLocaleLowerCase()));
  const readyCount = list.filter((s) => latestVersion(s)?.status === "succeeded").length;
  const publishedCount = list.filter((s) => !!s.published_version_id).length;

  function chooseBase(id: string) {
    setBaseChoice(id);
    setInspecting(null);
    lastInspected.current = null;
    setFilter("");
  }

  async function rowAction(source: KnowledgeSource, kind: "cancel" | "retry") {
    setRowBusy(source.id);
    setRowError("");
    try {
      const latest = latestVersion(source);
      if (kind === "cancel") await cancelIngestion(org.id, source.id);
      else if (latest) await retryVersion(org.id, latest.id);
      await refreshSources();
      notify(kind === "cancel" ? "Reading cancelled" : "Reading again");
    } catch (e) {
      setRowError(errText(e));
    } finally {
      setRowBusy(null);
    }
  }

  const header = (
    <PageHeader
      illustration="knowledge"
      title="Business knowledge"
      hint="Facts, policies and steps your agents can cite."
      action={canEdit ? (baseId ? <Button icon={Icon.add} onClick={() => setAdding(true)}>Add content</Button> : bases.length ? undefined : top.data ? <Button icon={Icon.add} onClick={() => setCreating(true)}>Create knowledge base</Button> : undefined) : undefined}
    />
  );

  let body;
  if (top.loading && !top.data) {
    body = (
      <Loading label="Opening your knowledge…">
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-3 rounded-panel border border-border bg-surface p-3 shadow-card">
            <span className="ami-bone h-9 w-56 rounded-input" />
            <span className="ami-bone h-3 w-48" />
          </div>
          <div className="rounded-panel border border-border bg-surface p-4 shadow-card">
            <span className="ami-bone mb-4 h-3.5 w-32" />
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-3 border-t border-border py-3">
                <span className="ami-bone size-10 rounded-tile" />
                <span className="flex flex-1 flex-col gap-2">
                  <span className="ami-bone h-3" style={{ width: ["42%", "56%", "36%", "48%"][i] }} />
                  <span className="ami-bone h-2.5 w-40" />
                </span>
                <span className="ami-bone h-6 w-16 rounded-full" />
              </div>
            ))}
          </div>
        </div>
      </Loading>
    );
  } else if (top.error && !top.data) {
    body = <ErrorNotice title="Knowledge bases could not be loaded." onRetry={() => void top.reload()}>{top.error}</ErrorNotice>;
  } else if (!bases.length) {
    body = (
      <EmptyState
        illustration="knowledge"
        title="A place for what your business knows."
        body="Start with a knowledge base, then choose which agents can use it."
        action={canEdit ? { label: "Create knowledge base", icon: Icon.add, onClick: () => setCreating(true) } : undefined}
        caption={canEdit ? undefined : "Ask a workspace admin to create one."}
      />
    );
  } else {
    body = (
      <div className="flex flex-col gap-8">
        <Section aria-label="Knowledge base and sources">
          {/* Base bar */}
          <div className="flex flex-wrap items-center gap-3 rounded-panel border border-border bg-surface-2 p-2 pl-3">
            <Select label="Knowledge base" hideLabel className="w-60" value={baseId} onChange={(e) => chooseBase(e.target.value)} options={bases.map((b) => ({ value: b.id, label: b.name }))} />
            <p className="min-w-0 flex-1 truncate text-label text-text-2">{base?.description || "No description"}</p>
            {canEdit && (
              <div className="flex items-center gap-1.5">
                <Button variant="ghost" size="sm" icon={Icon.add} onClick={() => setCreating(true)}>New base</Button>
                <OptionsMenu
                  label={`Options for ${base?.name ?? "this knowledge base"}`}
                  items={[
                    { label: "Rename or edit details", icon: Icon.edit, onSelect: () => setEditingBase(true) },
                    { label: "Delete knowledge base", icon: Icon.delete, danger: true, onSelect: () => setRemovingBase(true) },
                  ]}
                />
              </div>
            )}
          </div>

          {/* Sources */}
          <Panel padding="none">
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 pt-3.5 pb-3">
              <div className="flex min-w-0 flex-col">
                <h2 className="text-h2 font-display text-text">Sources</h2>
                {list.length > 0 && (
                  <p className="nums text-caption text-text-3">
                    {[plural(list.length, "source"), `${readyCount.toLocaleString()} ready`, `${publishedCount.toLocaleString()} published`].join(" · ")}
                  </p>
                )}
              </div>
              {list.length > 0 && (
                <label className="relative w-64">
                  <span className="sr-only">Search sources</span>
                  <Icon.search {...ICON_PROPS} size={15} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-text-3" />
                  <input
                    type="search"
                    placeholder="Find a document or page"
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                    className="h-8 w-full rounded-input border border-border-strong bg-surface pr-3 pl-8.5 text-label text-text shadow-card transition-[border-color] placeholder:text-text-3 hover:border-text-3"
                  />
                </label>
              )}
            </div>

            {sources.loading && !sources.data ? (
              <div className="border-t border-border px-4 pb-4">
                <Loading label="Opening sources…">
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="flex items-center gap-3 border-b border-border py-3 last:border-b-0">
                      <span className="ami-bone size-10 rounded-tile" />
                      <span className="flex flex-1 flex-col gap-2">
                        <span className="ami-bone h-3" style={{ width: ["44%", "58%", "38%"][i] }} />
                        <span className="ami-bone h-2.5 w-40" />
                      </span>
                    </div>
                  ))}
                </Loading>
              </div>
            ) : sources.error && !sources.data ? (
              <div className="border-t border-border p-4">
                <ErrorNotice title="Sources could not be loaded." onRetry={() => void sources.reload()}>{sources.error}</ErrorNotice>
              </div>
            ) : !list.length ? (
              <div className="flex flex-col gap-3 border-t border-border p-4">
                {uploads.items.length > 0 && <UploadQueueList items={uploads.items} onClear={uploads.clear} />}
                <EmptyState
                  size="compact"
                  illustration="upload"
                  title="Start with one useful source."
                  body="A policy, a help article or a product guide. Sources stay private until you publish them."
                  action={canEdit ? { label: "Add content", icon: Icon.add, onClick: () => setAdding(true) } : undefined}
                />
              </div>
            ) : (
              <div className="flex flex-col">
                {reading.length > 0 && (
                  <div role="status" className="ami-fade-in mx-4 mb-3 flex items-center gap-2.5 rounded-tile border border-border bg-surface-2 px-3 py-2">
                    <Icon.processing {...ICON_PROPS} size={15} className="ami-icon-spin text-accent-text" />
                    <p className="text-label text-text-2">Ami is reading {plural(reading.length, "source")}. This list updates on its own.</p>
                  </div>
                )}
                {rowError && <p role="alert" className="mx-4 mb-3 text-label text-danger">{rowError}</p>}
                {uploads.items.length > 0 && <UploadQueueList className="mx-4 mb-3" items={uploads.items} onClear={uploads.clear} />}
                <ul className="ami-stagger flex flex-col border-t border-border" aria-label="Sources and ingestion">
                  {visible.map((s) => {
                    const latest = latestVersion(s);
                    const st = ingestion(latest?.status);
                    const pub = publication(s);
                    const busy = rowBusy === s.id;
                    const open = inspecting === s.id;
                    return (
                      <li
                        key={s.id}
                        aria-current={open ? "true" : undefined}
                        className={cn(
                          "group flex items-center gap-3 border-b border-border px-4 py-2.5 transition-colors last:border-b-0 hover:bg-surface-2",
                          open && "bg-surface-2",
                        )}
                      >
                        <button
                          type="button"
                          aria-haspopup="dialog"
                          aria-label={`View versions of ${s.title}`}
                          onClick={() => setInspecting(s.id)}
                          className="flex min-w-0 flex-1 items-center gap-3 rounded-tile text-left"
                        >
                          <IlloTile name={KIND_ART[s.kind]} size={40} />
                          <span className="flex min-w-0 flex-1 flex-col gap-1">
                            <span className="truncate text-row text-text">{s.title}</span>
                            <span className="flex flex-wrap items-center gap-1.5">
                              <StateChip tone={st.tone}>{st.label}</StateChip>
                              <StateChip tone={pub.tone}>{pub.label}</StateChip>
                              <span className="text-caption text-text-3">{[KIND_LABEL[s.kind], s.category].filter(Boolean).join(" · ")}</span>
                            </span>
                            {latest?.status === "failed" && latest.error && <span className="text-caption text-danger">{latest.error}</span>}
                          </span>
                          <Icon.chevronRight {...ICON_PROPS} size={15} className="shrink-0 text-text-3 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-text-2" />
                        </button>
                        <div className="flex shrink-0 items-center gap-1.5 empty:hidden">
                          {s.active_version_id && (
                            <IconButton size="sm" icon={Icon.eye} label={`View the text of ${s.title}`} onClick={() => setViewing(s)} />
                          )}
                          {canEdit && latest && ACTIVE_STATES.includes(latest.status) && (
                            <Button variant="ghost" size="sm" disabled={busy} onClick={() => void rowAction(s, "cancel")}>Cancel ingestion</Button>
                          )}
                          {canEdit && (latest?.status === "failed" || latest?.status === "cancelled") && (
                            <Button variant="secondary" size="sm" icon={Icon.retry} disabled={busy} onClick={() => void rowAction(s, "retry")}>Retry</Button>
                          )}
                        </div>
                      </li>
                    );
                  })}
                  {!visible.length && (
                    <li className="flex items-center gap-2 px-4 py-4 text-label text-text-2">
                      <Icon.search {...ICON_PROPS} size={15} className="text-text-3" />
                      No sources match "{filter}". Try a different name.
                    </li>
                  )}
                </ul>
                <p className="border-t border-border bg-surface-2 px-4 py-2.5 text-caption text-text-3">
                  Only published versions reach website visitors. Open a source to change that.
                </p>
              </div>
            )}
          </Panel>
        </Section>

        <Section aria-label="Agent access and testing">
          <AgentAccess key={agents.map((a) => a.id).join()} agents={agents} bases={bases} notify={notify} testRequest={testRequest} onNext={nextStep} />
        </Section>
      </div>
    );
  }

  const drawerSource = inspected ?? lastInspected.current;

  return (
    <>
      {header}
      {body}
      {drawerSource && (
        <SourceInspector
          open={!!inspected}
          source={drawerSource}
          onClose={() => setInspecting(null)}
          refresh={refreshSources}
          notify={notify}
          onNext={() => {
            setInspecting(null);
            nextStep();
          }}
        />
      )}
      <NewBaseDialog
        open={creating}
        org={org.id}
        onClose={() => setCreating(false)}
        onCreated={async (id, t) => {
          await top.reload();
          chooseBase(id);
          setTemplate(t);
          notify("Knowledge base created");
          // Keep going: the next step is the first source.
          setAdding(true);
        }}
      />
      {base && (
        <AddSourceDialog
          open={adding}
          org={org.id}
          baseId={base.id}
          baseName={base.name}
          live={list}
          recommended={template?.recommendedKind}
          textTemplate={template?.textTemplate}
          onClose={() => setAdding(false)}
          onQueue={(files, meta) => {
            const rejected = uploads.add(files, base.id, meta);
            if (rejected.length) notify(`${plural(rejected.length, "file")} skipped`);
          }}
          onAdded={(title) => {
            notify(`${title} queued`);
            void refreshSources();
          }}
          onTest={() => {
            setAdding(false);
            setTestRequest((n) => n + 1);
          }}
          onReview={(id) => {
            setAdding(false);
            setInspecting(id);
          }}
          onNext={() => {
            setAdding(false);
            nextStep();
          }}
        />
      )}
      <Confirm
        open={removingBase && !!base}
        tone="danger"
        title={`Delete ${base?.name ?? "this knowledge base"}?`}
        body={(() => {
          const n = base ? (top.data?.counts[base.id] ?? list.length) : 0;
          const m = base ? Object.values(top.data?.bindings ?? {}).filter((ids) => ids.includes(base.id)).length : 0;
          return `This removes its ${plural(n, "source")} and their files, and detaches it from ${plural(m, "agent")}. This can't be undone.`;
        })()}
        confirmLabel="Delete knowledge base"
        onClose={() => setRemovingBase(false)}
        onConfirm={async () => {
          if (!base) return;
          const name = base.name;
          try {
            await deleteBase(org.id, base.id);
            chooseBase(bases.find((b) => b.id !== base.id)?.id ?? "");
            await top.reload();
            notify(`${name} deleted`);
          } catch (e) {
            notify(`${name} could not be deleted. ${errText(e)}`);
          }
        }}
      />

      {viewing && (
        <TextViewer open={!!viewing} title={viewing.title} versionId={viewing.active_version_id} onClose={() => setViewing(null)} />
      )}
      {base && (
        <EditBaseDialog
          key={base.id + String(editingBase)}
          open={editingBase}
          name={base.name}
          description={base.description}
          onClose={() => setEditingBase(false)}
          onSave={async (name, description) => {
            await updateBase(base.id, name, description);
            await top.reload();
            notify("Knowledge base updated");
          }}
        />
      )}
      <Toast {...toast.props} />
    </>
  );
}

function EditBaseDialog({ open, name: initialName, description: initialDescription, onClose, onSave }: {
  open: boolean; name: string; description: string; onClose: () => void; onSave: (name: string, description: string) => Promise<void>;
}) {
  const [name, setName] = useState(initialName);
  const [description, setDescription] = useState(initialDescription);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function save() {
    if (!name.trim()) return setError("Give the knowledge base a name.");
    setBusy(true);
    setError("");
    try {
      await onSave(name.trim(), description.trim());
      onClose();
    } catch (e) {
      setError(errText(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Edit knowledge base"
      actions={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button onClick={() => void save()} disabled={busy}>{busy ? "Saving…" : "Save changes"}</Button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <TextField label="Name" required maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />
        <TextField label="Description" maxLength={500} value={description} onChange={(e) => setDescription(e.target.value)} />
        {error && <p role="alert" className="text-label text-danger">{error}</p>}
      </div>
    </Dialog>
  );
}
