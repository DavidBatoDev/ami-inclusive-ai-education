import type { ReactNode } from "react";
import { cx } from "./cx";

export interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Visible label to the right of the switch. */
  label?: ReactNode;
  /** Accessible name when there is no visible text label. */
  "aria-label"?: string;
  disabled?: boolean;
  id?: string;
  className?: string;
}

/** Sliding on/off switch (role="switch"). */
export function Toggle({ checked, onChange, label, "aria-label": ariaLabel, disabled, id, className }: ToggleProps) {
  return (
    <button
      type="button"
      id={id}
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      className={cx("mc-toggle", className)}
      onClick={() => onChange(!checked)}
    >
      <span className="mc-toggle__track" aria-hidden="true">
        <span className="mc-toggle__knob" />
      </span>
      {label !== undefined && <span className="mc-toggle__label">{label}</span>}
    </button>
  );
}
