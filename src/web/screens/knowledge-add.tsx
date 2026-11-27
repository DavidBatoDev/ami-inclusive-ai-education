// Knowledge: guided, template-assisted flows.
//   NewBaseDialog   – template gallery → details (split: form + preview)
//   AddSourceDialog – type (illustrated cards) → details (upload / website / text, each assisted) → reading progress
//                     with next steps (test retrieval, review & publish)
//   ReplaceContent  – a new private version inside the source drawer
import { useEffect, useId, useRef, useState, type DragEvent, type FormEvent, type ReactNode } from "react";
import { ICON_PROPS, Icon, docIcon } from "../../brand/icons";
import { Illustration, IlloTile, type IllustrationName } from "../../brand/illustrations";
import { AmiMascot } from "../../brand/mascot/AmiMascot";
import { Button, Dialog, DialogFooter, OptionCard, SegmentedControl, TextField, cn } from "../../components/ui";
import { addSource, createBase, type Category, type KnowledgeSource, type SourceInput, type SourceKind } from "../api";
import { fmtBytes } from "../ui";
import { ACTIVE_STATES, ingestion, latestVersion } from "./knowledge-inspector";
import { StateChip, errText, plural } from "./knowledge-shared";
import { BASE_NAME_IDEAS, BASE_TEMPLATES, CATEGORY_CHOICES, TEXT_TEMPLATES, URL_PATHS, type BaseTemplate } from "./templates/knowledge";

import { ACCEPT, checkFile } from "../uploads";

export { checkFile };
const MAX_TEXT = 500_000;
const MAX_FILES = 50;

export const CATEGORY_OPTIONS = [
  { value: "domain", label: "Domain: business facts and policies" },
  { value: "interface", label: "Interface: page and control guidance" },
  { value: "procedural", label: "Procedural: steps and checks" },
];


function pagesError(n: number) {
  return Number.isInteger(n) && n >= 1 && n <= 30 ? "" : "Enter a whole number from 1 to 30.";
}

const httpUrl = (v: string): URL | null => {
  try {
    const u = new URL(v.trim());
    return u.protocol === "http:" || u.protocol === "https:" ? u : null;
  } catch {
    return null;
  }
};

const words = (s: string) => (s.trim() ? s.trim().split(/\s+/).length : 0);

// ---- small building blocks -------------------------------------------------------------------------

/** Progress stepper for multi-step dialogs. */
export function Stepper({ steps, current }: { steps: string[]; current: number }) {
  return (
    <ol className="flex items-center gap-2" aria-label="Progress">
      {steps.map((label, i) => {
        const done = i < current;
        const on = i === current;
        return (
          <li key={label} className="flex items-center gap-2" aria-current={on ? "step" : undefined}>
            {i > 0 && <span aria-hidden="true" className={cn("h-px w-6 transition-colors duration-300", done || on ? "bg-accent" : "bg-border-strong")} />}
            <span
              className={cn(
                "grid size-5 place-items-center rounded-full text-caption font-semibold transition-colors duration-300",
                done ? "bg-accent text-paper" : on ? "bg-inverse text-inverse-text" : "border border-border-strong text-text-3",
              )}
            >
              {done ? <Icon.check {...ICON_PROPS} size={11} strokeWidth={3} /> : i + 1}
            </span>
            <span className={cn("text-caption", on ? "font-medium text-text" : "text-text-3")}>{label}</span>
          </li>
        );
      })}
    </ol>
  );
}

/** A suggestion chip that inserts or applies something. */
export function SuggestChip({ children, onClick, active, icon = Icon.add }: { children: ReactNode; onClick: () => void; active?: boolean; icon?: typeof Icon.add }) {
  const Glyph = icon;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex h-7 items-center gap-1 rounded-pill border px-2.5 text-caption font-medium transition-[background-color,border-color,color,transform] duration-150 active:scale-95",
        active
          ? "border-accent bg-accent-wash text-accent-text"
          : "border-border bg-surface text-text-2 hover:border-accent hover:bg-accent-wash hover:text-accent-text",
      )}
    >
      <Glyph {...ICON_PROPS} size={12} strokeWidth={2.25} />
      {children}
    </button>
  );
}

/** Quiet label above a field group. */
function GroupLabel({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <p className="text-caption font-medium text-text-3">{children}</p>
      {aside}
    </div>
  );
}

