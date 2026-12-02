import { useEffect, useId, useState } from "react";
import { Modal, ModalButton, toast } from "../../ui";
import type { DialogProps } from "./SignInDialog";

/** Settings > Report Abuse...: a short reason, then a thank-you toast. */
export function ReportAbuseDialog({ open, onClose }: DialogProps) {
  const id = useId();
  const [reason, setReason] = useState("");

  useEffect(() => {
    if (!open) setReason("");
  }, [open]);

  const canSubmit = reason.trim().length > 0;
  const submit = () => {
    if (!canSubmit) return;
    onClose();
    toast("Thanks for the report.", "success");
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Report Abuse"
      className="mc-report-dialog"
      actions={
        <ModalButton variant="primary" icon="check" iconSide="right" disabled={!canSubmit} onClick={submit}>
          Submit
        </ModalButton>
      }
    >
      <label className="mc-field-label" htmlFor={`${id}-reason`}>
        Why do you find this project offensive or inappropriate?
      </label>
      <textarea
        id={`${id}-reason`}
        className="mc-textarea"
        rows={4}
        maxLength={1000}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) submit();
        }}
      />
    </Modal>
  );
}
