import { useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { cx } from "./cx";
import { getToasts, subscribeToasts } from "./toast";

/** Renders toasts (bottom centre, stacked, 3 s each). Mount once at the app root. */
export function ToastHost() {
  const items = useSyncExternalStore(subscribeToasts, getToasts, getToasts);
  if (typeof document === "undefined") return null;
  return createPortal(
    <div className="mc-toasts" role="status" aria-live="polite" aria-atomic="false">
      {items.map((t) => (
        <div key={t.id} className={cx("mc-toast", t.kind !== "info" && `mc-toast--${t.kind}`)}>
          {t.message}
        </div>
      ))}
    </div>,
    document.body,
  );
}
