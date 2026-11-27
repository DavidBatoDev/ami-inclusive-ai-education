// Knowledge file uploads: client-side checks and a per-file queue (3 at a time).
// The queue is owned by a screen (not a dialog) so uploads keep going when a dialog closes.
import { useCallback, useEffect, useRef, useState } from "react";
import { ICON_PROPS, Icon, docIcon } from "../brand/icons";
import { Button, cn } from "../components/ui";
import { addSource, getSource, type Category } from "./api";
import { fmtBytes } from "./ui";

export const ACCEPT = ".pdf,.docx,.pptx,.md,.markdown,.txt";
export const MAX_FILE = 25 * 1024 * 1024;
const PARALLEL = 3;
const OLD_FORMATS: Record<string, string> = { doc: "docx", ppt: "pptx", rtf: "docx", odt: "docx", odp: "pptx", pages: "docx", key: "pptx" };

/** A friendly reason a file can't be added, or null when it's fine. */
export function checkFile(file: File): string | null {
  const ext = file.name.includes(".") ? file.name.split(".").pop()!.toLowerCase() : "";
  if (OLD_FORMATS[ext]) return `.${ext}: save it as .${OLD_FORMATS[ext]} and add it again`;
  if (!["pdf", "docx", "pptx", "md", "markdown", "txt"].includes(ext)) return ext ? `.${ext} files can't be read. Use PDF, DOCX, PPTX, Markdown or text` : "Add a PDF, DOCX, PPTX, Markdown or text file";
  if (file.size === 0) return "This file is empty";
  if (file.size > MAX_FILE) return `This file is ${fmtBytes(file.size)}. Files can be up to 25 MB`;
  return null;
}

/** Source title from a file name: the name without its extension. */
export const fileTitle = (name: string) => name.replace(/\.[^.]+$/, "").trim() || name;

export type UploadStatus = "waiting" | "uploading" | "reading" | "ready" | "failed";
export interface UploadItem {
  id: string; name: string; size: number; baseId: string; status: UploadStatus; error?: string; sourceId?: string;
}
type Meta = { category?: Category | null; application?: string; page_url?: string };
interface Job { item: UploadItem; file: File; meta: Meta }

const STATUS_LABEL: Record<UploadStatus, string> = { waiting: "Waiting", uploading: "Uploading", reading: "Reading", ready: "Ready", failed: "Failed" };

/**
 * Upload queue. `add` validates and queues files for a base; each file becomes its own source.
 * `onSettled` fires once a batch finishes with how many were added and how many failed.
 */
