/**
 * The HTML toolbox (#toolbox): search box, category rows with their colour bar, icon and
 * label, "more" rows, Extensions and the Advanced section. In the Blocks view a row opens the
 * Blockly flyout; in the JavaScript/Python views it opens the snippet flyout.
 */
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ChangeEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import type { CategoryId, CategoryInfo, EditorMode } from "../contracts";
import { Icon, cx } from "../ui";
import { ADVANCED_EXPANDED_ICON, CATEGORIES, getCategory, getMoreCategory } from "./categories";
import type { BlocksEditor, OpenFlyout } from "./editor";
import { SnippetFlyout, type SnippetView } from "./SnippetFlyout";
import "./toolbox.css";

export interface ToolboxProps {
  mode: EditorMode;
  editor: BlocksEditor | null;
  onOpenExtensions(): void;
  onInsertCode?(code: string): void;
}

/** Search waits this long after the last keystroke. */
const SEARCH_DELAY_MS = 200;

function isMoreRow(c: CategoryInfo): boolean {
  return c.parent !== undefined && c.parent !== "advanced" && c.name === "more";
}

function rowVisible(c: CategoryInfo, advancedOpen: boolean, expanded: ReadonlySet<CategoryId>): boolean {
  if (c.advanced && !advancedOpen) return false;
  if (isMoreRow(c) && c.parent) return expanded.has(c.parent);
  return true;
}

