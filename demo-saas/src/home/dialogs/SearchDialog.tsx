import { useId, useMemo, useState, type KeyboardEvent, type ReactNode } from "react";
import { CardArt } from "../../art";
import type { EditorMode, Project } from "../../contracts";
import { useProjects } from "../../store/projects";
import { TUTORIALS, type Tutorial } from "../../tutorials";
import { Icon, Modal, type IconName } from "../../ui";
import { openProject } from "../actions";
import { relativeTime, useNow } from "../time";

export interface SearchDialogProps {
  open: boolean;
  onClose: () => void;
  /** Shows the details dialog of a tutorial or example. */
  onOpenContent: (t: Tutorial) => void;
}

const MODE_ICON: Record<EditorMode, IconName> = { blocks: "blocks", js: "js", py: "python" };

function matches(words: readonly string[], ...fields: (string | undefined)[]): boolean {
  const haystack = fields.filter(Boolean).join(" ").toLowerCase();
  return words.every((w) => haystack.includes(w));
}

/** Search across the saved projects, tutorials and examples; results update as you type. */
export function SearchDialog({ open, onClose, onOpenContent }: SearchDialogProps) {
  return open ? <SearchPanel onClose={onClose} onOpenContent={onOpenContent} /> : null;
}

function SearchPanel({ onClose, onOpenContent }: { onClose: () => void; onOpenContent: (t: Tutorial) => void }) {
  const projects = useProjects();
  const now = useNow();
  const uid = useId();
  const [query, setQuery] = useState("");

  const words = useMemo(() => query.toLowerCase().split(/\s+/).filter(Boolean), [query]);
  const foundProjects = useMemo(() => projects.filter((p) => matches(words, p.name)), [projects, words]);
  const foundTutorials = useMemo(
    () => TUTORIALS.filter((t) => t.kind === "tutorial" && matches(words, t.title, t.description, ...(t.keywords ?? []))),
    [words],
  );
  const foundExamples = useMemo(
    () => TUTORIALS.filter((t) => t.kind === "example" && matches(words, t.title, t.description, ...(t.keywords ?? []))),
    [words],
  );
  const total = foundProjects.length + foundTutorials.length + foundExamples.length;

  const openFound = (p: Project) => {
    onClose();
    openProject(p.id);
  };
  const showContent = (t: Tutorial) => {
    onClose();
    onOpenContent(t);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    if (foundProjects[0]) openFound(foundProjects[0]);
    else if (foundTutorials[0]) showContent(foundTutorials[0]);
    else if (foundExamples[0]) showContent(foundExamples[0]);
  };

  const resultsId = `${uid}-results`;

  return (
    <Modal open onClose={onClose} title="Search" size="large" className="home-search">
      <div className="home-search__field">
        <Icon name="search" size={18} className="home-search__icon" />
        <input
          type="search"
          className="mc-input home-search__input"
          placeholder="Search projects, tutorials and examples"
          aria-label="Search"
          aria-controls={resultsId}
          value={query}
          autoComplete="off"
          spellCheck={false}
          data-autofocus
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={onKeyDown}
        />
      </div>
      <p className="mc-sr-only" aria-live="polite">
        {query ? `${total} result${total === 1 ? "" : "s"}` : ""}
      </p>
      <div id={resultsId} className="home-search__results">
        {total === 0 ? (
          <p className="home-search__empty">No results for "{query.trim()}". Try another word, like "music" or "radio".</p>
        ) : (
          <>
            <ResultGroup title="My Projects" count={foundProjects.length}>
              {foundProjects.map((p) => (
                <li key={p.id}>
                  <button type="button" className="home-result" aria-label={`Open project ${p.name}`} onClick={() => openFound(p)}>
                    <span className="home-result__icon" aria-hidden="true">
                      <Icon name={MODE_ICON[p.mode] ?? "blocks"} size={28} />
                    </span>
                    <span className="home-result__text">
                      <span className="home-result__title">{p.name}</span>
                      <span className="home-result__meta">Edited {relativeTime(p.updatedAt, now)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ResultGroup>
            <ResultGroup title="Tutorials" count={foundTutorials.length}>
              {foundTutorials.map((t) => (
                <ContentResult key={t.id} item={t} onSelect={showContent} />
              ))}
            </ResultGroup>
            <ResultGroup title="Examples" count={foundExamples.length}>
              {foundExamples.map((t) => (
                <ContentResult key={t.id} item={t} onSelect={showContent} />
              ))}
            </ResultGroup>
          </>
        )}
      </div>
    </Modal>
  );
}

function ResultGroup({ title, count, children }: { title: string; count: number; children: ReactNode }) {
  const id = useId();
  if (count === 0) return null;
  return (
    <section className="home-search__group" aria-labelledby={id}>
      <h3 id={id} className="home-search__heading">
        {title} <span className="home-search__count">{count}</span>
      </h3>
      <ul className="home-search__list">{children}</ul>
    </section>
  );
}

function ContentResult({ item, onSelect }: { item: Tutorial; onSelect: (t: Tutorial) => void }) {
  return (
    <li>
      <button type="button" className="home-result" aria-label={item.title} onClick={() => onSelect(item)}>
        <span className="home-result__thumb" aria-hidden="true">
          <CardArt motif={item.art} />
        </span>
        <span className="home-result__text">
          <span className="home-result__title">{item.title}</span>
          <span className="home-result__meta">{item.description}</span>
        </span>
      </button>
    </li>
  );
}
