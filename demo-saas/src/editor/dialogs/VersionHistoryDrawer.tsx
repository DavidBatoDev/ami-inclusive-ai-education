import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { ProjectVersion } from "../../contracts";
import { listVersions, useProjects } from "../../store/projects";
import { Icon } from "../../ui";
import { formatDateTime, formatRelative } from "../time";

export interface VersionHistoryDrawerProps {
  open: boolean;
  projectId: string;
  onClose(): void;
  onRestore(version: ProjectVersion): void;
}

function summarize(v: ProjectVersion): string {
  const lines = v.code.split("\n").filter((l) => l.trim()).length;
  if (lines === 0) return "Empty program";
  return lines === 1 ? "1 line of code" : `${lines} lines of code`;
}

/** Settings > Version History: a right-side drawer listing the project's snapshots, newest first. */
export function VersionHistoryDrawer({ open, projectId, onClose, onRestore }: VersionHistoryDrawerProps) {
  // Re-render whenever the store changes (new snapshots, restores).
  useProjects();
  const titleId = useId();
  const panelRef = useRef<HTMLElement>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!open) return;
    setNow(Date.now());
    panelRef.current?.focus({ preventScroll: true });
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || document.body.classList.contains("mc-modal-open")) return;
      e.preventDefault();
      onClose();
    };
    const tick = window.setInterval(() => setNow(Date.now()), 30_000);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearInterval(tick);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;
  const versions = listVersions(projectId);

  return createPortal(
    <aside ref={panelRef} className="ed-history" role="dialog" aria-labelledby={titleId} tabIndex={-1}>
      <div className="ed-history__header">
        <h2 id={titleId} className="ed-history__title">
          Version History
        </h2>
        <button type="button" className="ed-history__close" aria-label="Close" title="Close" onClick={onClose}>
          <Icon name="close-circle" size={30} />
        </button>
      </div>
      <p className="ed-history__intro">
        A version is saved when you open the project and every 5 minutes while you edit. Restoring a version keeps a
        copy of what you have now.
      </p>
      {versions.length === 0 ? (
        <p className="ed-history__empty">No versions have been saved yet.</p>
      ) : (
        <ol className="ed-history__list">
          {versions.map((v, i) => {
            const when = formatRelative(v.savedAt, now);
            return (
              <li key={v.id} className="ed-history__item">
                <span className="ed-history__dot" aria-hidden="true">
                  <Icon name="history" size={16} />
                </span>
                <div className="ed-history__meta">
                  <span className="ed-history__time" title={formatDateTime(v.savedAt)}>
                    {when}
                    {i === 0 && <span className="ed-history__badge">Latest</span>}
                  </span>
                  <span className="ed-history__name">{v.name}</span>
                  <span className="ed-history__summary">{summarize(v)}</span>
                </div>
                <button
                  type="button"
                  className="ed-history__restore"
                  aria-label={`Restore the version from ${when}`}
                  onClick={() => onRestore(v)}
                >
                  Restore
                </button>
              </li>
            );
          })}
        </ol>
      )}
    </aside>,
    document.body,
  );
}
