// Knowledge: one source's versions, publication, download, retry/cancel/remove and replace content.
import { useEffect, useRef, useState } from "react";
import { Button, Notice, Panel, Tag } from "../../components/ui";
import {
  cancelIngestion, deleteSource, downloadVersion, retryVersion, setPublication,
  type KnowledgeSource, type KnowledgeVersion,
} from "../api";
import { useApp } from "../app";
import { Confirm, fmtBytes, fmtDate } from "../ui";
import { ReplaceContent } from "./knowledge-add";
import { StateChip, SubHeading, errText, plural, type Tone } from "./knowledge-shared";

export const KIND_LABEL = { file: "Document", url: "Website", text: "Written text" } as const;

export const ACTIVE_STATES: KnowledgeVersion["status"][] = ["queued", "running"];

export function versionsOf(s: KnowledgeSource) {
  return [...(s.versions ?? [])].sort((a, b) => b.number - a.number);
}
export const latestVersion = (s: KnowledgeSource): KnowledgeVersion | undefined => versionsOf(s)[0];

export function ingestion(status: KnowledgeVersion["status"] | undefined): { label: string; tone: Tone } {
  switch (status) {
    case "queued": return { label: "Queued", tone: "busy" };
    case "running": return { label: "Reading", tone: "busy" };
    case "succeeded": return { label: "Ready", tone: "ok" };
    case "failed": return { label: "Failed", tone: "danger" };
    case "cancelled": return { label: "Cancelled", tone: "neutral" };
    default: return { label: "No content yet", tone: "neutral" };
  }
}

/** Published when the published version is the one the business uses now. */
export function publication(s: KnowledgeSource): { label: string; tone: Tone } {
  if (!s.published_version_id) return { label: "Private", tone: "neutral" };
  if (s.published_version_id === s.active_version_id) return { label: "Published", tone: "ok" };
  const v = s.versions?.find((x) => x.id === s.published_version_id);
  return { label: v ? `Visitors see v${v.number}` : "Older version published", tone: "attention" };
}

type Pending = { kind: "publish"; version: KnowledgeVersion } | { kind: "remove" } | null;

