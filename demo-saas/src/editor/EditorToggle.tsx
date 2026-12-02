import { useRef, useState, type KeyboardEvent } from "react";
import type { EditorMode } from "../contracts";
import { Icon, Menu, MenuItem, cx } from "../ui";
import { LANGUAGE_LABEL, type TextMode } from "./types";

export interface EditorToggleProps {
  mode: EditorMode;
  /** Text language shown next to "Blocks" while the blocks view is active. */
  textMode: TextMode;
  onSelect(mode: EditorMode): void;
}

/**
 * The centre pill of the editor header: [Blocks | JavaScript/Python | ▾].
 * The two views are tabs (role="tab"); the chevron opens the language menu.
 */
export function EditorToggle({ mode, textMode, onSelect }: EditorToggleProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [moreButton, setMoreButton] = useState<HTMLButtonElement | null>(null);
  const blocksTab = useRef<HTMLButtonElement>(null);
  const codeTab = useRef<HTMLButtonElement>(null);
  const codeActive = mode !== "blocks";
  const language: TextMode = mode === "js" || mode === "py" ? mode : textMode;

  const onTabKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    let target: HTMLButtonElement | null = null;
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      target = e.currentTarget === blocksTab.current ? codeTab.current : blocksTab.current;
    } else if (e.key === "Home") {
      target = blocksTab.current;
    } else if (e.key === "End") {
      target = codeTab.current;
    }
    if (target) {
      e.preventDefault();
      target.focus();
    }
  };

  return (
    <div className={cx("ed-toggle", codeActive && "ed-toggle--code", menuOpen && "ed-toggle--menu-open")}>
      <span className="ed-toggle__highlight" aria-hidden="true" />
      <div role="tablist" aria-label="Editor view" className="ed-toggle__tabs">
        <button
          ref={blocksTab}
          type="button"
          role="tab"
          id="editor-tab-blocks"
          aria-selected={!codeActive}
          aria-controls="blocksArea"
          tabIndex={codeActive ? -1 : 0}
          className={cx("ed-toggle__tab", !codeActive && "ed-toggle__tab--active")}
          onClick={() => onSelect("blocks")}
          onKeyDown={onTabKeyDown}
        >
          <Icon name="blocks" size={16} />
          <span className="ed-toggle__label">Blocks</span>
        </button>
        <button
          ref={codeTab}
          type="button"
          role="tab"
          id="editor-tab-code"
          aria-selected={codeActive}
          aria-controls="codeArea"
          tabIndex={codeActive ? 0 : -1}
          className={cx("ed-toggle__tab", codeActive && "ed-toggle__tab--active")}
          onClick={() => onSelect(language)}
          onKeyDown={onTabKeyDown}
        >
          <Icon name={language === "py" ? "python" : "js"} size={18} />
          <span className="ed-toggle__label">{LANGUAGE_LABEL[language]}</span>
        </button>
      </div>
      <button
        ref={setMoreButton}
        type="button"
        className="ed-toggle__more"
        aria-label="Choose a language"
        title="Choose a language"
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen((open) => !open)}
      >
        <Icon name="chevron-down" size={18} />
      </button>
      <Menu
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        anchor={moreButton}
        align="right"
        offset={1}
        className="ed-lang-menu"
        aria-label="Languages"
      >
        <MenuItem icon="js" label="JavaScript" checked={language === "js"} onClick={() => onSelect("js")} />
        <MenuItem icon="python" label="Python" checked={language === "py"} onClick={() => onSelect("py")} />
      </Menu>
    </div>
  );
}
