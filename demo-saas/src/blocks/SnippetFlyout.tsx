/**
 * JavaScript/Python view flyout: a dark panel to the right of the toolbox listing a
 * category's code snippets as coloured signature buttons ("show number" + a darker "value"
 * pill) with their descriptions. Clicking (or dragging) a snippet inserts its code.
 */
import { useId, useMemo, type CSSProperties, type DragEvent } from "react";
import type { CategoryId } from "../contracts";
import { tsToPy } from "../lang";
import { flyoutEntries, snippetCode, snippetParts, type CatalogBlockSpec } from "./catalog";
import { getCategory } from "./categories";
import { searchSpecs } from "./flyout";
import "./toolbox.css";

/** What the snippet flyout shows. */
export type SnippetView = { kind: "category"; id: CategoryId } | { kind: "search"; query: string };

export interface SnippetFlyoutProps {
  view: SnippetView;
  /** "py" inserts Python, anything else TypeScript. */
  mode: "js" | "py";
  onInsert(code: string): void;
  onClose(): void;
}

type Row =
  | { kind: "heading"; key: string; text: string }
  | { kind: "snippet"; key: string; spec: CatalogBlockSpec; ts: string; color: string };

const SEARCH_ICON =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" width="20" height="20" fill="currentColor" aria-hidden="true" focusable="false">' +
  '<path fill-rule="evenodd" d="M8.5 2a6.5 6.5 0 0 1 5.17 10.44l4.2 4.2-1.24 1.24-4.2-4.2A6.5 6.5 0 1 1 8.5 2zm0 1.8a4.7 4.7 0 1 0 0 9.4 4.7 4.7 0 0 0 0-9.4z"/></svg>';

/** The code a snippet inserts in the current language. */
export function snippetText(ts: string, mode: "js" | "py"): string {
  if (mode !== "py") return ts;
  try {
    const py = tsToPy(ts).replace(/\s+$/, "");
    // A failed conversion comes back commented out: insert the TypeScript instead.
    return py && !py.startsWith("#") ? py : ts;
  } catch {
    return ts;
  }
}

function rowsFor(view: SnippetView): Row[] {
  const rows: Row[] = [];
  if (view.kind === "search") {
    searchSpecs(view.query).forEach((spec, i) => {
      const ts = snippetCode(spec);
      if (ts) rows.push({ kind: "snippet", key: `${spec.type}-${i}`, spec, ts, color: getCategory(spec.category).color });
    });
    return rows;
  }
  const color = getCategory(view.id).color;
  flyoutEntries(view.id).forEach((entry, i) => {
    if (entry.kind === "label") {
      rows.push({ kind: "heading", key: `h-${i}`, text: entry.text });
    } else if (entry.kind === "block") {
      const ts = snippetCode(entry.spec);
      if (ts) rows.push({ kind: "snippet", key: `${entry.spec.type}-${i}`, spec: entry.spec, ts, color });
    }
  });
  // Drop headings that ended up with no snippets under them.
  return rows.filter((row, i) => row.kind !== "heading" || rows[i + 1]?.kind === "snippet");
}

function Snippet({
  spec,
  ts,
  color,
  mode,
  onInsert,
}: {
  spec: CatalogBlockSpec;
  ts: string;
  color: string;
  mode: "js" | "py";
  onInsert(code: string): void;
}) {
  const descId = useId();
  const { name, params } = snippetParts(spec);
  const onDragStart = (e: DragEvent<HTMLButtonElement>) => {
    e.dataTransfer.setData("text/plain", snippetText(ts, mode));
    e.dataTransfer.effectAllowed = "copy";
  };
  return (
    <li className="cb-snippet">
      <button
        type="button"
        className="cb-snippet__sig"
        style={{ "--cat": color } as CSSProperties}
        aria-describedby={spec.description ? descId : undefined}
        draggable
        onDragStart={onDragStart}
        onClick={() => onInsert(snippetText(ts, mode))}
      >
        <span className="cb-snippet__name">{name}</span>
        {params.map((param, i) => (
          <span key={i} className="cb-snippet__param">
            {param}
          </span>
        ))}
      </button>
      {spec.description && (
        <p id={descId} className="cb-snippet__desc">
          {spec.description}
        </p>
      )}
    </li>
  );
}

export function SnippetFlyout({ view, mode, onInsert, onClose }: SnippetFlyoutProps) {
  const rows = useMemo(() => rowsFor(view), [view]);
  const info = view.kind === "category" ? getCategory(view.id) : null;
  const title = info ? info.name : "Search";
  const iconColor = info ? info.color : "#ffffff";
  const insert = (code: string) => {
    onInsert(code);
    onClose();
  };
  return (
    <div className="cb-snippets" role="region" aria-label={`${title} code snippets`}>
      <div className="cb-snippets__title">
        <span
          className="cb-snippets__icon"
          style={{ color: iconColor }}
          aria-hidden="true"
          dangerouslySetInnerHTML={{ __html: info ? info.icon : SEARCH_ICON }}
        />
        <span className="cb-snippets__name">{title}</span>
      </div>
      {rows.length === 0 ? (
        <p className="cb-snippets__empty">{view.kind === "search" ? "No blocks found" : "No code snippets in this category."}</p>
      ) : (
        <ul className="cb-snippets__list">
          {rows.map((row) =>
            row.kind === "heading" ? (
              <li key={row.key} className="cb-snippets__heading">
                <span>{row.text}</span>
              </li>
            ) : (
              <Snippet key={row.key} spec={row.spec} ts={row.ts} color={row.color} mode={mode} onInsert={insert} />
            ),
          )}
        </ul>
      )}
    </div>
  );
}
