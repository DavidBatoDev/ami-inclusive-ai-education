// Shared pieces for the knowledge, deployments, executions and usage screens:
// state chips, the citation list, a plain section, table classes and small helpers.
import { useEffect, useRef, useState, type HTMLAttributes, type ReactNode } from "react";
import { ICON_PROPS, Icon } from "../../brand/icons";
import { CitationChip, StatusChip, Tag, cn } from "../../components/ui";
import type { Citation } from "../api";

export const errText = (e: unknown) => (e instanceof Error ? e.message : String(e));
export const humanize = (s: string) => s.replace(/_/g, " ");
export const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString()} ${n === 1 ? one : many}`;

/** Tone repeats the word; the word always names the state. */
export type Tone = "ok" | "busy" | "attention" | "danger" | "neutral";

const CHIP = "inline-flex h-6 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-pill px-2 text-keys font-sans font-medium";

export function StateChip({ tone, children }: { tone: Tone; children: ReactNode }) {
  if (tone === "ok") return <StatusChip status="ready">{children}</StatusChip>;
  if (tone === "busy") return <StatusChip status="processing">{children}</StatusChip>;
  if (tone === "danger") return <StatusChip status="failed">{children}</StatusChip>;
  if (tone === "attention") {
    return (
      <span className={cn(CHIP, "border border-border-strong bg-surface text-text")}>
        <Icon.info {...ICON_PROPS} size={13} className="-ml-0.5 text-text-2" />
        {children}
      </span>
    );
  }
  return <Tag>{children}</Tag>;
}

/** A working-screen section (v1): a plain column; content sits on Panels inside. */
export function Section({ className, children, ...rest }: HTMLAttributes<HTMLElement>) {
  return (
    <section {...rest} className={cn("flex flex-col gap-4", className)}>
      {children}
    </section>
  );
}

/** Small sub-heading inside a Panel. */
export function SubHeading({ children, id }: { children: ReactNode; id?: string }) {
  return <h3 id={id} className="text-title font-display text-text">{children}</h3>;
}

/** Monospace block for snippets and code. */
export function Code({ children, label }: { children: string; label?: string }) {
  return (
    <pre aria-label={label} className="ami-scroll overflow-x-auto whitespace-pre rounded-tile border border-border bg-surface-2 p-3 font-mono text-keys text-text">
      {children}
    </pre>
  );
}

/** Table classes shared by executions and usage. */
export const TABLE = {
  wrap: "overflow-x-auto",
  table: "w-full border-collapse text-left",
  th: "border-b border-border py-2 pr-4 text-caption font-medium text-text-3 whitespace-nowrap",
  td: "border-b border-border py-2.5 pr-4 align-top text-label text-text",
  num: "text-right nums",
};

const isHttp = (url: string | null): url is string => !!url && /^https?:\/\//i.test(url);

/** Retrieved passages: source chip, quote, open link. */
export function Citations({ items }: { items: Citation[] }) {
  return (
    <ol className="ami-stagger flex flex-col gap-3" aria-label="Retrieved sources">
      {items.map((c) => (
        <li key={c.chunk_id} className="flex flex-col gap-2 rounded-panel border border-border bg-surface p-3 shadow-card">
          <div className="flex flex-wrap items-center gap-2">
            <CitationChip source={c.title} page={c.location || undefined} />
            <span className="font-mono text-caption text-text-3">v {c.version_id.slice(0, 8)}</span>
            {c.category && <Tag>{c.category}</Tag>}
            {isHttp(c.url) && (
              <a
                href={c.url}
                target="_blank"
                rel="noreferrer"
                className="ml-auto inline-flex items-center gap-1 rounded-button px-1.5 py-1 text-caption font-medium text-text-2 no-underline transition-colors hover:bg-surface-2 hover:text-text"
              >
                Open source
                <Icon.openExternal {...ICON_PROPS} size={13} />
              </a>
            )}
          </div>
          <blockquote className="rounded-tile bg-surface-2 px-3 py-2 text-label text-text-2">{c.quote}</blockquote>
        </li>
      ))}
    </ol>
  );
}

export interface MenuItem { label: string; icon?: typeof Icon.add; danger?: boolean; onSelect: () => void }

/** A "⋯" options button with a small menu. Esc or a click outside closes it. */
export function OptionsMenu({ label, items, className }: { label: string; items: MenuItem[]; className?: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", away); document.removeEventListener("keydown", esc); };
  }, [open]);
  return (
    <div ref={ref} className={cn("relative", className)}>
      <button
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex h-8 items-center gap-1.5 rounded-button border border-border-strong bg-surface px-2.5 text-label font-medium text-text-2 shadow-card transition-colors hover:bg-surface-2 hover:text-text"
      >
        <Icon.dots {...ICON_PROPS} size={16} />
        <span>Options</span>
      </button>
      {open && (
        <ul role="menu" aria-label={label} className="ami-fade-in absolute top-full right-0 z-30 mt-1.5 flex min-w-56 flex-col rounded-panel border border-border bg-surface p-1 shadow-card">
          {items.map((it) => {
            const I = it.icon;
            return (
              <li key={it.label} role="none">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => { setOpen(false); it.onSelect(); }}
                  className={cn(
                    "flex w-full items-center gap-2.5 rounded-button px-2.5 py-2 text-left text-label transition-colors",
                    it.danger ? "text-danger hover:bg-danger-wash" : "text-text hover:bg-surface-2",
                  )}
                >
                  {I && <I {...ICON_PROPS} size={15} />}
                  {it.label}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