/** Optional metadata disclosure. */
function Disclosure({ summary, hint, children }: { summary: string; hint?: string; children: ReactNode }) {
  return (
    <details className="group rounded-panel border border-border bg-surface">
      <summary className="flex h-10 cursor-pointer list-none items-center gap-2 rounded-panel px-3.5 text-label font-medium text-text transition-colors hover:bg-surface-2 [&::-webkit-details-marker]:hidden">
        <Icon.chevronRight {...ICON_PROPS} size={15} className="text-text-3 transition-transform duration-200 group-open:rotate-90" />
        {summary}
        {hint && <span className="font-normal text-text-3">· {hint}</span>}
      </summary>
      <div className="ami-expand flex flex-col gap-3 border-t border-border px-3.5 pt-3 pb-3.5">{children}</div>
    </details>
  );
}

/** Focus the first field of a step when it appears. */
function useStepFocus(step: string) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current?.querySelector<HTMLElement>("[data-autofocus], input:not([type=hidden]):not([type=file]), textarea, button");
    el?.focus({ preventScroll: true });
  }, [step]);
  return ref;
}

/** The right-hand column of a split dialog. */
function Aside({ children, className }: { children: ReactNode; className?: string }) {
  return <aside className={cn("flex flex-col gap-3 rounded-panel border border-border bg-surface-2 p-4", className)}>{children}</aside>;
}

// ---- files -----------------------------------------------------------------------------------------

/**
 * Single-file well (used by "replace content"): a compact row with the file button (keyboard path)
 * and drag-and-drop.
 */
