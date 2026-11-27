// Shared pieces for the knowledge, deployments, executions and usage screens:
// state chips, the citation list, a textured section, table classes and small helpers.
import type { HTMLAttributes, ReactNode } from "react";
import { ICON_PROPS, Icon } from "../../brand/icons";
import { CitationChip, StatusChip, Surface, Tag, cn } from "../../components/ui";
import type { Citation } from "../api";

export const errText = (e: unknown) => (e instanceof Error ? e.message : String(e));
export const humanize = (s: string) => s.replace(/_/g, " ");
export const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString()} ${n === 1 ? one : many}`;

/** Tone repeats the word; the word always names the state. */
export type Tone = "ok" | "busy" | "attention" | "danger" | "neutral";

const CHIP = "inline-flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-pill px-2.5 text-keys font-sans font-medium";

export function StateChip({ tone, children }: { tone: Tone; children: ReactNode }) {
  if (tone === "ok") return <StatusChip status="ready">{children}</StatusChip>;
  if (tone === "busy") return <StatusChip status="processing">{children}</StatusChip>;
  if (tone === "danger") return <StatusChip status="failed">{children}</StatusChip>;
  if (tone === "attention") {
    return (
      <span className={cn(CHIP, "border border-text bg-surface text-text")}>
        <Icon.info {...ICON_PROPS} className="-my-0.5 -ml-1" />
        {children}
      </span>
    );
  }
  return <Tag>{children}</Tag>;
}

/** A working-screen section: subtle footprints ground, content on Panels inside. */
export function Section({ className, children, ...rest }: HTMLAttributes<HTMLElement>) {
  return (
    <Surface as="section" texture="footprints" intensity="subtle" {...rest} className={cn("flex flex-col gap-6 rounded-panel p-6", className)}>
      {children}
    </Surface>
  );
}

/** Small uppercase-free sub-heading inside a Panel. */
export function SubHeading({ children, id }: { children: ReactNode; id?: string }) {
  return <h3 id={id} className="text-title font-display text-text">{children}</h3>;
}

/** Monospace block for snippets and code. */
export function Code({ children, label }: { children: string; label?: string }) {
  return (
    <pre aria-label={label} className="overflow-x-auto whitespace-pre rounded-code border border-border bg-surface-2 p-3 font-mono text-keys text-text">
      {children}
    </pre>
  );
}

/** Table classes shared by executions and usage. */
export const TABLE = {
  wrap: "overflow-x-auto",
  table: "w-full border-collapse text-left",
  th: "border-b border-border-strong py-2 pr-4 text-caption font-semibold text-text-2 whitespace-nowrap",
  td: "border-b border-border py-3 pr-4 align-top text-label text-text",
  num: "text-right font-mono nums",
};

const isHttp = (url: string | null): url is string => !!url && /^https?:\/\//i.test(url);

/** Retrieved passages: source chip, quote, open link. */
export function Citations({ items }: { items: Citation[] }) {
  return (
    <ol className="flex flex-col gap-4" aria-label="Retrieved sources">
      {items.map((c) => (
        <li key={c.chunk_id} className="flex flex-col gap-2 border-b border-border pb-4 last:border-b-0 last:pb-0">
          <div className="flex flex-wrap items-center gap-2">
            <CitationChip source={c.title} page={c.location || undefined} />
            <span className="font-mono text-caption text-text-3">version {c.version_id.slice(0, 8)}</span>
            {c.category && <Tag>{c.category}</Tag>}
          </div>
          <blockquote className="rounded-button bg-surface-2 px-3 py-2 text-body text-text-2">{c.quote}</blockquote>
          {isHttp(c.url) && (
            <a href={c.url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1 self-start text-label underline underline-offset-4">
              Open source
              <Icon.openExternal {...ICON_PROPS} />
            </a>
          )}
        </li>
      ))}
    </ol>
  );
}
