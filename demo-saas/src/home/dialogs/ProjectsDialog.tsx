import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { EditorMode, Project } from "../../contracts";
import { deleteProject, duplicateProject, useProjects } from "../../store/projects";
import { Icon, Modal, ModalButton, cx, toast, type IconName } from "../../ui";
import { openProject } from "../actions";
import { fullDate, relativeTime, useNow } from "../time";

export interface ProjectsDialogProps {
  open: boolean;
  onClose: () => void;
  /** Opens the "Create a Project" dialog. */
  onNewProject: () => void;
}

type SortKey = "modified" | "name";
type ViewKind = "grid" | "list";

const MODE_ICON: Record<EditorMode, IconName> = { blocks: "blocks", js: "js", py: "python" };
const MODE_LABEL: Record<EditorMode, string> = { blocks: "Blocks", js: "JavaScript", py: "Python" };

const VIEW_KEY = "mb.home.projectsView";

function readView(): ViewKind {
  try {
    return window.localStorage.getItem(VIEW_KEY) === "list" ? "list" : "grid";
  } catch {
    return "grid";
  }
}

function writeView(view: ViewKind): void {
  try {
    window.localStorage.setItem(VIEW_KEY, view);
  } catch {
    // Storage can be unavailable (private mode); the choice then lasts for this visit only.
  }
}

function GridIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <rect x="1" y="1" width="6" height="6" rx="1.2" fill="currentColor" />
      <rect x="9" y="1" width="6" height="6" rx="1.2" fill="currentColor" />
      <rect x="1" y="9" width="6" height="6" rx="1.2" fill="currentColor" />
      <rect x="9" y="9" width="6" height="6" rx="1.2" fill="currentColor" />
    </svg>
  );
}

/** "My Projects": every saved project, with grid/list views, sorting and bulk Open / Duplicate / Delete. */
export function ProjectsDialog({ open, onClose, onNewProject }: ProjectsDialogProps) {
  return open ? <ProjectsManager onClose={onClose} onNewProject={onNewProject} /> : null;
}

