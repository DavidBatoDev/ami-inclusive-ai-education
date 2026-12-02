import { useState } from "react";
import { SimulatorPanel } from "../sim";
import { Icon, cx } from "../ui";
import { MAIN_FILE_NAME, type CodeFile, type TextMode } from "./types";

export interface SimulatorColumnProps {
  /** TypeScript the simulator runs. */
  code: string;
  projectName: string;
  collapsed: boolean;
  onToggleCollapsed(): void;
  /** Language of the code view, or null while the blocks view is shown (no Explorer). */
  explorerMode: TextMode | null;
  openFile: CodeFile;
  onOpenFile(file: CodeFile): void;
}

/**
 * The #simulator column: the board(s) and toolbar, the Explorer bar in the code views, and the
 * collapse tab on its right edge. When collapsed the column shrinks to a strip; the simulator
 * stays mounted (and keeps running) out of sight.
 */
export function SimulatorColumn({
  code,
  projectName,
  collapsed,
  onToggleCollapsed,
  explorerMode,
  openFile,
  onOpenFile,
}: SimulatorColumnProps) {
  const [explorerOpen, setExplorerOpen] = useState(false);
  const toggleLabel = collapsed ? "Show the simulator" : "Hide the simulator";

  return (
    <div id="simulator" className={cx("ed-sim", collapsed && "ed-sim--collapsed")}>
      <div className="ed-sim__content" inert={collapsed} aria-hidden={collapsed || undefined}>
        <SimulatorPanel code={code} projectName={projectName} />
        {explorerMode && (
          <div className="ed-explorer">
            <button
              type="button"
              className="ed-explorer__bar"
              aria-label="Explorer"
              aria-expanded={explorerOpen}
              aria-controls="editor-explorer-files"
              onClick={() => setExplorerOpen((open) => !open)}
            >
              <span className="ed-explorer__title">Explorer</span>
              <Icon name={explorerOpen ? "chevron-up" : "chevron-down"} size={14} />
            </button>
            {explorerOpen && (
              <ul id="editor-explorer-files" className="ed-explorer__files" aria-label="Project files">
                <li>
                  <button
                    type="button"
                    className={cx("ed-explorer__file", openFile === "main" && "ed-explorer__file--active")}
                    aria-current={openFile === "main" ? "true" : undefined}
                    onClick={() => onOpenFile("main")}
                  >
                    <Icon name={explorerMode === "py" ? "python" : "js"} size={16} />
                    <span>{MAIN_FILE_NAME[explorerMode]}</span>
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    className={cx("ed-explorer__file", openFile === "readme" && "ed-explorer__file--active")}
                    aria-current={openFile === "readme" ? "true" : undefined}
                    onClick={() => onOpenFile("readme")}
                  >
                    <Icon name="file" size={16} />
                    <span>README.md</span>
                    <span className="ed-explorer__note">read only</span>
                  </button>
                </li>
              </ul>
            )}
          </div>
        )}
      </div>
      <button
        type="button"
        className="ed-sim__tab"
        aria-label={toggleLabel}
        title={toggleLabel}
        aria-expanded={!collapsed}
        onClick={onToggleCollapsed}
      >
        <Icon name={collapsed ? "chevron-right" : "chevron-left"} size={14} />
      </button>
    </div>
  );
}
