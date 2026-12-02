import { useId, useState, type FormEvent } from "react";
import type { EditorMode } from "../../contracts";
import { Icon, Modal, ModalButton, cx } from "../../ui";
import { createAndOpenProject } from "../actions";

export interface CreateProjectDialogProps {
  open: boolean;
  onClose: () => void;
}

const CODE_OPTIONS: readonly { value: EditorMode; label: string }[] = [
  { value: "blocks", label: "Blocks, JavaScript, and Python" },
  { value: "js", label: "JavaScript only" },
  { value: "py", label: "Python only" },
];

/** "Create a Project": name the project, optionally pick the code languages, then open it in the editor. */
export function CreateProjectDialog({ open, onClose }: CreateProjectDialogProps) {
  return open ? <CreateProjectForm onClose={onClose} /> : null;
}

function CreateProjectForm({ onClose }: { onClose: () => void }) {
  const uid = useId();
  const formId = `${uid}-form`;
  const nameId = `${uid}-name`;
  const optionsId = `${uid}-options`;
  const [name, setName] = useState("");
  const [mode, setMode] = useState<EditorMode>("blocks");
  const [showOptions, setShowOptions] = useState(false);

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    onClose();
    createAndOpenProject(name, mode);
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Create a Project"
      className="home-create-dialog"
      actions={
        <ModalButton variant="green" icon="check" iconSide="right" type="submit" form={formId}>
          Create
        </ModalButton>
      }
    >
      <form id={formId} onSubmit={submit} className="home-create">
        <label htmlFor={nameId} className="mc-field-label home-create__label">
          Give your project a name.
        </label>
        <input
          id={nameId}
          className="mc-input"
          type="text"
          value={name}
          maxLength={100}
          autoComplete="off"
          spellCheck={false}
          data-autofocus
          aria-label="Give your project a name."
          onChange={(e) => setName(e.target.value)}
        />
        <button
          type="button"
          className={cx("home-accordion", showOptions && "home-accordion--open")}
          aria-expanded={showOptions}
          aria-controls={optionsId}
          onClick={() => setShowOptions((v) => !v)}
        >
          <Icon name={showOptions ? "chevron-down" : "chevron-right"} size={12} />
          <span>Code options</span>
        </button>
        <div id={optionsId} className="home-create__options" hidden={!showOptions}>
          <select
            className="home-select"
            aria-label="Code options"
            value={mode}
            onChange={(e) => setMode(e.target.value as EditorMode)}
          >
            {CODE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </form>
    </Modal>
  );
}
