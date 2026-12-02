import { CodebitGlyph } from "../../brand/Logo";
import { Modal, ModalButton } from "../../ui";
import type { DialogProps } from "./SignInDialog";

export const APP_VERSION = "v9.0.12";

/** Settings > About... */
export function AboutDialog({ open, onClose }: DialogProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="About"
      className="mc-about-dialog"
      actions={
        <ModalButton variant="primary" onClick={onClose}>
          OK
        </ModalButton>
      }
    >
      <div className="mc-about">
        <span className="mc-about__tile" aria-hidden="true">
          <CodebitGlyph size={34} color="#fff" />
        </span>
        <div>
          <p className="mc-about__name">Codebit for micro:bit</p>
          <p className="mc-about__version">Version {APP_VERSION}</p>
        </div>
      </div>
      <p>
        Codebit is a block and code editor for the BBC micro:bit. Snap blocks together or write JavaScript and Python,
        try your program in the simulator, then download it to your micro:bit.
      </p>
      <p className="mc-dialog-note">
        Built with Blockly, Monaco Editor and React. Projects and settings are stored only in this browser. micro:bit is
        a trademark of the Micro:bit Educational Foundation.
      </p>
    </Modal>
  );
}
