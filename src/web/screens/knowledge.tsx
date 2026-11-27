// Knowledge: knowledge bases, their sources and versions, publication, agent access and a retrieval test.
import { useRef, useState, type FormEvent } from "react";
import { AmiSprite, MOMENT_POSE } from "../../brand";
import { ICON_PROPS, Icon, docIcon, type IconComponent } from "../../brand/icons";
import { Button, Dialog, EmptyState, cn, ErrorNotice, PageHeader, Panel, Select, TextField, Toast, useToast } from "../../components/ui";
import { cancelIngestion, createBase, deleteBase, listAgents, listBases, listSources, retryVersion, type KnowledgeSource } from "../api";
import { useApp } from "../app";
import { Confirm, Loading, useAsync, usePoll } from "../ui";
import { AgentAccess } from "./knowledge-access";
import { AddSourceDialog } from "./knowledge-add";
import { ACTIVE_STATES, KIND_LABEL, SourceInspector, ingestion, latestVersion, publication } from "./knowledge-inspector";
import { Section, StateChip, errText, plural } from "./knowledge-shared";

function sourceIcon(s: KnowledgeSource): IconComponent {
  if (s.kind === "file") return docIcon(latestVersion(s)?.filename ?? s.title);
  return s.kind === "url" ? Icon.source : Icon.document;
}

