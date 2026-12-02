import { Modal, ModalButton } from "../../ui";

export interface InfoDialogProps {
  open: boolean;
  onClose: () => void;
}

/** Footer > Terms of Use. */
export function TermsDialog({ open, onClose }: InfoDialogProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Terms of Use"
      className="home-info-dialog"
      actions={
        <ModalButton variant="primary" onClick={onClose}>
          OK
        </ModalButton>
      }
    >
      <p>Codebit is free to use for learning, teaching and making things with the micro:bit.</p>
      <ul className="home-info-list">
        <li>The programs you create are yours. Share them, remix them and use them in class.</li>
        <li>Be kind: don't share projects that contain personal information or anything hurtful.</li>
        <li>
          Codebit is provided as it is. Always test projects that control motors or other hardware before leaving them running.
        </li>
      </ul>
      <p className="mc-dialog-note">micro:bit is a trademark of the Micro:bit Educational Foundation.</p>
    </Modal>
  );
}

/** Footer > Privacy. */
export function PrivacyDialog({ open, onClose }: InfoDialogProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Privacy"
      className="home-info-dialog"
      actions={
        <ModalButton variant="primary" onClick={onClose}>
          OK
        </ModalButton>
      }
    >
      <p>Codebit doesn't need an account and doesn't send your projects anywhere.</p>
      <ul className="home-info-list">
        <li>Projects, version history and settings are saved only in this browser, on this device.</li>
        <li>A share link carries the project inside the link itself. Anyone with the link can open a copy.</li>
        <li>
          You can remove everything at any time with <strong>Settings</strong> &gt; <strong>Reset</strong>.
        </li>
      </ul>
    </Modal>
  );
}