export function Toolbox({ mode, editor, onOpenExtensions, onInsertCode }: ToolboxProps) {
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [expanded, setExpanded] = useState<ReadonlySet<CategoryId>>(() => new Set());
  const [flyout, setFlyout] = useState<OpenFlyout | null>(null);
  const [snippets, setSnippets] = useState<SnippetView | null>(null);
  const [query, setQuery] = useState("");
  const navRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const searchTimer = useRef<number | undefined>(undefined);

  const codeMode = mode !== "blocks";

  /* ---------------- open flyout state ---------------- */

  useEffect(() => {
    if (!editor) {
      setFlyout(null);
      return;
    }
    setFlyout(editor.getOpenFlyout());
    return editor.onFlyoutChange(setFlyout);
  }, [editor]);

  useEffect(() => {
    setSnippets(null);
    window.clearTimeout(searchTimer.current);
    searchTimer.current = undefined;
    setQuery("");
  }, [mode]);

  useEffect(() => () => window.clearTimeout(searchTimer.current), []);

  const open: OpenFlyout | SnippetView | null = codeMode ? snippets : flyout;
  const selected: CategoryId | null = open?.kind === "category" ? open.id : null;

  // A category opened from anywhere reveals its "more" row and, if needed, the Advanced section.
  useEffect(() => {
    if (!selected) return;
    const info = getCategory(selected);
    if (info.advanced) setAdvancedOpen(true);
    if (getMoreCategory(selected)) {
      setExpanded((prev) => (prev.has(selected) ? prev : new Set(prev).add(selected)));
    }
  }, [selected]);

  /* ---------------- snippet flyout: Escape and outside clicks ---------------- */

  const snippetsRef = useRef<SnippetView | null>(null);
  useEffect(() => {
    snippetsRef.current = snippets;
  }, [snippets]);

  const closeSnippets = useCallback((restoreFocus: boolean) => {
    const current = snippetsRef.current;
    setSnippets(null);
    if (restoreFocus && current?.kind === "category") {
      navRef.current?.querySelector<HTMLButtonElement>(`button[data-category="${current.id}"]`)?.focus();
    }
  }, []);

  useEffect(() => {
    if (!snippets) return;
    const onPointerDown = (e: PointerEvent) => {
      const nav = navRef.current;
      if (nav && e.target instanceof Node && !nav.contains(e.target)) closeSnippets(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeSnippets(true);
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [snippets, closeSnippets]);

  /* ---------------- search ---------------- */

  const runSearch = useCallback(
    (text: string) => {
      window.clearTimeout(searchTimer.current);
      searchTimer.current = undefined;
      const q = text.trim();
      if (codeMode) {
        setSnippets((current) => (q ? { kind: "search", query: q } : current?.kind === "search" ? null : current));
      } else {
        editor?.showSearch(q);
      }
    },
    [codeMode, editor],
  );

  const onSearchChange = (e: ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setQuery(value);
    window.clearTimeout(searchTimer.current);
    searchTimer.current = window.setTimeout(() => runSearch(value), SEARCH_DELAY_MS);
  };

  const onSearchKeyDown = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      runSearch(query);
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      setQuery("");
      runSearch("");
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      listRef.current?.querySelector<HTMLButtonElement>("button")?.focus();
    }
  };

  /* ---------------- rows ---------------- */

  const onRowClick = (c: CategoryInfo) => {
    if (c.kind === "extensions") {
      if (codeMode) setSnippets(null);
      else editor?.closeFlyout();
      onOpenExtensions();
      return;
    }
    if (c.kind === "advanced") {
      setAdvancedOpen((v) => !v);
      return;
    }
    if (getMoreCategory(c.id)) {
      setExpanded((prev) => (prev.has(c.id) ? prev : new Set(prev).add(c.id)));
    }
    window.clearTimeout(searchTimer.current);
    searchTimer.current = undefined;
    setQuery("");
    if (codeMode) {
      setSnippets(selected === c.id ? null : { kind: "category", id: c.id });
      return;
    }
    if (!editor) return;
    if (selected === c.id) editor.closeFlyout();
    else editor.openCategory(c.id);
  };

  /** Up/Down arrows move between rows. */
  const onListKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp" && e.key !== "Home" && e.key !== "End") return;
    const buttons = Array.from(listRef.current?.querySelectorAll<HTMLButtonElement>("button.cb-toolbox__row") ?? []);
    if (buttons.length === 0) return;
    const index = buttons.findIndex((b) => b === document.activeElement);
    let next = index;
    if (e.key === "ArrowDown") next = Math.min(buttons.length - 1, index + 1);
    else if (e.key === "ArrowUp") next = index <= 0 ? -1 : index - 1;
    else if (e.key === "Home") next = 0;
    else next = buttons.length - 1;
    e.preventDefault();
    if (next < 0) navRef.current?.querySelector<HTMLInputElement>(".cb-toolbox__input")?.focus();
    else buttons[next]?.focus();
  };

  const rows: CategoryInfo[] = CATEGORIES.filter((c) => rowVisible(c, advancedOpen, expanded));

  return (
    <nav id="toolbox" ref={navRef} aria-label="Toolbox" className={cx("cb-toolbox", codeMode && "cb-toolbox--code")}>
      <div className="cb-toolbox__search">
        <input
          className="cb-toolbox__input"
          type="text"
          role="searchbox"
          aria-label="Search blocks"
          placeholder="Search..."
          autoComplete="off"
          spellCheck={false}
          value={query}
          onChange={onSearchChange}
          onKeyDown={onSearchKeyDown}
        />
        <span className="cb-toolbox__magnifier" aria-hidden="true">
          <Icon name="search" size={16} />
        </span>
      </div>

      <div ref={listRef} className="cb-toolbox__list" onKeyDown={onListKeyDown}>
        {rows.map((c) => {
          const isSelected = selected === c.id;
          // Only Advanced discloses rows; a category with a "more" row is still expanded only while
          // its own flyout is open (assistive tech and guides read it as "this panel is open").
          const expandedAttr = c.kind === "advanced" ? advancedOpen : undefined;
          const icon = c.kind === "advanced" && advancedOpen ? ADVANCED_EXPANDED_ICON : c.icon;
          return (
            <button
              key={c.id}
              type="button"
              data-category={c.id}
              className={cx(
                "cb-toolbox__row",
                isSelected && "cb-toolbox__row--selected",
                isMoreRow(c) && "cb-toolbox__row--more",
                c.kind === "advanced" && "cb-toolbox__row--advanced",
                c.kind === "extensions" && "cb-toolbox__row--extensions",
              )}
              style={{ "--cat": c.color } as CSSProperties}
              aria-label={c.name}
              // A block category is "expanded" while its flyout of blocks is open.
              aria-expanded={expandedAttr ?? (c.kind === "extensions" ? undefined : isSelected)}
              aria-current={isSelected ? "true" : undefined}
              onClick={() => onRowClick(c)}
            >
              <span className="cb-toolbox__bar" aria-hidden="true" />
              <span className="cb-toolbox__icon" aria-hidden="true" dangerouslySetInnerHTML={{ __html: icon }} />
              <span className="cb-toolbox__label">{c.name}</span>
            </button>
          );
        })}
      </div>

      <div className="cb-toolbox__trash" aria-hidden="true">
        <Icon name="trash" size={44} />
      </div>

      {codeMode && snippets && (
        <SnippetFlyout
          view={snippets}
          mode={mode === "py" ? "py" : "js"}
          onInsert={(code) => onInsertCode?.(code)}
          onClose={() => closeSnippets(false)}
        />
      )}
    </nav>
  );
}
