// Shared helpers for the web screens: loading (splash + skeletons), async data hook, polling, confirm
// dialog, formatting.
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { AmiMark, AmiMascot } from "../brand/mascot/AmiMascot";
import type { IllustrationName } from "../brand/illustrations";
import { Button, Dialog, PageSkeleton, type PageSkeletonProps } from "../components/ui";

/**
 * Content loading: a skeleton shaped like what is coming (list by default). The page header stays
 * real; only the data area shimmers.
 */
export function Loading({ label = "Loading…", variant = "list", children }: { label?: string; variant?: PageSkeletonProps["variant"]; children?: ReactNode }) {
  return (
    <PageSkeleton label={label} variant={variant}>
      {children}
    </PageSkeleton>
  );
}

/** App boot: centered mark, the mascot, and a thin progress bar. Fades in after a beat to avoid flashes. */
export function Splash({ label = "Loading Ami…" }: { label?: string }) {
  return (
    <div role="status" aria-busy="true" className="grid min-h-dvh place-items-center bg-surface-2">
      <div className="ami-fade-in flex flex-col items-center gap-5" style={{ animationDelay: "120ms" }}>
        <div className="relative">
          <span className="ami-float block">
            <AmiMascot pose="wave" height={88} label="" />
          </span>
        </div>
        <div className="flex flex-col items-center gap-3">
          <div className="flex items-center gap-2">
            <AmiMark size={20} label="" />
            <span className="text-title font-semibold tracking-tight text-text">Ami</span>
          </div>
          <div className="relative h-1 w-40 overflow-hidden rounded-full bg-border">
            <span className="ami-splash-bar absolute inset-y-0 left-0 w-2/5 rounded-full bg-accent" />
          </div>
          <p className="text-caption text-text-3">{label}</p>
        </div>
      </div>
    </div>
  );
}

/** Re-exported for screens that pick a header illustration per state. */
export type { IllustrationName };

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

/** Yes/no confirmation. Destructive by default (red confirm); pass tone="default" for neutral ones. */
export function Confirm({ open, title, body, confirmLabel, onConfirm, onClose, tone = "danger" }: {
  open: boolean; title: string; body?: ReactNode; confirmLabel: string; onConfirm: () => Promise<void> | void; onClose: () => void; tone?: "danger" | "default";
}) {
  const [busy, setBusy] = useState(false);
  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="sm"
      title={title}
      body={body}
      actions={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button variant={tone === "danger" ? "danger" : "primary"} disabled={busy} onClick={async () => { setBusy(true); try { await onConfirm(); onClose(); } finally { setBusy(false); } }}>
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