export function DocumentWell({ file, error, disabled, onFile }: { file: File | null; error: string; disabled?: boolean; onFile: (f: File | null) => void; compact?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const hint = useId();
  const take = (list: FileList | null) => onFile(list?.[0] ?? null);
  const FileIcon = file ? docIcon(file.name) : Icon.upload;
  return (
    <div
      onDragOver={(e: DragEvent) => {
        if (!Array.from(e.dataTransfer.types).includes("Files")) return;
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e: DragEvent) => {
        e.preventDefault();
        setOver(false);
        if (!disabled) take(e.dataTransfer.files);
      }}
      className={cn(
        "flex items-center gap-3 rounded-panel border border-dashed px-4 py-3 transition-colors duration-200",
        over ? "border-accent bg-accent-wash" : error ? "border-danger bg-danger-wash" : file ? "border-border-strong bg-surface" : "border-border-strong bg-surface-2",
      )}
    >
      <span className="grid size-9 shrink-0 place-items-center rounded-tile border border-border bg-surface text-text-2">
        <FileIcon {...ICON_PROPS} size={17} className={over ? "text-accent-text" : undefined} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="truncate text-row text-text">{file ? file.name : over ? "Let go to add it" : "Drop a document here"}</p>
        <p id={hint} className={cn("text-caption", error ? "text-danger" : "text-text-3")} role={error ? "alert" : undefined}>
          {error || (file ? <span className="nums">{fmtBytes(file.size)}</span> : "PDF, DOCX, PPTX, Markdown or text · up to 25 MB")}
        </p>
      </div>
      <Button variant="secondary" size="sm" disabled={disabled} aria-describedby={hint} onClick={() => input.current?.click()}>
        {file ? "Choose another" : "Choose a file"}
      </Button>
      <input
        ref={input}
        type="file"
        accept={ACCEPT}
        tabIndex={-1}
        aria-hidden="true"
        className="hidden"
        onChange={(e) => {
          take(e.currentTarget.files);
          e.currentTarget.value = "";
        }}
      />
    </div>
  );
}

/** Big drop zone for several documents, with file chips (type, size, remove). */
function FileDrop({ files, rejected, disabled, onAdd, onRemove }: {
  files: File[]; rejected: string[]; disabled?: boolean; onAdd: (list: File[]) => void; onRemove: (index: number) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const hint = useId();
  return (
    <div className="flex flex-col gap-2.5">
      <div
        onDragOver={(e: DragEvent) => {
          if (!Array.from(e.dataTransfer.types).includes("Files")) return;
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e: DragEvent) => {
          e.preventDefault();
          setOver(false);
          if (!disabled) onAdd(Array.from(e.dataTransfer.files));
        }}
        className={cn(
          "flex flex-col items-center gap-1.5 rounded-panel border-[1.5px] border-dashed px-6 text-center transition-[background-color,border-color,padding] duration-200",
          files.length ? "py-4" : "py-7",
          over ? "border-accent bg-accent-wash" : "border-border-strong bg-surface-2 hover:border-text-3",
        )}
      >
        <Illustration name="upload" size={files.length ? 88 : 132} className={cn("transition-transform duration-300", over && "-translate-y-1 scale-105")} />
        <p className="text-row text-text">{over ? "Let go to add them" : "Drag documents here"}</p>
        <p id={hint} className="text-caption text-text-3">PDF, DOCX, PPTX, Markdown or text · up to 25 MB each · several at once</p>
        <Button variant="secondary" size="sm" icon={Icon.upload} className="mt-1.5" disabled={disabled} aria-describedby={hint} onClick={() => input.current?.click()} data-autofocus>
          Browse files
        </Button>
        <input
          ref={input}
          type="file"
          multiple
          accept={ACCEPT}
          tabIndex={-1}
          aria-hidden="true"
          className="hidden"
          onChange={(e) => {
            onAdd(Array.from(e.currentTarget.files ?? []));
            e.currentTarget.value = "";
          }}
        />
      </div>
      {files.length > 0 && (
        <ul className="ami-stagger flex flex-col gap-1.5" aria-label="Chosen documents">
          {files.map((f, i) => {
            const FileIcon = docIcon(f.name);
            const ext = f.name.split(".").pop()?.toUpperCase() ?? "";
            return (
              <li key={`${f.name}-${f.size}-${i}`} className="flex items-center gap-3 rounded-tile border border-border bg-surface py-1.5 pr-1.5 pl-2 shadow-card">
                <span className="grid size-8 shrink-0 place-items-center rounded-md bg-accent-wash text-accent-text">
                  <FileIcon {...ICON_PROPS} size={16} />
                </span>
                <span className="min-w-0 flex-1 truncate text-label text-text">{f.name}</span>
                <span className="shrink-0 rounded-pill bg-surface-2 px-1.5 text-caption font-medium text-text-3">{ext}</span>
                <span className="nums w-16 shrink-0 text-right text-caption text-text-3">{fmtBytes(f.size)}</span>
                <button
                  type="button"
                  aria-label={`Remove ${f.name}`}
                  disabled={disabled}
                  onClick={() => onRemove(i)}
                  className="grid size-7 place-items-center rounded-md text-text-3 transition-colors hover:bg-danger-wash hover:text-danger"
                >
                  <Icon.close {...ICON_PROPS} size={14} />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {rejected.length > 0 && (
        <p role="alert" className="text-caption text-danger">
          {rejected.map((r) => <span key={r} className="block">{r}</span>)}
        </p>
      )}
    </div>
  );
}

// ---- New knowledge base ------------------------------------------------------------------------------

/** Template gallery → details (form + preview). Hands the new base id and chosen template to the screen. */
export function NewBaseDialog({ open, org, onClose, onCreated }: {
  open: boolean; org: string; onClose: () => void; onCreated: (id: string, template: BaseTemplate | null) => Promise<void>;
}) {
  const [step, setStep] = useState<"template" | "details">("template");
  const [template, setTemplate] = useState<BaseTemplate | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const stepRef = useStepFocus(step);

  const reset = () => {
    setStep("template"); setTemplate(null); setName(""); setDescription(""); setError("");
  };
  const close = () => {
    if (busy) return;
    reset();
    onClose();
  };
  const pick = (t: BaseTemplate) => {
    setTemplate(t);
    setName(t.name);
    setDescription(t.description);
    setStep("details");
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const b = await createBase(org, name.trim(), description.trim());
      const chosen = template;
      reset();
      onClose();
      await onCreated(b.id, chosen);
    } catch (err) {
      setError(errText(err));
    } finally {
      setBusy(false);
    }
  }

  const art: IllustrationName = template?.illustration ?? "knowledge";

  return (
    <Dialog
      open={open}
      onClose={close}
      dismissOnScrim={!busy}
      size="xl"
      title={step === "template" ? "New knowledge base" : name.trim() || "Name your knowledge base"}
      body={step === "template" ? "Start from a template. You can change every word." : "Group related sources, then share them with the agents that need them."}
    >
      <div ref={stepRef} className="flex flex-col gap-4">
        <Stepper steps={["Template", "Details"]} current={step === "template" ? 0 : 1} />
        {step === "template" ? (
          <div key="template" className="ami-page-in flex flex-col gap-4">
            <div className="ami-stagger grid grid-cols-3 gap-3" role="group" aria-label="Knowledge base templates">
              {BASE_TEMPLATES.map((t) => (
                <OptionCard
                  key={t.id}
                  illustration={t.illustration}
                  title={t.title}
                  description={t.blurb}
                  className={t.id === "blank" ? "border-dashed" : undefined}
                  onClick={() => pick(t)}
                />
              ))}
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={close}>Cancel</Button>
            </DialogFooter>
          </div>
        ) : (
          <form key="details" className="ami-page-in flex flex-col gap-4" onSubmit={(e) => void submit(e)}>
            <div className="grid grid-cols-5 gap-5">
              <div className="col-span-3 flex flex-col gap-4">
                <div className="flex flex-col gap-2">
                  <TextField
                    label="Name"
                    placeholder="Customer support"
                    required
                    maxLength={120}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    helper={<span className="nums">{name.length}/120</span>}
                  />
                  <div className="flex flex-wrap gap-1.5" aria-label="Name ideas">
                    {BASE_NAME_IDEAS.map((idea) => (
                      <SuggestChip key={idea} active={name === idea} onClick={() => setName(idea)}>{idea}</SuggestChip>
                    ))}
                  </div>
                </div>
                <TextField
                  multiline
                  rows={3}
                  label="Description"
                  placeholder="What belongs in this base? Who is it for?"
                  maxLength={1000}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  helper={<span className="nums">{description.length}/1,000 · agents see this to decide when to use it</span>}
                />
                {error && <p role="alert" className="text-label text-danger">{error}</p>}
              </div>
              <Aside className="col-span-2">
                <div className="grid place-items-center rounded-tile bg-surface py-2">
                  <Illustration key={art} name={art} size={150} className="ami-page-in" />
                </div>
                <div className="flex flex-col gap-0.5">
                  <p className="truncate text-row text-text">{name.trim() || "Untitled knowledge base"}</p>
                  <p className="line-clamp-2 text-caption text-text-2">{description.trim() || "Add a short description so agents know when to use it."}</p>
                </div>
                {template && template.examples.length > 0 && (
                  <div className="flex flex-col gap-1.5 border-t border-border pt-3">
                    <p className="text-caption font-medium text-text-3">Good first sources</p>
                    <ul className="flex flex-col gap-1">
                      {template.examples.map((x) => (
                        <li key={x} className="flex items-center gap-2 text-caption text-text-2">
                          <Icon.check {...ICON_PROPS} size={13} className="text-accent-text" />
                          {x}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </Aside>
            </div>
            <DialogFooter>
              <Button variant="ghost" icon={Icon.back} className="mr-auto" disabled={busy} onClick={() => setStep("template")}>Templates</Button>
              <Button variant="ghost" disabled={busy} onClick={close}>Cancel</Button>
              <Button type="submit" disabled={busy || !name.trim()}>{busy ? "Creating…" : "Create and add sources"}</Button>
            </DialogFooter>
          </form>
        )}
      </div>
    </Dialog>
  );
}

// ---- Add source ----------------------------------------------------------------------------------------

const KIND_OPTIONS: { value: SourceKind; label: string; description: string; illustration: IllustrationName }[] = [
  { value: "file", label: "Upload documents", description: "PDF, DOCX, PPTX, Markdown or text", illustration: "upload" },
  { value: "url", label: "Read a website", description: "Up to 30 pages of a help site", illustration: "website" },
  { value: "text", label: "Write text", description: "Start from a template", illustration: "text" },
];

type Added = { id: string; title: string; kind: SourceKind };

/** "Add a source": type → details → reading. Files upload first, then Ami starts reading. */
export function AddSourceDialog({ open, org, baseId, baseName, live, recommended, textTemplate, onClose, onAdded, onTest, onReview, onNext, onQueue }: {
  open: boolean; org: string; baseId: string; baseName: string;
  /** Hand files to the screen's upload queue (it keeps going after this dialog closes). */
  onQueue?: (files: File[], meta: { category: Category | null; application?: string; page_url?: string }) => void;
  /** The screen's live source list (it polls while reading), used for the progress step. */
  live: KnowledgeSource[];
  /** A source type to badge as recommended (from the base template). */
  recommended?: SourceKind;
  /** A text template to suggest first. */
  textTemplate?: string;
  onClose: () => void;
  onAdded: (title: string, source: KnowledgeSource) => void;
  onTest: () => void;
  onReview: (sourceId: string) => void;
  /** The flow's next stage (install on a website). */
  onNext: () => void;
}) {
  const [step, setStep] = useState<"type" | "details" | "progress">("type");
  const [kind, setKind] = useState<SourceKind>("file");
  const [files, setFiles] = useState<File[]>([]);
  const [rejected, setRejected] = useState<string[]>([]);
  const [url, setUrl] = useState("");
  const [urlTouched, setUrlTouched] = useState(false);
  const [maxPages, setMaxPages] = useState("10");
  const [text, setText] = useState("");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<Category | "">("");
  const [application, setApplication] = useState("");
  const [pageUrl, setPageUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [added, setAdded] = useState<Added[]>([]);
  const stepRef = useStepFocus(`${step}:${kind}`);

  const reset = () => {
    setStep("type"); setKind("file"); setFiles([]); setRejected([]); setUrl(""); setUrlTouched(false); setMaxPages("10"); setText("");
    setTitle(""); setCategory(""); setApplication(""); setPageUrl(""); setError(""); setAdded([]);
  };
  const close = () => { if (!busy) { reset(); onClose(); } };

  const addFiles = (list: File[]) => {
    setRejected(list.filter((f) => checkFile(f)).map((f) => `${f.name}: ${checkFile(f)}`));
    setFiles((cur) => [...cur, ...list.filter((f) => !checkFile(f))].slice(0, MAX_FILES));
    setError("");
  };

  const choose = (k: SourceKind) => {
    setKind(k);
    setError("");
    setStep("details");
    if (k === "text" && !text && textTemplate) applyTemplate(textTemplate);
  };

  function applyTemplate(id: string) {
    const t = TEXT_TEMPLATES.find((x) => x.id === id);
    if (!t) return;
    setText((cur) => (cur.trim() ? `${cur.trimEnd()}\n\n${t.body}` : t.body));
    setTitle((cur) => cur || t.title);
    setCategory((cur) => cur || t.category);
  }

  const parsed = httpUrl(url);
  const urlError = urlTouched && url.trim() && !parsed ? "Enter a full address that starts with https://" : "";
  const appendPath = (path: string) => {
    const base = parsed ?? httpUrl(`https://${url.trim().replace(/^\/+/, "")}`);
    if (!base) {
      setUrlTouched(true);
      return;
    }
    setUrl(`${base.origin}${path}`);
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    const meta = {
      category: category || null,
      application: application.trim() || undefined,
      page_url: pageUrl.trim() || undefined,
    };
    const inputs: SourceInput[] = [];
    if (kind === "file") {
      if (!files.length) return setError("Choose a document to upload.");
      if (onQueue) {
        onQueue(files, meta);
        reset();
        onClose();
        return;
      }
      for (const f of files) inputs.push({ kind, ...meta, file: f, title: (files.length === 1 && title.trim()) || f.name });
    } else if (kind === "url") {
      const pages = Number(maxPages);
      const pe = pagesError(pages);
      if (pe) return setError(pe);
      const u = url.trim();
      inputs.push({ kind, ...meta, url: u, max_pages: pages, title: title.trim() || u });
    } else {
      if (!text.trim()) return setError("Write the knowledge text first.");
      inputs.push({ kind, ...meta, text, title: title.trim() });
    }
    setBusy(true);
    const done: Added[] = [];
    try {
      for (const input of inputs) {
        const r = await addSource(org, baseId, input);
        done.push({ id: r.source.id, title: input.title, kind });
        onAdded(input.title, r.source);
      }
      setAdded(done);
      setStep("progress");
    } catch (err) {
      setError(done.length ? `${plural(done.length, "source")} added. ${errText(err)}` : errText(err));
      if (done.length) {
        setAdded(done);
        setFiles((cur) => cur.slice(done.length));
      }
    } finally {
      setBusy(false);
    }
  }

  const chosen = KIND_OPTIONS.find((o) => o.value === kind)!;
  const stepIndex = step === "type" ? 0 : step === "details" ? 1 : 2;
  const titles = { type: "Add content", details: chosen.label, progress: "Ami is on it" };

  return (
    <Dialog
      open={open}
      onClose={close}
      dismissOnScrim={!busy}
      size="xl"
      title={titles[step]}
      body={<>Add to <strong className="font-medium text-text">{baseName}</strong>. It stays private until you publish it.</>}
    >
      <div ref={stepRef} className="flex flex-col gap-4">
        <Stepper steps={["Type", "Details", "Reading"]} current={stepIndex} />

        {step === "type" && (
          <div key="type" className="ami-page-in flex flex-col gap-4">
            <div className="ami-stagger grid grid-cols-3 gap-3" role="group" aria-label="Source type">
              {KIND_OPTIONS.map((o) => (
                <div key={o.value} className="relative">
                  <OptionCard illustration={o.illustration} title={o.label} description={o.description} className="w-full" onClick={() => choose(o.value)} />
                  {recommended === o.value && (
                    <span className="pointer-events-none absolute top-3.5 left-3.5 rounded-pill bg-accent px-2 py-0.5 text-caption font-medium text-paper shadow-card">
                      Recommended
                    </span>
                  )}
                </div>
              ))}
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={close}>Cancel</Button>
            </DialogFooter>
          </div>
        )}

        {step === "details" && (
          <form key={`details-${kind}`} className="ami-page-in flex flex-col gap-4" onSubmit={(e) => void submit(e)}>
            <div className="grid grid-cols-5 gap-5">
              {/* Form column */}
              <div className="col-span-3 flex min-w-0 flex-col gap-4">
                {kind === "file" && (
                  <FileDrop
                    files={files}
                    rejected={rejected}
                    disabled={busy}
                    onAdd={addFiles}
                    onRemove={(i) => setFiles((cur) => cur.filter((_, j) => j !== i))}
                  />
                )}

                {kind === "url" && (
                  <div className="flex flex-col gap-3">
                    <div className="flex flex-col gap-2">
                      <TextField
                        type="url"
                        label="Website address"
                        placeholder="https://your-business.com/help"
                        required
                        maxLength={2000}
                        value={url}
                        error={urlError || undefined}
                        helper={parsed ? <span className="inline-flex items-center gap-1 text-accent-text"><Icon.check {...ICON_PROPS} size={12} strokeWidth={2.5} />Looks good</span> : "Start at your help center or FAQ page."}
                        onBlur={() => setUrlTouched(true)}
                        onChange={(e) => setUrl(e.target.value)}
                        data-autofocus
                      />
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-caption text-text-3">Common pages</span>
                        {URL_PATHS.map((p) => (
                          <SuggestChip key={p} active={!!parsed && parsed.pathname === p} onClick={() => appendPath(p)}>{p}</SuggestChip>
                        ))}
                      </div>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <GroupLabel aside={<span className="nums text-caption text-text-3">{maxPages} pages</span>}>How many pages to read</GroupLabel>
                      <SegmentedControl
                        label="Maximum pages"
                        block
                        options={["5", "10", "20", "30"].map((v) => ({ value: v, label: v }))}
                        value={maxPages}
                        onChange={(v) => setMaxPages(v)}
                        disabled={busy}
                      />
                    </div>
                  </div>
                )}

                {kind === "text" && (
                  <div className="flex flex-col gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-caption text-text-3">Start from</span>
                      {TEXT_TEMPLATES.map((t) => (
                        <SuggestChip key={t.id} onClick={() => applyTemplate(t.id)}>{t.label}</SuggestChip>
                      ))}
                    </div>
                    <TextField
                      multiline
                      rows={8}
                      label="Knowledge text"
                      required
                      maxLength={MAX_TEXT}
                      placeholder={"# Opening hours\nMonday to Friday, 8 AM – 5 PM…\n\nPick a template above to start with a structure."}
                      value={text}
                      onChange={(e) => setText(e.target.value)}
                      inputClassName="text-label leading-6"
                      helper={
                        <span className="nums">
                          {plural(words(text), "word")} · {text.length.toLocaleString()} / {MAX_TEXT.toLocaleString()} characters
                        </span>
                      }
                    />
                  </div>
                )}

                <TextField
                  label={kind === "file" && files.length > 1 ? "Source titles" : "Source title"}
                  placeholder={kind === "file" ? "Defaults to the file name" : kind === "url" ? "Defaults to the URL" : "A clear name for this source"}
                  required={kind === "text"}
                  disabled={kind === "file" && files.length > 1}
                  helper={kind === "file" && files.length > 1 ? "Each document keeps its file name." : undefined}
                  maxLength={300}
                  value={kind === "file" && files.length > 1 ? "" : title}
                  onChange={(e) => setTitle(e.target.value)}
                />

                <div className="flex flex-col gap-1.5">
                  <GroupLabel>Category · optional</GroupLabel>
                  <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Knowledge category">
                    {CATEGORY_CHOICES.map((c) => (
                      <button
                        key={c.value}
                        type="button"
                        role="radio"
                        aria-checked={category === c.value}
                        title={c.hint}
                        onClick={() => setCategory(category === c.value ? "" : c.value)}
                        className={cn(
                          "flex flex-col items-start rounded-tile border px-3 py-1.5 text-left transition-[background-color,border-color] duration-150",
                          category === c.value ? "border-accent bg-accent-wash" : "border-border bg-surface hover:border-border-strong",
                        )}
                      >
                        <span className={cn("text-label font-medium", category === c.value ? "text-accent-text" : "text-text")}>{c.label}</span>
                        <span className="text-caption text-text-3">{c.hint}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <Disclosure summary="Page context" hint="optional">
                  <div className="grid grid-cols-2 gap-3">
                    <TextField label="Application" placeholder="Online permits" maxLength={200} value={application} onChange={(e) => setApplication(e.target.value)} />
                    <TextField label="Relevant page URL" type="url" placeholder="https://…/apply" maxLength={2000} value={pageUrl} onChange={(e) => setPageUrl(e.target.value)} />
                  </div>
                </Disclosure>
                {error && <p role="alert" className="text-label text-danger">{error}</p>}
              </div>

              {/* Assist column */}
              <Aside className="col-span-2 self-start">
                <div className="grid place-items-center rounded-tile bg-surface py-2">
                  <Illustration name={kind === "file" ? "security" : chosen.illustration} size={140} />
                </div>
                {kind === "url" ? (
                  <div className="flex flex-col gap-2">
                    <p className="text-label font-medium text-text">What Ami will read</p>
                    {parsed ? (
                      <ul className="flex flex-col gap-1.5 text-caption text-text-2">
                        <li className="flex items-start gap-2"><Icon.globe {...ICON_PROPS} size={13} className="mt-0.5 shrink-0 text-text-3" /><span className="min-w-0 break-all">Starts at <span className="font-mono text-text">{parsed.host}{parsed.pathname}</span></span></li>
                        <li className="flex items-start gap-2"><Icon.link {...ICON_PROPS} size={13} className="mt-0.5 shrink-0 text-text-3" />Follows links on {parsed.host} only</li>
                        <li className="flex items-start gap-2"><Icon.passage {...ICON_PROPS} size={13} className="mt-0.5 shrink-0 text-text-3" /><span className="nums">Up to {maxPages} pages, split into passages</span></li>
                      </ul>
                    ) : (
                      <p className="text-caption text-text-3">Enter an address to see what Ami will read.</p>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    <p className="text-label font-medium text-text">What happens next</p>
                    <ol className="flex flex-col gap-2">
                      {[
                        kind === "file" ? "Your documents upload privately" : "Your text is saved privately",
                        "Ami reads it and splits it into passages",
                        "You test it, then publish for visitors",
                      ].map((x, i) => (
                        <li key={x} className="flex items-start gap-2 text-caption text-text-2">
                          <span className="grid size-4.5 shrink-0 place-items-center rounded-full bg-surface text-caption font-semibold text-text-3 ring-1 ring-border">{i + 1}</span>
                          {x}
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
              </Aside>
            </div>
            <DialogFooter>
              <Button variant="ghost" icon={Icon.back} className="mr-auto" disabled={busy} onClick={() => { setStep("type"); setError(""); }}>Back</Button>
              <Button variant="ghost" disabled={busy} onClick={close}>Cancel</Button>
              <Button type="submit" disabled={busy || (kind === "file" && !files.length) || (kind === "url" && !parsed) || (kind === "text" && !text.trim())}>
                {busy ? (
                  <>
                    <Icon.processing {...ICON_PROPS} size={14} className="ami-icon-spin" />
                    Adding…
                  </>
                ) : kind === "file" && files.length > 1 ? (
                  `Add ${files.length} private sources`
                ) : (
                  "Add private source"
                )}
              </Button>
            </DialogFooter>
          </form>
        )}

        {step === "progress" && <Progress added={added} live={live} onTest={onTest} onReview={onReview} onAnother={reset} onDone={close} onNext={onNext} />}
      </div>
    </Dialog>
  );
}

const KIND_ART: Record<SourceKind, IllustrationName> = { file: "upload", url: "website", text: "text" };

/** Reading progress (from the screen's polled list) and the next steps. */
function Progress({ added, live, onTest, onReview, onAnother, onDone, onNext }: {
  added: Added[]; live: KnowledgeSource[]; onTest: () => void; onReview: (id: string) => void; onAnother: () => void; onDone: () => void; onNext: () => void;
}) {
  const rows = added.map((a) => {
    const s = live.find((x) => x.id === a.id);
    const v = s ? latestVersion(s) : undefined;
    return { ...a, status: v?.status, error: v?.error ?? null };
  });
  const reading = rows.some((r) => !r.status || ACTIVE_STATES.includes(r.status));
  const failed = rows.filter((r) => r.status === "failed" || r.status === "cancelled").length;
  const ready = rows.filter((r) => r.status === "succeeded");
  const state: "reading" | "ready" | "failed" = reading ? "reading" : failed && !ready.length ? "failed" : "ready";

  return (
    <div className="ami-page-in flex flex-col gap-4">
      <div className="flex items-center gap-5 rounded-panel border border-border bg-surface-2 px-5 py-4" role="status" aria-live="polite">
        <span className="grid h-24 w-32 shrink-0 place-items-center">
          {state === "reading" ? (
            <span className="ami-float"><AmiMascot pose="reading" height={84} label="" /></span>
          ) : (
            <Illustration key={state} name={state === "ready" ? "success" : "error"} size={128} className="ami-page-in" />
          )}
        </span>
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-h2 font-display text-text">
            {state === "reading" ? `Reading ${plural(rows.length, "source")}…` : state === "ready" ? (failed ? `${ready.length} of ${rows.length} ready` : "Ready to test") : "Ami couldn't read it"}
          </p>
          <p className="text-label text-text-2">
            {state === "reading"
              ? "This usually takes under a minute. You can close this window; reading continues."
              : state === "ready"
                ? "Ask a test question, then publish what visitors may see."
                : "Open the source to see why, then retry or replace it."}
          </p>
          {state === "reading" && (
            <div className="mt-1.5 h-1 w-56 overflow-hidden rounded-full bg-border">
              <span className="ami-splash-bar block h-full w-2/5 rounded-full bg-accent" />
            </div>
          )}
        </div>
      </div>

      <ul className="ami-stagger flex flex-col gap-1.5" aria-label="Added sources">
        {rows.map((r) => {
          const st = ingestion(r.status ?? "queued");
          return (
            <li key={r.id} className="flex items-center gap-3 rounded-tile border border-border bg-surface py-1.5 pr-3 pl-1.5">
              <IlloTile name={KIND_ART[r.kind]} size={36} />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-label font-medium text-text">{r.title}</span>
                {r.error && <span className="truncate text-caption text-danger">{r.error}</span>}
              </span>
              <StateChip tone={st.tone}>{st.label}</StateChip>
            </li>
          );
        })}
      </ul>

      <div className="flex flex-col gap-2">
        <p className="text-caption font-medium text-text-3">Next steps</p>
        <div className="grid grid-cols-2 gap-3">
          <OptionCard layout="horizontal" illustration="search" title="Test retrieval" description="Ask what a visitor would ask" disabled={!ready.length} onClick={onTest} />
          <OptionCard
            layout="horizontal"
            illustration="security"
            title="Review & publish"
            description="Choose what visitors may see"
            disabled={!ready.length && state !== "failed"}
            onClick={() => onReview((ready[0] ?? rows[0]).id)}
          />
        </div>
      </div>

      <DialogFooter>
        <Button variant="ghost" icon={Icon.add} className="mr-auto" onClick={onAnother}>Add another source</Button>
        {state === "ready" ? (
          <>
            <Button variant="ghost" onClick={onDone}>Done</Button>
            <Button onClick={onNext}>
              Next step: your website
              <Icon.next {...ICON_PROPS} size={15} />
            </Button>
          </>
        ) : (
          <Button onClick={onDone}>Done</Button>
        )}
      </DialogFooter>
    </div>
  );
}

// ---- Replace content -------------------------------------------------------------------------------

/** Replace a source's content with a new private version (same addSource call, existing source id). */
export function ReplaceContent({ org, source, onDone }: { org: string; source: KnowledgeSource; onDone: (message: string, ok: boolean) => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState("");
  const [text, setText] = useState("");
  const [url, setUrl] = useState("");
  const [maxPages, setMaxPages] = useState("10");
  const [busy, setBusy] = useState(false);

  const summary = source.kind === "file" ? "Upload an updated document" : source.kind === "url" ? "Change the documentation URL" : "Update this text";

  async function submit(e: FormEvent) {
    e.preventDefault();
    const input: SourceInput = {
      kind: source.kind, title: source.title, category: source.category,
      application: source.application ?? undefined, page_url: source.page_url ?? undefined,
    };
    if (source.kind === "file") {
      if (!file) return setFileError("Choose a document to upload.");
      input.file = file;
    } else if (source.kind === "url") {
      const pages = Number(maxPages);
      const pe = pagesError(pages);
      if (pe) return onDone(pe, false);
      input.url = url.trim();
      input.max_pages = pages;
    } else input.text = text;
    setBusy(true);
    try {
      await addSource(org, source.base_id, input, source.id);
      setFile(null); setText(""); setUrl("");
      onDone("New version queued. It stays private until you publish it.", true);
    } catch (err) {
      onDone(errText(err), false);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Disclosure summary={summary}>
      <form className="flex flex-col gap-3" onSubmit={(e) => void submit(e)}>
        {source.kind === "file" && (
          <DocumentWell
            file={file}
            error={fileError}
            disabled={busy}
            onFile={(f) => {
              if (!f) return;
              const problem = checkFile(f);
              setFileError(problem ?? "");
              setFile(problem ? null : f);
            }}
          />
        )}
        {source.kind === "url" && (
          <div className="grid grid-cols-3 gap-3">
            <TextField className="col-span-2" type="url" label="Replacement documentation URL" required maxLength={2000} value={url} onChange={(e) => setUrl(e.target.value)} />
            <TextField type="number" label="Maximum pages" min={1} max={30} required value={maxPages} onChange={(e) => setMaxPages(e.target.value)} />
          </div>
        )}
        {source.kind === "text" && (
          <TextField
            multiline
            rows={6}
            label="Full replacement text"
            required
            maxLength={MAX_TEXT}
            value={text}
            onChange={(e) => setText(e.target.value)}
            inputClassName="text-label leading-6"
            helper={<span className="nums">{plural(words(text), "word")}</span>}
          />
        )}
        <p className="text-caption text-text-3">Creates a new private version. If reading fails, the current version stays in use.</p>
        <div>
          <Button type="submit" size="sm" disabled={busy}>{busy ? "Working…" : "Create new version"}</Button>
        </div>
      </form>
    </Disclosure>
  );
}
