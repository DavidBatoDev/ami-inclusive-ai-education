import { Icon, Modal, ModalButton } from "../../ui";

export interface DialogProps {
  open: boolean;
  onClose: () => void;
}

/** Explains that projects live in this browser and how to move them between devices. */
export function SignInDialog({ open, onClose }: DialogProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Sign in"
      className="mc-signin-dialog"
      actions={
        <ModalButton variant="primary" icon="check" iconSide="right" onClick={onClose}>
          Got it
        </ModalButton>
      }
    >
      <p className="mc-dialog-lead">
        You don't need an account. Codebit saves your projects automatically in this browser, on this device.
      </p>
      <p>To continue a project on another computer or in another browser:</p>
      <ol className="mc-steps">
        <li>
          <span className="mc-steps__icon" aria-hidden="true">
            <Icon name="file-download" size={20} />
          </span>
          <span>
            Open the project, select the <strong>•••</strong> button next to <strong>Download</strong>, then choose{" "}
            <strong>Download as File</strong>.
          </span>
        </li>
        <li>
          <span className="mc-steps__icon" aria-hidden="true">
            <Icon name="upload" size={20} />
          </span>
          <span>
            On the other device, open the Codebit home page, select <strong>Import</strong> and pick that file.
          </span>
        </li>
      </ol>
      <p className="mc-dialog-note">
        Clearing this browser's site data also deletes the projects saved in it, so download the ones you want to keep.
      </p>
    </Modal>
  );
}
