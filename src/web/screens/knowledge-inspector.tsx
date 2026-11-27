// Knowledge: one source's versions, publication, download, retry/cancel/remove and replace content,
// in a side drawer.
import { useEffect, useState } from "react";
import { ICON_PROPS, Icon } from "../../brand/icons";
import { Illustration } from "../../brand/illustrations";
import { Button, Dialog, Notice, Tag, cn } from "../../components/ui";
import {
  cancelIngestion, deleteSource, downloadVersion, retryVersion, setPublication, viewVersion,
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

/** Readable view of a version's extracted text, with its page, slide or section headers. */
export function TextViewer({ open, title, versionId, onClose }: { open: boolean; title: string; versionId: string | null; onClose: () => void }) {
  const { org } = useApp();
  const [state, setState] = useState<{ text: string; truncated: boolean; count: number } | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!open || !versionId) return;
    let live = true;
    setState(null);
    setError("");
    viewVersion(org.id, versionId)
      .then((r) => live && setState({ text: r.text, truncated: r.truncated, count: r.chunk_count }))
      .catch((e) => live && setError(errText(e)));
    return () => { live = false; };
  }, [open, versionId, org.id]);
  const blocks = (state?.text ?? "").split(/\n(?=## )/);
  return (
    <Dialog open={open} onClose={onClose} size="lg" title={title} body={state ? `${plural(state.count, "passage")} as Ami reads them.` : "The text Ami extracted."}>
      <div className="ami-scroll flex max-h-[60vh] flex-col gap-4 overflow-y-auto rounded-tile border border-border bg-surface-2 p-4">
        {error ? (
          <p role="alert" className="text-label text-danger">{error}</p>
        ) : !state ? (
          <p className="flex items-center gap-2 text-label text-text-2"><Icon.processing {...ICON_PROPS} size={15} className="ami-icon-spin" />Opening the text…</p>
        ) : !state.text.trim() ? (
          <p className="text-label text-text-2">No text yet. It appears once Ami has read this version.</p>
        ) : (
          blocks.map((b, i) => {
            const m = /^## (.*)\n\n?/.exec(b);
            return (
              <section key={i} className="flex flex-col gap-1.5">
                {m && <h3 className="text-caption font-medium text-text-3">{m[1]}</h3>}
                <p className="whitespace-pre-wrap break-words text-label text-text">{m ? b.slice(m[0].length) : b}</p>
              </section>
            );
          })
        )}
        {state?.truncated && <Notice tone="info">Showing the first 200,000 characters.</Notice>}
      </div>
    </Dialog>
  );
}

type Pending = { kind: "publish"; version: KnowledgeVersion } | { kind: "remove" } | null;

/** Side drawer for one source. Stays mounted while closing so the slide-out can play. */
export function SourceInspector({ open, source, onClose, refresh, notify, onNext }: {
  open: boolean; source: KnowledgeSource; onClose: () => void; refresh: () => Promise<void>; notify: (message: string) => void;
  /** The flow's next stage after publishing (install on a website). */
  onNext: () => void;
}) {
  const { org, canEdit } = useApp();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState<Pending>(null);
  const [justPublished, setJustPublished] = useState(false);
  const [viewing, setViewing] = useState<KnowledgeVersion | null>(null);
  const versions = versionsOf(source);
  const latest = versions[0];
  const active = !!latest && ACTIVE_STATES.includes(latest.status);
  const retryable = !!latest && (latest.status === "failed" || latest.status === "cancelled");

  // A different source starts clean.
  useEffect(() => {
    setBusy(false);
    setError("");
    setPending(null);
    setJustPublished(false);
  }, [source.id]);

  async function run(work: () => Promise<unknown>, message: string): Promise<boolean> {
    setBusy(true);
    setError("");
    try {
      await work();
      await refresh();
      notify(message);
      return true;
    } catch (e) {
      setError(errText(e));
      return false;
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
  const pub = publication(source);

  return (
    <>
      <Dialog
        open={open}
        onClose={onClose}
        size="drawer"
        title={source.title}
        body={
          <span className="flex flex-col gap-2 pt-0.5">
            <span className="flex flex-wrap items-center gap-1.5">
              <StateChip tone={ingestion(latest?.status).tone}>{ingestion(latest?.status).label}</StateChip>
              <StateChip tone={pub.tone}>{pub.label}</StateChip>
              {meta && <span className="text-caption text-text-3">{meta}</span>}
            </span>
            {source.page_url && <span className="block truncate font-mono text-caption text-text-3">{source.page_url}</span>}
          </span>
        }
      >
        <div className="flex flex-col gap-5">
          {justPublished && source.published_version_id ? (
            <div role="status" className="ami-page-in flex items-center gap-3 rounded-panel border border-border bg-accent-wash py-2 pr-3 pl-2">
              <Illustration name="success" size={72} />
              <div className="flex min-w-0 flex-1 flex-col">
                <p className="text-label font-medium text-text">Published for website visitors</p>
                <p className="text-caption text-text-2">Next, put your agent on your website.</p>
              </div>
              <Button size="sm" onClick={onNext}>
                Next step
                <Icon.next {...ICON_PROPS} size={14} />
              </Button>
            </div>
          ) : (
            <Notice tone="info">Publish only what every website visitor may see. New versions stay private.</Notice>
          )}

          {canEdit && (
            <div className="flex flex-wrap items-center gap-2">
              {active && (
                <Button variant="secondary" size="sm" icon={Icon.stop} disabled={busy} onClick={() => void run(() => cancelIngestion(org.id, source.id), "Reading cancelled")}>
                  Cancel ingestion
                </Button>
              )}
              {retryable && latest && (
                <Button variant="secondary" size="sm" icon={Icon.retry} disabled={busy} onClick={() => void run(() => retryVersion(org.id, latest.id), "Reading again")}>
                  Retry
                </Button>
              )}
              <Button variant="ghost" size="sm" icon={Icon.delete} className="ml-auto hover:text-danger" disabled={busy} onClick={() => setPending({ kind: "remove" })}>
                Remove source
              </Button>
            </div>
          )}
          {error && <p role="alert" className="text-label text-danger">{error}</p>}

          <div className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between">
              <SubHeading>Versions</SubHeading>
              <span className="nums text-caption text-text-3">{plural(versions.length, "version")}</span>
            </div>
            <ol className="ami-stagger flex flex-col gap-2" aria-label="Versions">
              {versions.map((v) => {
                const st = ingestion(v.status);
                const isActive = source.active_version_id === v.id;
                const isPublished = source.published_version_id === v.id;
                const details = [
                  fmtDate(v.created_at),
                  plural(v.chunk_count, "passage"),
                  v.filename && `${v.filename}${v.byte_size ? ` · ${fmtBytes(v.byte_size)}` : ""}`,
                  v.source_url && `${v.source_url}${v.max_pages ? ` · up to ${v.max_pages} pages` : ""}`,
                ].filter(Boolean).join(" · ");
                const actions = v.status === "succeeded" || v.storage_path || (canEdit && isPublished);
                return (
                  <li
                    key={v.id}
                    className={cn(
                      "flex flex-col gap-2 rounded-panel border bg-surface p-3.5",
                      isActive ? "border-border-strong shadow-card" : "border-border",
                    )}
                  >
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="mr-1 text-row text-text">Version {v.number}</span>
                      <StateChip tone={st.tone}>{st.label}</StateChip>
                      {isActive && <Tag>Active for business</Tag>}
                      <StateChip tone={isPublished ? "ok" : "neutral"}>{isPublished ? "Published" : "Private"}</StateChip>
                    </div>
                    <p className="nums break-words text-caption text-text-3">{details}</p>
                    {v.error && <p role="alert" className="text-label text-danger">{v.error}</p>}
                    {actions && (
                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        {canEdit && isActive && !isPublished && v.status === "succeeded" && (
                          <Button size="sm" disabled={busy} onClick={() => setPending({ kind: "publish", version: v })}>
                            Publish v{v.number}
                          </Button>
                        )}
                        {canEdit && isPublished && (
                          <Button variant="secondary" size="sm" disabled={busy} onClick={() => void run(() => setPublication(source.id, v.id, false), "Visitor access removed")}>
                            Unpublish
                          </Button>
                        )}
                        {v.status === "succeeded" && (
                          <Button variant="ghost" size="sm" icon={Icon.eye} onClick={() => setViewing(v)}>
                            View text
                          </Button>
                        )}
                        {v.storage_path && (
                          <Button variant="ghost" size="sm" icon={Icon.drop} onClick={() => void download(v)}>
                            Download original
                          </Button>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
              {!versions.length && (
                <li className="flex items-center gap-2 rounded-panel border border-dashed border-border-strong px-3.5 py-3 text-label text-text-2">
                  <Icon.info {...ICON_PROPS} size={15} className="text-text-3" />
                  No versions yet.
                </li>
              )}
            </ol>
          </div>

          {canEdit && <ReplaceContent org={org.id} source={source} onDone={(m, ok) => { if (ok) { notify(m); void refresh(); } else setError(m); }} />}
        </div>
      </Dialog>

      <TextViewer open={!!viewing} title={`${source.title} · version ${viewing?.number ?? ""}`} versionId={viewing?.id ?? null} onClose={() => setViewing(null)} />
      <Confirm
        open={pending?.kind === "publish"}
        tone="default"
        title="Publish for all website visitors?"
        body={pending?.kind === "publish" ? `${source.title}, version ${pending.version.number}. Check it holds only visitor-safe information.` : undefined}
        confirmLabel="Publish visitor-safe version"
        onClose={() => setPending(null)}
        onConfirm={async () => {
          if (pending?.kind === "publish" && (await run(() => setPublication(source.id, pending.version.id, true), "Published for website visitors"))) setJustPublished(true);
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
    </>
  );
}
