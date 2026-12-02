import { resetAll } from "../../store/projects";
import { Modal, ModalButton } from "../../ui";
import { navigate } from "../router";
import type { DialogProps } from "./SignInDialog";

/** Settings > Reset: deletes every project, version and setting in this browser, then reloads on the home page. */
export function ResetDialog({ open, onClose }: DialogProps) {
  const confirm = () => {
    resetAll();
    navigate("/", { replace: true });
    window.location.reload();
  };
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Reset"
      className="mc-reset-dialog"
      actions={
        <>
          <ModalButton variant="grey" onClick={onClose}>
            Cancel
          </ModalButton>
          <ModalButton variant="red" icon="trash" iconSide="right" onClick={confirm}>
            Reset
          </ModalButton>
        </>
      }
    >
      <p className="mc-dialog-lead">You are about to delete all projects saved in this browser. Are you sure?</p>
      <p>
        Every project, its version history and your settings will be removed from this device. This cannot be undone,
        so download any project you want to keep first.
      </p>
    </Modal>
  );
}