export function KnowledgeScreen() {
  const { org, canEdit } = useApp();
  const toast = useToast();
  const notify = toast.show;

  const top = useAsync(async () => {
    const [bases, agents] = await Promise.all([listBases(org.id), listAgents(org.id)]);
    return { bases, agents };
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

  /** Refetch without the loading moment (polling, after actions). Drops answers for a base no longer shown. */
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

  const [filter, setFilter] = useState("");
  const [inspecting, setInspecting] = useState<string | null>(null);
  const inspected = list.find((s) => s.id === inspecting) ?? null;
  const [adding, setAdding] = useState(false);
  const [creating, setCreating] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [removingBase, setRemovingBase] = useState(false);
  const [rowBusy, setRowBusy] = useState<string | null>(null);
  const [rowError, setRowError] = useState("");

  const visible = list.filter((s) => s.title.toLocaleLowerCase().includes(filter.trim().toLocaleLowerCase()));

  function chooseBase(id: string) {
    setBaseChoice(id);
    setInspecting(null);
    setFilter("");
    setOptionsOpen(false);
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
      title="Business knowledge"
      hint="Facts, policies and steps your agents can cite."
      action={canEdit && baseId ? <Button icon={Icon.add} onClick={() => setAdding(true)}>Add source</Button> : undefined}
    />
  );

  let body;
  if (top.loading && !top.data) body = <Loading label="Opening your knowledge…" />;
  else if (top.error && !top.data) {
    body = <ErrorNotice title="Knowledge bases could not be loaded." onRetry={() => void top.reload()}>{top.error}</ErrorNotice>;
  } else if (!bases.length) {
    body = (
      <Section>
        <EmptyState
          title="A place for what your business knows."
          body="Start with a knowledge base, then choose which agents can use it."
          action={canEdit ? { label: "Create knowledge base", icon: Icon.add, onClick: () => setCreating(true) } : undefined}
          caption={canEdit ? undefined : "Ask a workspace admin to create one."}
        />
      </Section>
    );
  } else {
    body = (
      <div className="flex flex-col gap-8">
        <Section aria-label="Knowledge base and sources">
          {/* Base bar */}
          <Panel padding="md">
            <div className="flex flex-wrap items-end gap-4">
              <Select label="Knowledge base" className="w-64" value={baseId} onChange={(e) => chooseBase(e.target.value)} options={bases.map((b) => ({ value: b.id, label: b.name }))} />
              <p className="min-w-0 flex-1 pb-3 text-label text-text-2">{base?.description || `${plural(list.length, "source")} in this base`}</p>
              {canEdit && (
                <div className="flex items-center gap-2">
                  <Button variant="secondary" size="sm" icon={Icon.add} onClick={() => setCreating(true)}>New knowledge base</Button>
                  <Button variant="ghost" size="sm" aria-expanded={optionsOpen} onClick={() => setOptionsOpen((o) => !o)}>Base options</Button>
                </div>
              )}
            </div>
            {canEdit && optionsOpen && (
              <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-border pt-4">
                <Button variant="secondary" size="sm" icon={Icon.delete} onClick={() => setRemovingBase(true)}>Remove this knowledge base</Button>
                <span className="text-caption text-text-3">Removes every source in it.</span>
              </div>
            )}
          </Panel>

          {/* Sources */}
          <Panel
            title={<>Sources <span className="font-mono text-label text-text-3">{list.length}</span></>}
            actions={list.length > 0 ? (
              <TextField label="Search sources" type="search" placeholder="Find a document or page" className="w-64" value={filter} onChange={(e) => setFilter(e.target.value)} />
            ) : undefined}
          >
            {sources.loading && !sources.data ? (
              <Loading label="Opening sources…" />
            ) : sources.error && !sources.data ? (
              <ErrorNotice title="Sources could not be loaded." onRetry={() => void sources.reload()}>{sources.error}</ErrorNotice>
            ) : !list.length ? (
              <EmptyState
                title="Start with one useful source."
                body="A policy, a help article or a product guide. Sources stay private until you publish them."
                action={canEdit ? { label: "Add your first source", icon: Icon.add, onClick: () => setAdding(true) } : undefined}
                scale={4}
              />
            ) : (
              <div className="flex flex-col gap-4">
                {reading.length > 0 && (
                  <div role="status" className="flex items-center gap-3 rounded-button bg-surface-2 px-4 py-2">
                    <AmiSprite pose={MOMENT_POSE.processing} scale={2} label="Ami reading" />
                    <p className="text-label text-text-2">Ami is reading {plural(reading.length, "source")}. This list updates on its own.</p>
                  </div>
                )}
                {rowError && <p role="alert" className="text-label text-danger">{rowError}</p>}
                <ul className="flex flex-col" aria-label="Sources and ingestion">
                  {visible.map((s) => {
                    const latest = latestVersion(s);
                    const st = ingestion(latest?.status);
                    const pub = publication(s);
                    const SrcIcon = sourceIcon(s);
                    const busy = rowBusy === s.id;
                    return (
                      <li key={s.id} aria-current={inspecting === s.id ? "true" : undefined} className={cn("flex min-h-14 items-start gap-3 border-b border-border py-3 last:border-b-0", inspecting === s.id && "-mx-2 rounded-button bg-surface-2 px-2")}>
                        <SrcIcon {...ICON_PROPS} className="mt-0.5 shrink-0 text-text-2" />
                        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                          <p className="truncate text-row text-text">{s.title}</p>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-caption text-text-3">{[KIND_LABEL[s.kind], s.category].filter(Boolean).join(" · ")}</span>
                            <StateChip tone={st.tone}>{st.label}</StateChip>
                            <StateChip tone={pub.tone}>{pub.label}</StateChip>
                          </div>
                          {latest?.status === "failed" && latest.error && <p className="text-caption text-danger">{latest.error}</p>}
                        </div>
                        <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
                          <Button variant="ghost" size="sm" aria-expanded={inspecting === s.id} onClick={() => setInspecting(inspecting === s.id ? null : s.id)}>View versions</Button>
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
                  {!visible.length && <li className="py-4 text-label text-text-2">No sources match "{filter}". Try a different name.</li>}
                </ul>
                <p className="text-caption text-text-3">Only published versions reach website visitors. Open a source to change that.</p>
              </div>
            )}
          </Panel>

          {inspected && (
            <SourceInspector key={inspected.id} source={inspected} onClose={() => setInspecting(null)} refresh={refreshSources} notify={notify} />
          )}
        </Section>

        <Section aria-label="Agent access and testing">
          <AgentAccess key={agents.map((a) => a.id).join()} agents={agents} bases={bases} notify={notify} />
        </Section>
      </div>
    );
  }

  return (
    <>
      {header}
      {body}
      <NewBaseDialog
        open={creating}
        onClose={() => setCreating(false)}
        onCreated={async (id) => {
          await top.reload();
          chooseBase(id);
          notify("Knowledge base created");
        }}
      />
      {base && (
        <AddSourceDialog
          open={adding}
          org={org.id}
          baseId={base.id}
          baseName={base.name}
          onClose={() => setAdding(false)}
          onAdded={(title) => {
            notify(`${title} queued`);
            void refreshSources();
          }}
        />
      )}
      <Confirm
        open={removingBase && !!base}
        title={`Remove ${base?.name ?? "this base"}?`}
        body="Every source in it, its visitor publications and agent access go with it."
        confirmLabel="Remove knowledge base"
        onClose={() => setRemovingBase(false)}
        onConfirm={async () => {
          if (!base) return;
          try {
            await deleteBase(org.id, base.id);
            chooseBase("");
            await top.reload();
            notify("Knowledge base removed");
          } catch (e) {
            notify(errText(e));
          }
        }}
      />
      <Toast {...toast.props} />
    </>
  );
}

function NewBaseDialog({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (id: string) => Promise<void> }) {
  const { org } = useApp();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const close = () => {
    if (busy) return;
    setName(""); setDescription(""); setError("");
    onClose();
  };
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const b = await createBase(org.id, name.trim(), description.trim());
      setName(""); setDescription("");
      onClose();
      await onCreated(b.id);
    } catch (err) {
      setError(errText(err));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog open={open} onClose={close} title="New knowledge base" body="Group related sources, then share them with the agents that need them.">
      <form className="flex flex-col gap-4" onSubmit={(e) => void submit(e)}>
        <TextField label="Name" placeholder="Customer support" required maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />
        <TextField label="Description" placeholder="What belongs in this base?" maxLength={1000} value={description} onChange={(e) => setDescription(e.target.value)} />
        {error && <p role="alert" className="text-label text-danger">{error}</p>}
        <div className="mt-2 flex flex-wrap items-center justify-end gap-3">
          <Button variant="ghost" disabled={busy} onClick={close}>Cancel</Button>
          <Button type="submit" disabled={busy || !name.trim()}>{busy ? "Creating…" : "Create knowledge base"}</Button>
        </div>
      </form>
    </Dialog>
  );
}
