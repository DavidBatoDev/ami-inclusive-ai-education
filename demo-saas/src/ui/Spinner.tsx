import { cx } from "./cx";

export interface SpinnerProps {
  /** Diameter in px (default 40). */
  size?: number;
  /** Announced to screen readers (default "Loading"). */
  label?: string;
  /** "dark" = grey on light backgrounds (default); "light" = white, for coloured buttons. */
  tone?: "dark" | "light";
  className?: string;
}

/** Semantic-UI style loader: a faint ring with a rotating darker arc. */
export function Spinner({ size = 40, label = "Loading", tone = "dark", className }: SpinnerProps) {
  const stroke = Math.max(2, Math.round(size / 10));
  const r = (size - stroke) / 2;
  const c = size / 2;
  const circumference = 2 * Math.PI * r;
  return (
    <span className={cx("mc-spinner", tone === "light" && "mc-spinner--light", className)} role="status" aria-label={label}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true" focusable="false">
        <circle className="mc-spinner__track" cx={c} cy={c} r={r} fill="none" strokeWidth={stroke} />
        <circle
          className="mc-spinner__arc"
          cx={c}
          cy={c}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${circumference * 0.25} ${circumference}`}
        />
      </svg>
    </span>
  );
}
