import type { CSSProperties, ReactNode } from "react";
import { cn } from "./cn";

/**
 * Skeleton loading (v1): placeholders shaped like the content that is on its way, with a soft
 * shimmer. Announces "loading" once (role=status) and hides the bones from assistive tech.
 */
export interface SkeletonProps {
  width?: number | string;
  height?: number | string;
  /** Fully round (avatars, pills). */
  round?: boolean;
  className?: string;
  style?: CSSProperties;
}

export function Skeleton({ width = "100%", height = 12, round, className, style }: SkeletonProps) {
  return (
    <span
      aria-hidden="true"
      className={cn("ami-bone", round && "rounded-full", className)}
      style={{ width, height, ...style }}
    />
  );
}

const WIDTHS = ["62%", "48%", "71%", "55%", "66%", "44%"];

/** A few lines of text. */
export function SkeletonText({ lines = 2, className }: { lines?: number; className?: string }) {
  return (
    <span className={cn("flex flex-col gap-2", className)}>
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} height={10} width={i === lines - 1 && lines > 1 ? "40%" : WIDTHS[i % WIDTHS.length]} />
      ))}
    </span>
  );
}

/** A card: tile, title, two lines, a trailing button. */
export function SkeletonCard({ className, tile = true }: { className?: string; tile?: boolean }) {
  return (
    <div className={cn("flex items-start gap-3 rounded-panel border border-border bg-surface p-4 shadow-card", className)}>
      {tile && <Skeleton width={40} height={40} className="rounded-tile" />}
      <div className="flex min-w-0 flex-1 flex-col gap-2.5 pt-0.5">
        <Skeleton width="38%" height={12} />
        <Skeleton width="72%" height={10} />
        <div className="flex gap-1.5 pt-1">
          <Skeleton width={56} height={20} round />
          <Skeleton width={72} height={20} round />
        </div>
      </div>
      <Skeleton width={84} height={32} className="rounded-button" />
    </div>
  );
}

/** A list of cards. */
export function SkeletonList({ rows = 3, className, tile }: { rows?: number; className?: string; tile?: boolean }) {
  return (
    <div className={cn("flex flex-col gap-3", className)}>
      {Array.from({ length: rows }, (_, i) => (
        <SkeletonCard key={i} tile={tile} />
      ))}
    </div>
  );
}

/** A table: header row and body rows. */
export function SkeletonTable({ rows = 5, cols = 4, className }: { rows?: number; cols?: number; className?: string }) {
  return (
    <div className={cn("overflow-hidden rounded-panel border border-border bg-surface shadow-card", className)}>
      <div className="flex gap-6 border-b border-border bg-surface-2 px-4 py-3">
        {Array.from({ length: cols }, (_, c) => (
          <Skeleton key={c} width={c === 0 ? "22%" : "14%"} height={9} />
        ))}
      </div>
      {Array.from({ length: rows }, (_, r) => (
        <div key={r} className="flex items-center gap-6 border-b border-border px-4 py-3.5 last:border-b-0">
          {Array.from({ length: cols }, (_, c) => (
            <Skeleton key={c} width={c === 0 ? WIDTHS[r % WIDTHS.length].replace("%", "") + "%" : "14%"} height={10} style={c === 0 ? { maxWidth: "26%" } : undefined} />
          ))}
        </div>
      ))}
    </div>
  );
}

export interface PageSkeletonProps {
  /** Shape of the content that is loading. */
  variant?: "list" | "cards" | "table" | "detail" | "stats";
  /** Announced once to screen readers. */
  label?: string;
  className?: string;
  children?: ReactNode;
}

/** Content-area skeleton for a screen (the PageHeader stays real). */
export function PageSkeleton({ variant = "list", label = "Loading…", className, children }: PageSkeletonProps) {
  return (
    <div role="status" aria-busy="true" className={cn("ami-fade-in", className)}>
      <span className="sr-only">{label}</span>
      <div aria-hidden="true">
        {children ??
          (variant === "table" ? (
            <SkeletonTable />
          ) : variant === "cards" ? (
            <div className="grid grid-cols-2 gap-3">
              {Array.from({ length: 4 }, (_, i) => (
                <SkeletonCard key={i} />
              ))}
            </div>
          ) : variant === "stats" ? (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-3 gap-3">
                {Array.from({ length: 3 }, (_, i) => (
                  <div key={i} className="flex flex-col gap-3 rounded-panel border border-border bg-surface p-4 shadow-card">
                    <Skeleton width="40%" height={9} />
                    <Skeleton width="55%" height={22} />
                  </div>
                ))}
              </div>
              <SkeletonTable rows={4} />
            </div>
          ) : variant === "detail" ? (
            <div className="flex flex-col gap-4 rounded-panel border border-border bg-surface p-5 shadow-card">
              <Skeleton width="30%" height={14} />
              <SkeletonText lines={3} />
              <Skeleton width="100%" height={120} className="rounded-tile" />
            </div>
          ) : (
            <SkeletonList />
          ))}
      </div>
    </div>
  );
}