export function SourceInspector({ source, onClose, refresh, notify }: {
  source: KnowledgeSource; onClose: () => void; refresh: () => Promise<void>; notify: (message: string) => void;
}) {
  const { org, canEdit } = useApp();
  const ref = useRef<HTMLElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState<Pending>(null);
  const versions = versionsOf(source);
  const latest = versions[0];
  const active = !!latest && ACTIVE_STATES.includes(latest.status);
  const retryable = !!latest && (latest.status === "failed" || latest.status === "cancelled");

  useEffect(() => {
    ref.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    ref.current?.focus({ preventScroll: true });
  }, [source.id]);

  async function run(work: () => Promise<unknown>, message: string) {
    setBusy(true);
    setError("");
    try {
      await work();
      await refresh();
      notify(message);
    } catch (e) {
      setError(errText(e));
    } finally {
      setBusy(false);
    }
  }

  async function download(v: KnowledgeVersion) {
    if (!v.storage_path) return;
    setError("");
    try {
      const url = await downloadVersion(v.storage_path);
      // Signed Storage URLs accept ?download= to send the file as an attachment.
      const sep = url.includes("?") ? "&" : "?";
      window.location.assign(`${url}${sep}download=${encodeURIComponent(v.filename ?? source.title)}`);
    } catch (e) {
      setError(errText(e));
    }
  }

  const meta = [KIND_LABEL[source.kind], source.category, source.application].filter(Boolean).join(" · ");

  return (
    <Panel
      ref={ref}
      tabIndex={-1}
      aria-label={`Source ${source.title}`}
      eyebrow="Source"
      title={source.title}
      actions={<Button variant="ghost" size="sm" onClick={onClose}>Close source</Button>}
      className="focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
    >
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-1">
          <p className="text-label text-text-2">{meta}</p>
          {source.page_url && <p className="truncate font-mono text-caption text-text-3">{source.page_url}</p>}
        </div>
        <Notice tone="info">Publish only what every website visitor may see. New versions stay private.</Notice>

        {canEdit && (
          <div className="flex flex-wrap items-center gap-3">
            {active && <Button variant="secondary" size="sm" disabled={busy} onClick={() => void run(() => cancelIngestion(org.id, source.id), "Reading cancelled")}>Cancel ingestion</Button>}
            {retryable && latest && <Button variant="secondary" size="sm" disabled={busy} onClick={() => void run(() => retryVersion(org.id, latest.id), "Reading again")}>Retry</Button>}
            <Button variant="ghost" size="sm" disabled={busy} onClick={() => setPending({ kind: "remove" })}>Remove source</Button>
          </div>
        )}
        {error && <p role="alert" className="text-label text-danger">{error}</p>}

        <div className="flex flex-col gap-3">
          <SubHeading>Versions</SubHeading>
          <ol className="flex flex-col" aria-label="Versions">
            {versions.map((v) => {
              const st = ingestion(v.status);
              const isActive = source.active_version_id === v.id;
              const isPublished = source.published_version_id === v.id;
              return (
                <li key={v.id} className="flex flex-col gap-2 border-b border-border py-4 last:border-b-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-row text-text">Version {v.number}</span>
                    <StateChip tone={st.tone}>{st.label}</StateChip>
                    {isActive && <Tag>Active for business</Tag>}
                    <StateChip tone={isPublished ? "ok" : "neutral"}>{isPublished ? "Published" : "Private"}</StateChip>
                  </div>
                  <p className="nums text-caption text-text-3">
                    {[
                      fmtDate(v.created_at),
                      plural(v.chunk_count, "passage"),
                      v.filename && `${v.filename}${v.byte_size ? ` · ${fmtBytes(v.byte_size)}` : ""}`,
                      v.source_url && `${v.source_url}${v.max_pages ? ` · up to ${v.max_pages} pages` : ""}`,
                    ].filter(Boolean).join(" · ")}
                  </p>
                  {v.error && <p role="alert" className="text-label text-danger">{v.error}</p>}
                  <div className="flex flex-wrap items-center gap-3">
                    {v.storage_path && <Button variant="ghost" size="sm" onClick={() => void download(v)}>Download original</Button>}
                    {canEdit && isPublished && (
                      <Button variant="secondary" size="sm" disabled={busy} onClick={() => void run(() => setPublication(source.id, v.id, false), "Visitor access removed")}>Unpublish</Button>
                    )}
                    {canEdit && isActive && !isPublished && v.status === "succeeded" && (
                      <Button size="sm" disabled={busy} onClick={() => setPending({ kind: "publish", version: v })}>Publish v{v.number}</Button>
                    )}
                  </div>
                </li>
              );
            })}
            {!versions.length && <li className="py-3 text-label text-text-2">No versions yet.</li>}
          </ol>
        </div>

        {canEdit && <ReplaceContent org={org.id} source={source} onDone={(m, ok) => { if (ok) { notify(m); void refresh(); } else setError(m); }} />}
      </div>

      <Confirm
        open={pending?.kind === "publish"}
        title="Publish for all website visitors?"
        body={pending?.kind === "publish" ? `${source.title}, version ${pending.version.number}. Check it holds only visitor-safe information.` : undefined}
        confirmLabel="Publish visitor-safe version"
        onClose={() => setPending(null)}
        onConfirm={async () => {
          if (pending?.kind === "publish") await run(() => setPublication(source.id, pending.version.id, true), "Published for website visitors");
        }}
      />
      <Confirm
        open={pending?.kind === "remove"}
        title="Remove this source?"
        body={`${source.title}: its knowledge and visitor publication are removed.`}
        confirmLabel="Remove source"
        onClose={() => setPending(null)}
        onConfirm={async () => {
          setBusy(true);
          try {
            await deleteSource(org.id, source.id);
            notify("Source removed");
            onClose();
            await refresh();
          } catch (e) {
            setError(errText(e));
          } finally {
            setBusy(false);
          }
        }}
      />
    </Panel>
  );
}
