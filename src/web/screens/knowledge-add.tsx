// Knowledge: the "Add source" dialog, the document drop well, and "replace content" (a new version).
import { useId, useRef, useState, type DragEvent, type FormEvent } from "react";
import { ICON_PROPS, Icon, docIcon } from "../../brand/icons";
import { Button, Dialog, Select, SegmentedControl, TextField, cn } from "../../components/ui";
import { addSource, type Category, type KnowledgeSource, type SourceInput, type SourceKind } from "../api";
import { fmtBytes } from "../ui";
import { errText } from "./knowledge-shared";

const ACCEPT = ".pdf,.docx,.md,.markdown,.txt";
const MAX_FILE = 20 * 1024 * 1024;
const MAX_TEXT = 500_000;

export const CATEGORY_OPTIONS = [
  { value: "domain", label: "Domain: business facts and policies" },
  { value: "interface", label: "Interface: page and control guidance" },
  { value: "procedural", label: "Procedural: steps and checks" },
];

/** Returns an error line, or null when the file is acceptable. */
export function checkFile(file: File): string | null {
  if (!/\.(pdf|docx|md|markdown|txt)$/i.test(file.name) || file.size > MAX_FILE) return "Choose a PDF, DOCX, Markdown or text file up to 20 MB.";
  return null;
}

/** Drag-and-drop well with a real file button (the keyboard path). One file at a time. */
export function DocumentWell({ file, error, disabled, onFile }: { file: File | null; error: string; disabled?: boolean; onFile: (f: File | null) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const hint = useId();
  const take = (list: FileList | null) => onFile(list?.[0] ?? null);
  const FileIcon = file ? docIcon(file.name) : Icon.drop;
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
        "flex items-center gap-4 rounded-panel border-2 border-dashed px-5 py-4 transition-colors",
        over ? "border-accent-text bg-accent-wash" : error ? "border-danger" : "border-border-strong bg-surface",
      )}
    >
      <FileIcon {...ICON_PROPS} className={over ? "shrink-0 text-accent-text" : "shrink-0 text-text-2"} />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="truncate text-row text-text">{file ? file.name : over ? "Let go to add it" : "Drop a document here"}</p>
        <p id={hint} className={cn("text-caption", error ? "text-danger" : "text-text-3")} role={error ? "alert" : undefined}>
          {error || (file ? fmtBytes(file.size) : "PDF, DOCX, Markdown or text · up to 20 MB")}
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

const KIND_OPTIONS: { value: SourceKind; label: string }[] = [
  { value: "file", label: "Upload document" },
  { value: "url", label: "Website URL" },
  { value: "text", label: "Write text" },
];

function pagesError(n: number) {
  return Number.isInteger(n) && n >= 1 && n <= 30 ? "" : "Enter a whole number from 1 to 30.";
}

