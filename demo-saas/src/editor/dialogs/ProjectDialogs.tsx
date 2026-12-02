import { useId, useState } from "react";
import { DEFAULT_PROJECT_NAME } from "../../store/projects";
import { Icon, Modal, ModalButton } from "../../ui";
import { LANGUAGE_LABEL, type ConvertError } from "../types";

/* ------------------------------------------------------------------ */
/* Settings > Project Settings                                         */
/* ------------------------------------------------------------------ */

export interface ProjectSettingsDialogProps {
  open: boolean;
  name: string;
  onClose(): void;
  onSave(name: string): void;
}

export function ProjectSettingsDialog({ open, name, onClose, onSave }: ProjectSettingsDialogProps) {
  const id = useId();
  const [draft, setDraft] = useState(name);
  const [wasOpen, setWasOpen] = useState(false);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setDraft(name);
  }

  const save = () => {
    onSave(draft.replace(/\s+/g, " ").trim() || DEFAULT_PROJECT_NAME);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Project Settings"
      className="ed-settings-dialog"
      actions={
        <ModalButton variant="green" icon="check" iconSide="right" onClick={save}>
          Save
        </ModalButton>
      }
    >
      <label className="mc-field-label" htmlFor={`${id}-name`}>
        Name
      </label>
      <input
        id={`${id}-name`}
        className="mc-input"
        type="text"
        aria-label="Project name"
        maxLength={100}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            save();
          }
        }}
      />
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Settings > Delete Project                                           */
/* ------------------------------------------------------------------ */

export interface DeleteProjectDialogProps {
  open: boolean;
  name: string;
  onClose(): void;
  onConfirm(): void;
}

export function DeleteProjectDialog({ open, name, onClose, onConfirm }: DeleteProjectDialogProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Would you like to delete '${name}'?`}
      className="ed-delete-dialog"
      actions={
        <>
          <ModalButton variant="grey" onClick={onClose}>
            Cancel
          </ModalButton>
          <ModalButton variant="red" icon="trash" iconSide="right" onClick={onConfirm}>
            Delete
          </ModalButton>
        </>
      }
    >
      <p>The project and its version history will be deleted from this browser. You can't undo this.</p>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Bottom bar > GitHub                                                 */
/* ------------------------------------------------------------------ */

export interface GitHubDialogProps {
  open: boolean;
  onClose(): void;
  onDownloadFile(): void;
}

export function GitHubDialog({ open, onClose, onDownloadFile }: GitHubDialogProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Create GitHub repository"
      className="ed-github-dialog"
      actions={
        <>
          <ModalButton variant="grey" onClick={onClose}>
            Close
          </ModalButton>
          <ModalButton
            variant="blue"
            icon="file-download"
            onClick={() => {
              onClose();
              onDownloadFile();
            }}
          >
            Download as File
          </ModalButton>
        </>
      }
    >
      <div className="ed-github">
        <span className="ed-github__icon" aria-hidden="true">
          <Icon name="github" size={36} />
        </span>
        <div>
          <p className="mc-dialog-lead">GitHub isn't connected on this device.</p>
          <p>
            Codebit keeps your projects in this browser and doesn't have access to a GitHub account here. To put this
            project in a repository, download it as a file and add that file to your repository.
          </p>
        </div>
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* View switching errors                                               */
/* ------------------------------------------------------------------ */

const TARGET_LABEL = { blocks: "Blocks", js: "JavaScript", py: "Python" } as const;
const TARGET_NOUN = { blocks: "blocks", js: "JavaScript", py: "Python" } as const;

export interface ConvertErrorDialogProps {
  error: ConvertError | null;
  onStay(): void;
  onDiscard(): void;
}

/** "Unable to convert to Blocks": stay in the code view, or throw the edits away and go to Blocks. */
export function ConvertErrorDialog({ error, onStay, onDiscard }: ConvertErrorDialogProps) {
  if (!error) return null;
  const source = LANGUAGE_LABEL[error.source];
  const where = error.line !== null ? ` at line ${error.line}` : "";
  const toBlocks = error.target === "blocks";
  return (
    <Modal
      open
      onClose={onStay}
      title={`Unable to convert to ${TARGET_LABEL[error.target]}`}
      className="ed-convert-dialog"
      actions={
        <>
          <ModalButton variant="grey" onClick={onStay}>
            Stay in {source}
          </ModalButton>
          {toBlocks && (
            <ModalButton variant="red" onClick={onDiscard}>
              Discard and go to Blocks
            </ModalButton>
          )}
        </>
      }
    >
      <p>
        We can't show your code as {TARGET_NOUN[error.target]} because it has an error{where}: {error.message}.{" "}
        {toBlocks ? `Fix it in ${source} or discard your changes.` : `Fix it in ${source} first.`}
      </p>
    </Modal>
  );
}
