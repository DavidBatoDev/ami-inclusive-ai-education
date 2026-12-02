import { useState } from "react";
import { updateSettings } from "../../store/settings";
import { Modal, ModalButton, Toggle, toast } from "../../ui";
import { DownloadDoneArt, MicrobitUsbArt, PairPopupArt, UsbGlyph } from "../illustrations";

export type DownloadStep = "connect" | "pair" | "done";

/** micro:bit USB vendor id (Arm mbed / DAPLink). */
const MICROBIT_VENDOR_ID = 0x0d28;

interface UsbDeviceLike {
  productName?: string;
}

interface UsbLike {
  requestDevice(options: { filters: { vendorId: number }[] }): Promise<UsbDeviceLike>;
}

function getUsb(): UsbLike | null {
  const nav = navigator as Navigator & { usb?: UsbLike };
  return nav.usb && typeof nav.usb.requestDevice === "function" ? nav.usb : null;
}

export interface DownloadDialogsProps {
  step: DownloadStep | null;
  /** "microbit-<Name>.json" */
  fileName: string;
  hideDialog: boolean;
  onStep(step: DownloadStep | null): void;
  /** Saves the project file, then shows the "Download completed" step. */
  onDownloadFile(): void;
  /** Saves the project file again from the completed step. */
  onDownloadAgain(): void;
  onHelp(): void;
}

/** The three-step download flow: connect, pair (WebUSB), download completed. */
export function DownloadDialogs({
  step,
  fileName,
  hideDialog,
  onStep,
  onDownloadFile,
  onDownloadAgain,
  onHelp,
}: DownloadDialogsProps) {
  const [pairing, setPairing] = useState(false);
  const close = () => onStep(null);

  const pair = async () => {
    if (pairing) return;
    setPairing(true);
    let device: UsbDeviceLike | null = null;
    const usb = getUsb();
    if (usb) {
      try {
        device = await usb.requestDevice({ filters: [{ vendorId: MICROBIT_VENDOR_ID }] });
      } catch {
        device = null;
      }
    }
    setPairing(false);
    if (device) toast(`${device.productName?.trim() || "micro:bit"} paired`, "success");
    else toast("Oops, no device was paired.", "warning");
    onDownloadFile();
  };

  return (
    <>
      <Modal
        open={step === "connect"}
        onClose={close}
        title="1. Connect your micro:bit to your computer"
        size="large"
        closeIcon={false}
        className="ed-download-dialog"
        actions={
          <ModalButton variant="purple" icon="link" onClick={() => onStep("pair")}>
            Next
          </ModalButton>
        }
      >
        <div className="ed-download-dialog__art">
          <MicrobitUsbArt />
        </div>
        <p className="mc-sr-only">
          Plug one end of a USB cable into your micro:bit and the other end into your computer, then select Next.
        </p>
      </Modal>

      <Modal
        open={step === "pair"}
        onClose={close}
        title="2. Pair your micro:bit to your browser"
        size="large"
        className="ed-download-dialog"
        actions={
          <>
            <ModalButton variant="blue" icon="file-download" className="ed-action-start" onClick={onDownloadFile}>
              Download as File
            </ModalButton>
            <ModalButton variant="purple" icon="link" onClick={pair} disabled={pairing}>
              Pair
            </ModalButton>
          </>
        }
      >
        <div className="ed-download-dialog__split">
          <div className="ed-download-dialog__text">
            <p>Press the Pair button below.</p>
            <p>A window will appear in the top of your browser.</p>
            <p>Select the micro:bit device and click Connect.</p>
          </div>
          <div className="ed-download-dialog__figure">
            <PairPopupArt />
          </div>
        </div>
      </Modal>

      <Modal
        open={step === "done"}
        onClose={close}
        title="Download completed..."
        size="large"
        className="ed-download-dialog"
        actions={
          <>
            <ModalButton variant="grey" className="ed-action-start" onClick={onHelp}>
              Help
            </ModalButton>
            <ModalButton variant="grey" onClick={onDownloadAgain}>
              Download Again
            </ModalButton>
            <ModalButton variant="purple" onClick={close}>
              Done
            </ModalButton>
          </>
        }
      >
        <div className="ed-download-dialog__split">
          <div className="ed-download-dialog__text">
            <p>
              Your project was saved as <strong>{fileName}</strong>. Open it later with Import on the Home page.
            </p>
            <div className="ed-pair-card">
              <span className="ed-pair-card__tag">Want faster downloads?</span>
              <div className="ed-pair-card__body">
                <UsbGlyph size={42} />
                <div className="ed-pair-card__text">
                  <p>Pair your micro:bit with WebUSB so your browser can talk to it directly.</p>
                  <button type="button" className="ed-pair-card__button" onClick={() => onStep("pair")}>
                    Pair Now
                  </button>
                </div>
              </div>
            </div>
            <Toggle
              className="ed-download-dialog__toggle"
              checked={hideDialog}
              onChange={(checked) => updateSettings({ hideDownloadDialog: checked })}
              label="Don't show this again"
            />
          </div>
          <div className="ed-download-dialog__figure">
            <DownloadDoneArt />
          </div>
        </div>
      </Modal>
    </>
  );
}
