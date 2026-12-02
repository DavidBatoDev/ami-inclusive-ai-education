import { CardArt } from "../art";
import type { EditorMode, Project } from "../contracts";
import type { Tutorial } from "../tutorials";
import { Icon, type IconName } from "../ui";
import { fullDate, relativeTime } from "./time";

const MODE_ICON: Record<EditorMode, IconName> = { blocks: "blocks", js: "js", py: "python" };

/** The purple "New Project" card. */
export function NewProjectCard({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="home-card home-card--new" aria-label="Creates a new empty project" onClick={onClick}>
      <span className="home-card__plus" aria-hidden="true">
        <svg viewBox="0 0 93 93" width="93" height="93" focusable="false">
          <circle cx="46.5" cy="46.5" r="46.5" fill="#fff" />
          <rect x="17.5" y="39" width="58" height="15" rx="3" fill="currentColor" />
          <rect x="39" y="17.5" width="15" height="58" rx="3" fill="currentColor" />
        </svg>
      </span>
      <span className="home-card__new-label">New Project</span>
    </button>
  );
}

/** A saved project: magenta icon, name and how long ago it was changed. */
export function ProjectCard({ project, now, onOpen }: { project: Project; now: number; onOpen: (p: Project) => void }) {
  return (
    <button
      type="button"
      className="home-card home-card--project"
      aria-label={`Open project ${project.name}`}
      title={`${project.name}\nLast edited ${fullDate(project.updatedAt)}`}
      onClick={() => onOpen(project)}
    >
      <span className="home-card__puzzle" aria-hidden="true">
        <Icon name={MODE_ICON[project.mode] ?? "blocks"} size={48} />
      </span>
      <span className="home-card__name">{project.name}</span>
      <span className="home-card__time">{relativeTime(project.updatedAt, now)}</span>
    </button>
  );
}

/** A tutorial or example card: illustration on top, title underneath, optional ribbon. */
export function ContentCard({ item, onOpen }: { item: Tutorial; onOpen: (t: Tutorial) => void }) {
  return (
    <button type="button" className="home-card home-card--content" aria-label={item.title} onClick={() => onOpen(item)}>
      <span className="home-card__image">
        <CardArt motif={item.art} className="home-card__art" />
      </span>
      <span className="home-card__title">{item.title}</span>
      {item.ribbon && (
        <span className="home-card__ribbon" aria-hidden="true">
          {item.ribbon}
        </span>
      )}
    </button>
  );
}