/** "Add a source" dialog. Files upload first, then Ami starts reading. */
export function AddSourceDialog({ open, org, baseId, baseName, onClose, onAdded }: {
  open: boolean; org: string; baseId: string; baseName: string; onClose: () => void; onAdded: (title: string) => void;
}) {
  const [kind, setKind] = useState<SourceKind>("file");
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState("");
  const [url, setUrl] = useState("");
  const [maxPages, setMaxPages] = useState("10");
  const [text, setText] = useState("");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<Category | "">("");
  const [application, setApplication] = useState("");
  const [pageUrl, setPageUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const reset = () => {
    setKind("file"); setFile(null); setFileError(""); setUrl(""); setMaxPages("10"); setText("");
    setTitle(""); setCategory(""); setApplication(""); setPageUrl(""); setError("");
  };
  const close = () => { if (!busy) { reset(); onClose(); } };

  const chooseFile = (f: File | null) => {
    if (!f) return;
    const problem = checkFile(f);
    setFileError(problem ?? "");
    setFile(problem ? null : f);
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    const input: SourceInput = {
      kind, title: title.trim(), category: category || null,
      application: application.trim() || undefined, page_url: pageUrl.trim() || undefined,
    };
    if (kind === "file") {
      if (!file) return setFileError("Choose a document to upload.");
      input.file = file;
      input.title ||= file.name;
    } else if (kind === "url") {
      const pages = Number(maxPages);
      const pe = pagesError(pages);
      if (pe) return setError(pe);
      input.url = url.trim();
      input.max_pages = pages;
      input.title ||= input.url;
    } else {
      if (!text.trim()) return setError("Write the knowledge text first.");
      input.text = text;
    }
    setBusy(true);
    try {
      await addSource(org, baseId, input);
      onAdded(input.title);
      reset();
      onClose();
    } catch (err) {
      setError(errText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onClose={close} title="Add a source" body={<>Add to <strong>{baseName}</strong>. It stays private until you publish it.</>} className="max-w-xl">
      <form className="flex flex-col gap-4" onSubmit={(e) => void submit(e)}>
        <SegmentedControl label="Source type" options={KIND_OPTIONS} value={kind} onChange={(k) => { setKind(k); setError(""); }} block disabled={busy} />
        {kind === "file" && <DocumentWell file={file} error={fileError} disabled={busy} onFile={chooseFile} />}
        {kind === "url" && (
          <div className="grid grid-cols-3 gap-3">
            <TextField className="col-span-2" type="url" label="Documentation URL" placeholder="https://your-business.com/help" required maxLength={2000} value={url} onChange={(e) => setUrl(e.target.value)} />
            <TextField type="number" label="Maximum pages" min={1} max={30} required value={maxPages} onChange={(e) => setMaxPages(e.target.value)} helper="1 to 30" />
          </div>
        )}
        <TextField
          label="Source title"
          placeholder={kind === "file" ? "Defaults to the file name" : kind === "url" ? "Defaults to the URL" : "A clear name for this source"}
          required={kind === "text"}
          maxLength={300}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        {kind === "text" && (
          <TextField
            multiline
            rows={7}
            label="Knowledge text"
            required
            maxLength={MAX_TEXT}
            placeholder="The facts, policies or steps this agent should use."
            value={text}
            onChange={(e) => setText(e.target.value)}
            helper={`${text.length.toLocaleString()} / ${MAX_TEXT.toLocaleString()} characters`}
          />
        )}
        <details className="rounded-button border border-border px-4">
          <summary className="flex min-h-11 cursor-pointer items-center gap-2 text-label font-semibold text-text">
            Category and page context <span className="font-normal text-text-3">· optional</span>
          </summary>
          <div className="flex flex-col gap-3 pb-4">
            <Select label="Knowledge category" value={category} onChange={(e) => setCategory(e.target.value as Category | "")} options={[{ value: "", label: "No category" }, ...CATEGORY_OPTIONS]} />
            <TextField label="Application" maxLength={200} value={application} onChange={(e) => setApplication(e.target.value)} />
            <TextField label="Relevant page URL" type="url" maxLength={2000} value={pageUrl} onChange={(e) => setPageUrl(e.target.value)} />
          </div>
        </details>
        {error && <p role="alert" className="text-label text-danger">{error}</p>}
        <div className="mt-2 flex flex-wrap items-center justify-end gap-3">
          <Button variant="ghost" disabled={busy} onClick={close}>Cancel</Button>
          <Button type="submit" disabled={busy}>{busy ? "Adding source…" : "Add private source"}</Button>
        </div>
      </form>
    </Dialog>
  );
}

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
    <details className="rounded-button border border-border px-4">
      <summary className="flex min-h-11 cursor-pointer items-center text-label font-semibold text-text">{summary}</summary>
      <form className="flex flex-col gap-3 pb-4" onSubmit={(e) => void submit(e)}>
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
          <TextField multiline rows={6} label="Full replacement text" required maxLength={MAX_TEXT} value={text} onChange={(e) => setText(e.target.value)} />
        )}
        <p className="text-caption text-text-3">Creates a new private version. If reading fails, the current version stays in use.</p>
        <div>
          <Button type="submit" size="sm" disabled={busy}>{busy ? "Working…" : "Create new version"}</Button>
        </div>
      </form>
    </details>
  );
}
