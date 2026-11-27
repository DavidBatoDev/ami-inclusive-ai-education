// Shared helpers for the web screens: loading moment, async data hook, polling, confirm dialog, formatting.
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { AmiSprite, MOMENT_POSE } from "../brand";
import { Button, Dialog } from "../components/ui";

/** Loading = Ami's thinking moment, never a spinner block (brand rule). */
export function Loading({ label = "One moment…" }: { label?: string }) {
  return (
    <div className="flex min-h-48 items-center gap-4 p-8 text-text" role="status">
      <AmiSprite pose={MOMENT_POSE.thinking} scale={3} label="Ami thinking" />
      <p className="text-body text-text-2">{label}</p>
    </div>
  );
}

/** Load data; `reload()` refetches. Errors are kept for an ErrorNotice. */
export function useAsync<T>(load: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const ref = useRef(load);
  ref.current = load;
  const reload = useCallback(async () => {
    setLoading(true);
    try {
      setData(await ref.current());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useEffect(() => { void reload(); }, [reload]);
  return { data, error, loading, reload, setData };
}

/** Call `fn` every `ms` while `active` (e.g. ingestion or a live execution). */
export function usePoll(fn: () => void, ms: number, active: boolean) {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => ref.current(), ms);
    return () => clearInterval(t);
  }, [ms, active]);
}

/** Yes/no confirmation for destructive actions. */
export function Confirm({ open, title, body, confirmLabel, onConfirm, onClose }: {
  open: boolean; title: string; body?: ReactNode; confirmLabel: string; onConfirm: () => Promise<void> | void; onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      body={body}
      actions={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button disabled={busy} onClick={async () => { setBusy(true); try { await onConfirm(); onClose(); } finally { setBusy(false); } }}>
            {busy ? "Working…" : confirmLabel}
          </Button>
        </>
      }
    />
  );
}

export const fmtDate = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : "—";
export const fmtNumber = (n: number) => n.toLocaleString();
export const fmtUsd = (micro: number) => `$${(micro / 1_000_000).toFixed(micro < 10_000 ? 4 : 2)}`;
export const fmtBytes = (b: number) => (b < 1024 ? `${b} B` : b < 1048576 ? `${(b / 1024).toFixed(1)} KB` : `${(b / 1048576).toFixed(1)} MB`);
export const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 63);
