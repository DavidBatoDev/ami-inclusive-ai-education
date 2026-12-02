import { useEffect, useRef, useState, type ChangeEvent, type KeyboardEvent } from "react";
import { DEFAULT_PROJECT_NAME } from "../store/projects";
import { Icon, Menu, MenuItem, Tooltip, cx, type IconName } from "../ui";

const RENAME_DEBOUNCE_MS = 300;

export interface BottomBarProps {
  /** The simulator is collapsed: the Download button shrinks to an icon. */
  compact: boolean;
  projectName: string;
  onRename(name: string): void;
  onDownload(): void;
  onConnectDevice(): void;
  onDownloadFile(): void;
  onDownloadHelp(): void;
  onSave(): void;
  onGitHub(): void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo(): void;
  onRedo(): void;
  onZoomIn(): void;
  onZoomOut(): void;
}

function normalizeName(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

interface BarButtonProps {
  icon: IconName;
  label: string;
  onClick(): void;
  disabled?: boolean;
  className?: string;
}

/** 44x40 blue icon button with a tooltip. */
function BarButton({ icon, label, onClick, disabled, className }: BarButtonProps) {
  return (
    <Tooltip content={label} placement="top" disabled={disabled}>
      <button
        type="button"
        className={cx("ed-barbtn", className)}
        aria-label={label}
        disabled={disabled}
        onClick={onClick}
      >
        <Icon name={icon} size={18} />
      </button>
    </Tooltip>
  );
}

/** #editorBottomBar: Download (+ more menu), project name with Save, GitHub, undo/redo and zoom. */
export function BottomBar({
  compact,
  projectName,
  onRename,
  onDownload,
  onConnectDevice,
  onDownloadFile,
  onDownloadHelp,
  onSave,
  onGitHub,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onZoomIn,
  onZoomOut,
}: BottomBarProps) {
  const [draft, setDraft] = useState(projectName);
  const [moreOpen, setMoreOpen] = useState(false);
  const [moreButton, setMoreButton] = useState<HTMLButtonElement | null>(null);
  const focused = useRef(false);
  const renameTimer = useRef<number | undefined>(undefined);

  // Follow renames made elsewhere (Project Settings, Share) unless the user is typing.
  useEffect(() => {
    if (!focused.current) setDraft(projectName);
  }, [projectName]);

  useEffect(() => () => window.clearTimeout(renameTimer.current), []);

  const commit = (value: string) => {
    const name = normalizeName(value);
    if (name && name !== projectName) onRename(name);
  };

  const onChange = (e: ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setDraft(value);
    window.clearTimeout(renameTimer.current);
    renameTimer.current = window.setTimeout(() => commit(value), RENAME_DEBOUNCE_MS);
  };

  const onBlur = () => {
    focused.current = false;
    window.clearTimeout(renameTimer.current);
    const name = normalizeName(draft) || DEFAULT_PROJECT_NAME;
    setDraft(name);
    if (name !== projectName) onRename(name);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      e.currentTarget.blur();
    } else if (e.key === "Escape") {
      e.preventDefault();
      window.clearTimeout(renameTimer.current);
      setDraft(projectName);
      e.currentTarget.blur();
    }
  };

  return (
    <div id="editorBottomBar" className={cx("ed-bottombar", compact && "ed-bottombar--compact")} role="region" aria-label="Editor tools">
      <div className="ed-bottombar__download">
        <div className="ed-download">
          <button
            id="downloadButton"
            type="button"
            className="ed-download__main"
            aria-label="Download"
            title="Download your project"
            onClick={onDownload}
          >
            {compact ? <Icon name="download" size={22} /> : <span className="ed-download__label">Download</span>}
          </button>
          <button
            ref={setMoreButton}
            type="button"
            className="ed-download__more"
            aria-label="More download options"
            title="More..."
            aria-haspopup="menu"
            aria-expanded={moreOpen}
            onClick={() => setMoreOpen((open) => !open)}
          >
            <Icon name="ellipsis-h" size={30} />
          </button>
        </div>
        <Menu
          open={moreOpen}
          onClose={() => setMoreOpen(false)}
          anchor={moreButton}
          align="left"
          placement="above"
          offset={1}
          className="ed-download-menu"
          aria-label="Download options"
        >
          <MenuItem icon="link" label="Connect Device" onClick={onConnectDevice} />
          <MenuItem icon="file-download" label="Download as File" onClick={onDownloadFile} />
          <MenuItem icon="help" label="Help" onClick={onDownloadHelp} />
        </Menu>
      </div>

      <div className="ed-bottombar__project">
        <div className="ed-projectname">
          <input
            id="projectNameInput"
            className="ed-projectname__input"
            type="text"
            aria-label="Type a name for your project"
            placeholder="Pick a name..."
            autoComplete="off"
            spellCheck={false}
            maxLength={100}
            value={draft}
            onFocus={() => {
              focused.current = true;
            }}
            onChange={onChange}
            onBlur={onBlur}
            onKeyDown={onKeyDown}
          />
          <BarButton icon="save" label="Save" onClick={onSave} className="ed-barbtn--attached" />
        </div>
        <BarButton icon="github" label="Create GitHub repository" onClick={onGitHub} className="ed-barbtn--single" />
      </div>

      <div className="ed-bottombar__spacer" />

      <div className="ed-btngroup" role="group" aria-label="Undo and redo">
        <BarButton icon="undo" label="Undo" onClick={onUndo} disabled={!canUndo} className="ed-barbtn--first" />
        <BarButton icon="redo" label="Redo" onClick={onRedo} disabled={!canRedo} className="ed-barbtn--last" />
      </div>
      <div className="ed-btngroup" role="group" aria-label="Zoom">
        <BarButton icon="zoom-out" label="Zoom Out" onClick={onZoomOut} className="ed-barbtn--first" />
        <BarButton icon="zoom-in" label="Zoom In" onClick={onZoomIn} className="ed-barbtn--last" />
      </div>
    </div>
  );
}
