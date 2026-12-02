import { useId, useRef, useState, type DragEvent, type FormEvent } from "react";
import { Icon, Modal, ModalButton, cx, type IconName } from "../../ui";
import { importProjectFile, importShareLink } from "../actions";

export interface ImportDialogProps {
  open: boolean;
  onClose: () => void;
}

/** Import: open a project file from the computer, or a shared project link. */
export function ImportDialog({ open, onClose }: ImportDialogProps) {
  return open ? <ImportPanel onClose={onClose} /> : null;
}

function errorText(e: unknown): string {
  return e instanceof Error && e.message ? e.message : "This project could not be imported.";
}

function ImportPanel({ onClose }: { onClose: () => void }) {
  const [view, setView] = useState<"choose" | "url">("choose");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [link, setLink] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const uid = useId();
  const formId = `${uid}-url`;
  const errorId = `${uid}-error`;

  const importFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setBusy(true);
    try {
      await importProjectFile(file);
      onClose();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    void importFile(e.dataTransfer.files[0]);
  };

  const submitLink = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    try {
      importShareLink(link);
      onClose();
    } catch (err) {
      setError(errorText(err));
    }
  };

  const errorBox = error && (
    <p id={errorId} className="home-error" role="alert">
      <Icon name="exclamation-circle" size={18} />
      <span>{error}</span>
    </p>
  );

  if (view === "url") {
    return (
      <Modal
        key="url"
        open
        onClose={onClose}
        title="Open a shared project"
        className="home-import"
        actions={
          <>
            <ModalButton
              variant="grey"
              onClick={() => {
                setView("choose");
                setError(null);
              }}
            >
              Back
            </ModalButton>
            <ModalButton variant="green" icon="check" iconSide="right" type="submit" form={formId} disabled={!link.trim()}>
              Go ahead!
            </ModalButton>
          </>
        }
      >
        <form id={formId} onSubmit={submitLink}>
          <label className="mc-field-label" htmlFor={`${uid}-link`}>
            Paste the link to a shared project.
          </label>
          <input
            id={`${uid}-link`}
            className="mc-input"
            type="text"
            inputMode="url"
            value={link}
            placeholder={`${window.location.origin}/editor#pub:...`}
            aria-label="Share link"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
            autoComplete="off"
            spellCheck={false}
            data-autofocus
            onChange={(e) => {
              setLink(e.target.value);
              if (error) setError(null);
            }}
          />
          {errorBox}
        </form>
      </Modal>
    );
  }

  return (
    <>
    <Modal key="choose" open onClose={onClose} title="Import" className="home-import">
      <div
        className={cx("home-import__choices", dragging && "home-import__choices--drop")}
        onDragOver={(e) => {
          if (!e.dataTransfer.types.includes("Files")) return;
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
      >
        <ImportChoice
          icon="upload"
          title="Import File..."
          description="Open a .json project file saved from Codebit, or drop it here."
          disabled={busy}
          onClick={() => {
            setError(null);
            fileRef.current?.click();
          }}
        />
        <ImportChoice
          icon="link"
          title="Import URL..."
          description="Open a project someone shared with you as a link."
          disabled={busy}
          onClick={() => {
            setError(null);
            setView("url");
          }}
        />
      </div>
      {errorBox}
    </Modal>
    {/* Outside the dialog so the dialog's initial focus never lands on it. */}
    <input
      ref={fileRef}
      type="file"
      accept=".json,application/json"
      className="mc-sr-only"
      tabIndex={-1}
      aria-hidden="true"
      onChange={(e) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        void importFile(file);
      }}
    />
    </>
  );
}

function ImportChoice({
  icon,
  title,
  description,
  disabled,
  onClick,
}: {
  icon: IconName;
  title: string;
  description: string;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button type="button" className="home-import__choice" aria-label={title} disabled={disabled} onClick={onClick}>
      <span className="home-import__choice-icon" aria-hidden="true">
        <Icon name={icon} size={28} />
      </span>
      <span className="home-import__choice-title">{title}</span>
      <span className="home-import__choice-text">{description}</span>
    </button>
  );
}
