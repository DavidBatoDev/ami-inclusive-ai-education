import { useEffect, useId, useRef, useState } from "react";
import { encodeShareLink } from "../../app/share";
import type { Project } from "../../contracts";
import { Modal, ModalButton, toast } from "../../ui";

export interface ShareDialogProps {
  open: boolean;
  onClose(): void;
  /** Returns the latest project (pending edits saved). */
  getProject(): Project;
  onRename(name: string): void;
}

async function copyText(text: string, fallbackInput: HTMLInputElement | null): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    if (!fallbackInput) return false;
    fallbackInput.focus();
    fallbackInput.select();
    try {
      return document.execCommand("copy");
    } catch {
      return false;
    }
  }
}

/** Header > Share: names the project, then creates a link that opens a copy of it. */
export function ShareDialog({ open, onClose, getProject, onRename }: ShareDialogProps) {
  const id = useId();
  const [name, setName] = useState("");
  const [link, setLink] = useState<string | null>(null);
  const [wasOpen, setWasOpen] = useState(false);
  const linkInput = useRef<HTMLInputElement>(null);

  // Start fresh every time the dialog opens.
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setName(getProject().name);
      setLink(null);
    }
  }

  const share = () => {
    const clean = name.replace(/\s+/g, " ").trim();
    if (clean && clean !== getProject().name) onRename(clean);
    const project = getProject();
    setLink(encodeShareLink(clean ? { ...project, name: clean } : project));
  };

  useEffect(() => {
    if (link) linkInput.current?.select();
  }, [link]);

  const copy = async () => {
    if (!link) return;
    if (await copyText(link, linkInput.current)) toast("Link copied", "success");
    else toast("Select the link and copy it with Ctrl + C.", "warning");
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Share Project"
      className="ed-share-dialog"
      actions={
        link ? (
          <ModalButton variant="primary" onClick={onClose}>
            Done
          </ModalButton>
        ) : (
          <ModalButton variant="primary" icon="share" iconSide="right" onClick={share}>
            Share
          </ModalButton>
        )
      }
    >
      <label className="mc-field-label" htmlFor={`${id}-name`}>
        Name your project
      </label>
      <input
        id={`${id}-name`}
        className="mc-input"
        type="text"
        aria-label="Project name"
        value={name}
        maxLength={100}
        readOnly={link !== null}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !link) {
            e.preventDefault();
            share();
          }
        }}
      />
      {link ? (
        <div className="ed-share__result">
          <p>Anyone with this link can open a copy of your project in Codebit.</p>
          <div className="ed-share__link">
            <input
              ref={linkInput}
              className="mc-input ed-share__input"
              type="text"
              readOnly
              aria-label="Share link"
              value={link}
              onFocus={(e) => e.currentTarget.select()}
            />
            <ModalButton variant="blue" icon="copy" onClick={copy}>
              Copy
            </ModalButton>
          </div>
        </div>
      ) : (
        <p className="ed-share__hint">
          You'll get a link that opens a copy of this project, with its blocks and code, in any browser. Your project
          itself stays in this browser.
        </p>
      )}
    </Modal>
  );
}