export function useUploadQueue(org: string, opts: { onChange?: (baseId: string) => void; onSettled?: (added: number, failed: number) => void } = {}) {
  const [items, setItems] = useState<UploadItem[]>([]);
  const jobs = useRef<Job[]>([]);
  const running = useRef(0);
  const optsRef = useRef(opts);
  optsRef.current = opts;
  const alive = useRef(true);
  useEffect(() => () => { alive.current = false; }, []);

  const patch = useCallback((id: string, p: Partial<UploadItem>) => {
    if (alive.current) setItems((cur) => cur.map((i) => (i.id === id ? { ...i, ...p } : i)));
  }, []);

  // Report each batch once, when every file is ready or failed.
  const reported = useRef(true);
  useEffect(() => {
    if (reported.current || !items.length || items.some((i) => i.status !== "ready" && i.status !== "failed")) return;
    reported.current = true;
    const added = items.filter((i) => i.status === "ready").length;
    optsRef.current.onSettled?.(added, items.length - added);
  }, [items]);

  const pump = useCallback(() => {
    while (running.current < PARALLEL && jobs.current.length) {
      const job = jobs.current.shift()!;
      running.current += 1;
      void (async () => {
        const { item, file, meta } = job;
        try {
          patch(item.id, { status: "uploading" });
          const r = await addSource(org, item.baseId, { kind: "file", title: fileTitle(file.name), file, ...meta });
          patch(item.id, { status: "reading", sourceId: r.source.id });
          optsRef.current.onChange?.(item.baseId);
          // Wait for Ami to finish reading (the queue slot is released while reading continues server-side).
          void (async () => {
            for (let n = 0; n < 400 && alive.current; n++) {
              await new Promise((res) => setTimeout(res, 3000));
              const s = await getSource(r.source.id).catch(() => null);
              const v = s?.versions?.slice().sort((a, b) => b.number - a.number)[0];
              if (v?.status === "succeeded") { patch(item.id, { status: "ready" }); break; }
              if (v && (v.status === "failed" || v.status === "cancelled")) { patch(item.id, { status: "failed", error: v.error ?? "Reading was cancelled" }); break; }
            }
            optsRef.current.onChange?.(item.baseId);
          })();
        } catch (e) {
          patch(item.id, { status: "failed", error: e instanceof Error ? e.message : String(e) });
        } finally {
          running.current -= 1;
          pump();
        }
      })();
    }
  }, [org, patch]);

  /** Queue files for a base. Returns the rejected files with reasons (nothing is queued for them). */
  const add = useCallback((files: File[], baseId: string, meta: Meta = {}) => {
    const rejected: { name: string; reason: string }[] = [];
    const fresh: Job[] = [];
    for (const file of files) {
      const reason = checkFile(file);
      if (reason) { rejected.push({ name: file.name, reason }); continue; }
      fresh.push({ file, meta, item: { id: crypto.randomUUID(), name: file.name, size: file.size, baseId, status: "waiting" } });
    }
    if (fresh.length) {
      reported.current = false;
      // A new batch starts a fresh list once the previous one has settled.
      setItems((cur) => [...(cur.every((i) => i.status === "ready" || i.status === "failed") ? [] : cur), ...fresh.map((j) => j.item)]);
      jobs.current.push(...fresh);
      pump();
    }
    return rejected;
  }, [pump]);

  const clear = useCallback(() => setItems((cur) => cur.filter((i) => i.status !== "ready" && i.status !== "failed")), []);
  const active = items.some((i) => i.status !== "ready" && i.status !== "failed");
  return { items, add, clear, active };
}

/** The queue as a list: one row per file with its state. */
export function UploadQueueList({ items, onClear, className }: { items: UploadItem[]; onClear?: () => void; className?: string }) {
  if (!items.length) return null;
  const done = items.filter((i) => i.status === "ready").length;
  const failed = items.filter((i) => i.status === "failed").length;
  const settled = done + failed === items.length;
  return (
    <div className={cn("flex flex-col gap-2 rounded-panel border border-border bg-surface p-3 shadow-card", className)} role="status" aria-live="polite">
      <div className="flex items-center gap-2">
        {settled ? <Icon.ready {...ICON_PROPS} size={15} className="text-accent-text" /> : <Icon.processing {...ICON_PROPS} size={15} className="ami-icon-spin text-accent-text" />}
        <p className="flex-1 text-label text-text">
          {settled
            ? `${done.toLocaleString()} ${done === 1 ? "file" : "files"} added${failed ? `, ${failed.toLocaleString()} failed` : ""}`
            : `Adding ${items.length.toLocaleString()} ${items.length === 1 ? "file" : "files"} · ${done.toLocaleString()} ready`}
        </p>
        {settled && onClear && <Button variant="ghost" size="sm" onClick={onClear}>Dismiss</Button>}
      </div>
      <ul className="ami-scroll flex max-h-60 flex-col gap-1 overflow-y-auto" aria-label="Uploads">
        {items.map((i) => {
          const FileIcon = docIcon(i.name);
          return (
            <li key={i.id} className="flex items-center gap-2.5 rounded-tile px-1.5 py-1">
              <FileIcon {...ICON_PROPS} size={15} className="shrink-0 text-text-3" />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-label text-text">{i.name}</span>
                {i.error && <span className="text-caption text-danger">{i.error}</span>}
              </span>
              <span className="nums shrink-0 text-caption text-text-3">{fmtBytes(i.size)}</span>
              <span
                className={cn(
                  "inline-flex w-24 shrink-0 items-center justify-end gap-1 text-caption font-medium",
                  i.status === "failed" ? "text-danger" : i.status === "ready" ? "text-accent-text" : "text-text-2",
                )}
              >
                {(i.status === "uploading" || i.status === "reading") && <Icon.processing {...ICON_PROPS} size={12} className="ami-icon-spin" />}
                {i.status === "ready" && <Icon.ready {...ICON_PROPS} size={12} />}
                {STATUS_LABEL[i.status]}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