function ProjectsManager({ onClose, onNewProject }: { onClose: () => void; onNewProject: () => void }) {
  const projects = useProjects();
  const now = useNow();
  const uid = useId();
  const [sort, setSort] = useState<SortKey>("modified");
  const [view, setView] = useState<ViewKind>(readView);
  const [selected, setSelected] = useState<ReadonlySet<string>>(() => new Set());
  const [confirming, setConfirming] = useState(false);
  const selectAllRef = useRef<HTMLInputElement>(null);

  // Forget selections of projects that no longer exist (deleted here or in another tab).
  useEffect(() => {
    setSelected((prev) => {
      const ids = new Set(projects.map((p) => p.id));
      const next = new Set([...prev].filter((id) => ids.has(id)));
      return next.size === prev.size ? prev : next;
    });
  }, [projects]);

  const sorted = useMemo(() => {
    if (sort === "modified") return projects;
    return [...projects].sort(
      (a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" }) || b.updatedAt - a.updatedAt,
    );
  }, [projects, sort]);

  const selectedProjects = sorted.filter((p) => selected.has(p.id));
  const count = selectedProjects.length;
  const allSelected = sorted.length > 0 && count === sorted.length;

  useEffect(() => {
    if (selectAllRef.current) selectAllRef.current.indeterminate = count > 0 && !allSelected;
  }, [count, allSelected]);

  const toggle = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const changeView = (next: ViewKind) => {
    setView(next);
    writeView(next);
  };

  const open = (p: Project) => {
    onClose();
    openProject(p.id);
  };

  const duplicate = () => {
    const copies = selectedProjects.map((p) => duplicateProject(p.id));
    setSelected(new Set());
    toast(copies.length === 1 ? `Created "${copies[0].name}"` : `Duplicated ${copies.length} projects`, "success");
  };

  const remove = () => {
    for (const p of selectedProjects) deleteProject(p.id);
    toast(count === 1 ? `Deleted "${selectedProjects[0].name}"` : `Deleted ${count} projects`);
    setSelected(new Set());
    setConfirming(false);
  };

  return (
    <>
      <Modal open onClose={onClose} title="My Projects" size="large" className="home-pm">
        <div className="home-pm__toolbar" role="toolbar" aria-label="Projects">
          <div className="home-pm__toolbar-left">
            {sorted.length > 0 && (
              <label className="home-pm__select-all">
                <input
                  ref={selectAllRef}
                  type="checkbox"
                  checked={allSelected}
                  aria-label="Select all projects"
                  onChange={() => setSelected(allSelected ? new Set() : new Set(sorted.map((p) => p.id)))}
                />
              </label>
            )}
            {count > 0 ? (
              <>
                <span className="home-pm__count" aria-live="polite">
                  {count} selected
                </span>
                <button
                  type="button"
                  className="home-tool-btn"
                  disabled={count !== 1}
                  onClick={() => open(selectedProjects[0])}
                >
                  <Icon name="external-link" size={16} />
                  <span>Open</span>
                </button>
                <button type="button" className="home-tool-btn" onClick={duplicate}>
                  <Icon name="copy" size={16} />
                  <span>Duplicate</span>
                </button>
                <button type="button" className="home-tool-btn home-tool-btn--danger" onClick={() => setConfirming(true)}>
                  <Icon name="trash" size={16} />
                  <span>Delete</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                className="home-tool-btn home-tool-btn--primary"
                onClick={() => {
                  onClose();
                  onNewProject();
                }}
              >
                <Icon name="plus" size={16} />
                <span>New Project</span>
              </button>
            )}
          </div>
          <div className="home-pm__toolbar-right">
            <label className="home-pm__sort" htmlFor={`${uid}-sort`}>
              <span className="mc-sr-only">Sort by</span>
              <select
                id={`${uid}-sort`}
                className="home-select home-select--small"
                aria-label="Sort projects"
                value={sort}
                onChange={(e) => setSort(e.target.value === "name" ? "name" : "modified")}
              >
                <option value="modified">Last modified</option>
                <option value="name">Name</option>
              </select>
            </label>
            <div className="home-pm__views" role="group" aria-label="View">
              <button
                type="button"
                className={cx("home-pm__view", view === "grid" && "home-pm__view--active")}
                aria-label="Grid view"
                aria-pressed={view === "grid"}
                onClick={() => changeView("grid")}
              >
                <GridIcon />
              </button>
              <button
                type="button"
                className={cx("home-pm__view", view === "list" && "home-pm__view--active")}
                aria-label="List view"
                aria-pressed={view === "list"}
                onClick={() => changeView("list")}
              >
                <Icon name="list" size={16} />
              </button>
            </div>
          </div>
        </div>

        {sorted.length === 0 ? (
          <div className="home-pm__empty">
            <p>You don't have any projects yet.</p>
            <ModalButton
              variant="primary"
              icon="plus"
              onClick={() => {
                onClose();
                onNewProject();
              }}
            >
              New Project
            </ModalButton>
          </div>
        ) : view === "grid" ? (
          <ul className="home-pm__grid" aria-label="Projects">
            {sorted.map((p) => {
              const isSelected = selected.has(p.id);
              return (
                <li key={p.id} className={cx("home-pm__tile", isSelected && "home-pm__tile--selected")}>
                  <button
                    type="button"
                    className="home-pm__open"
                    aria-label={`Open project ${p.name}`}
                    title={`Last edited ${fullDate(p.updatedAt)}`}
                    onClick={() => open(p)}
                  >
                    <span className="home-pm__tile-icon" aria-hidden="true">
                      <Icon name={MODE_ICON[p.mode] ?? "blocks"} size={36} />
                    </span>
                    <span className="home-pm__tile-name">{p.name}</span>
                    <span className="home-pm__tile-time">{relativeTime(p.updatedAt, now)}</span>
                  </button>
                  <input
                    type="checkbox"
                    className="home-pm__check"
                    checked={isSelected}
                    aria-label={`Select ${p.name}`}
                    onChange={() => toggle(p.id)}
                  />
                </li>
              );
            })}
          </ul>
        ) : (
          <table className="home-pm__table">
            <thead>
              <tr>
                <th scope="col" className="home-pm__col-check">
                  <span className="mc-sr-only">Selected</span>
                </th>
                <th scope="col">Name</th>
                <th scope="col">Last modified</th>
                <th scope="col">Code</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((p) => {
                const isSelected = selected.has(p.id);
                return (
                  <tr key={p.id} className={cx(isSelected && "home-pm__row--selected")}>
                    <td className="home-pm__col-check">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        aria-label={`Select ${p.name}`}
                        onChange={() => toggle(p.id)}
                      />
                    </td>
                    <td>
                      <button
                        type="button"
                        className="home-pm__row-open"
                        aria-label={`Open project ${p.name}`}
                        onClick={() => open(p)}
                      >
                        <Icon name={MODE_ICON[p.mode] ?? "blocks"} size={20} />
                        <span>{p.name}</span>
                      </button>
                    </td>
                    <td title={fullDate(p.updatedAt)}>{relativeTime(p.updatedAt, now)}</td>
                    <td>{MODE_LABEL[p.mode] ?? "Blocks"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </Modal>

      <Modal
        open={confirming}
        onClose={() => setConfirming(false)}
        size="small"
        title={count === 1 ? "Delete project?" : `Delete ${count} projects?`}
        className="home-confirm"
        actions={
          <>
            <ModalButton variant="grey" onClick={() => setConfirming(false)}>
              Cancel
            </ModalButton>
            <ModalButton variant="red" icon="trash" iconSide="right" onClick={remove}>
              Delete
            </ModalButton>
          </>
        }
      >
        <p>
          {count === 1
            ? `"${selectedProjects[0]?.name ?? ""}" will be deleted from this browser.`
            : `These ${count} projects will be deleted from this browser.`}{" "}
          This cannot be undone.
        </p>
      </Modal>
    </>
  );
}
