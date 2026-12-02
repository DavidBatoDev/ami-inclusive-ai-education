import { useId, useMemo, useState } from "react";
import { Icon, Modal, cx, toast } from "../../ui";
import { EXTENSIONS, ExtensionArt, getExtension } from "../extensions";

export interface ExtensionsDialogProps {
  open: boolean;
  onClose(): void;
  /** Ids of the extensions added to the project. */
  added: readonly string[];
  onChange(added: string[]): void;
}

/** Settings > Extensions: a searchable gallery; each card adds or removes an extension. */
export function ExtensionsDialog({ open, onClose, added, onChange }: ExtensionsDialogProps) {
  const id = useId();
  const [query, setQuery] = useState("");
  const [wasOpen, setWasOpen] = useState(false);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setQuery("");
  }

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return EXTENSIONS;
    return EXTENSIONS.filter((e) => e.name.toLowerCase().includes(q) || e.description.toLowerCase().includes(q));
  }, [query]);

  const toggle = (extId: string) => {
    const info = getExtension(extId);
    if (!info) return;
    if (added.includes(extId)) {
      onChange(added.filter((x) => x !== extId));
      toast(`${info.name} removed`);
    } else {
      onChange([...added, extId]);
      toast(`${info.name} added`, "success");
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Extensions" size="large" className="ed-extensions-dialog">
      <div className="ed-ext-search">
        <input
          id={`${id}-search`}
          className="mc-input ed-ext-search__input"
          type="search"
          role="searchbox"
          aria-label="Search extensions"
          placeholder="Search..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <span className="ed-ext-search__icon" aria-hidden="true">
          <Icon name="search" size={18} />
        </span>
      </div>
      {results.length === 0 ? (
        <p className="ed-ext-empty" role="status">
          No extensions match "{query.trim()}".
        </p>
      ) : (
        <ul className="ed-ext-grid" aria-label="Extensions">
          {results.map((ext) => {
            const isAdded = added.includes(ext.id);
            return (
              <li key={ext.id} className={cx("ed-ext-card", isAdded && "ed-ext-card--added")}>
                <div className="ed-ext-card__art" style={{ background: ext.color }}>
                  <ExtensionArt id={ext.id} color={ext.color} />
                </div>
                <div className="ed-ext-card__body">
                  <h3 className="ed-ext-card__name">{ext.name}</h3>
                  <p className="ed-ext-card__desc">{ext.description}</p>
                </div>
                <button
                  type="button"
                  className={cx("ed-ext-card__button", isAdded && "ed-ext-card__button--added")}
                  aria-pressed={isAdded}
                  aria-label={`${isAdded ? "Added" : "Add"} ${ext.name}`}
                  title={isAdded ? `Remove ${ext.name} from this project` : `Add ${ext.name} to this project`}
                  onClick={() => toggle(ext.id)}
                >
                  {isAdded && <Icon name="check" size={14} />}
                  {isAdded ? "Added" : "Add"}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Modal>
  );
}
