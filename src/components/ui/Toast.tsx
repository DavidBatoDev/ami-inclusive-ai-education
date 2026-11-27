import { useCallback, useEffect, useRef, useState, type HTMLAttributes } from "react";
import { ICON_PROPS, Icon } from "../../brand/icons";
import { cn } from "./cn";

/** How long a toast stays, ms. */
export const TOAST_MS = 4000;

export interface ToastState {
  id: number;
  message: string;
}

/**
 * Toast state: `const toast = useToast(); toast.show(T.toast.saved); <Toast {...toast.props} />`.
 * One at a time; a new one replaces the old. Auto-hides after 4 s, paused while hovered or focused.
 */
export function useToast(duration = TOAST_MS) {
  const [current, setCurrent] = useState<ToastState | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const seq = useRef(0);

  const clear = () => {
    if (timer.current !== undefined) window.clearTimeout(timer.current);
    timer.current = undefined;
  };
  const dismiss = useCallback(() => {
    clear();
    setCurrent(null);
  }, []);
  const arm = useCallback(() => {
    clear();
    timer.current = window.setTimeout(() => setCurrent(null), duration);
  }, [duration]);
  const show = useCallback(
    (message: string) => {
      seq.current += 1;
      setCurrent({ id: seq.current, message });
      arm();
    },
    [arm],
  );

  useEffect(() => clear, []);

  return {
    toast: current,
    show,
    dismiss,
    /** Spread onto <Toast/>. */
    props: { toast: current, onPause: clear, onResume: arm },
  };
}

export interface ToastProps extends Omit<HTMLAttributes<HTMLDivElement>, "role"> {
  toast: ToastState | null;
  onPause?: () => void;
  onResume?: () => void;
}

/**
 * Ink pill, bottom-left, above everything but the Screen Help overlay. The live region is always
 * mounted (role="status") so screen readers announce each message. Past tense, no period: "Saved".
 */
export function Toast({ toast, onPause, onResume, className, ...rest }: ToastProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      {...rest}
      className={cn("pointer-events-none fixed right-6 bottom-6 z-toast", className)}
    >
      {toast && (
        <div
          key={toast.id}
          onMouseEnter={onPause}
          onMouseLeave={onResume}
          className="ami-toast-in pointer-events-auto inline-flex h-10 items-center gap-2.5 rounded-panel border border-border bg-surface pr-4 pl-3 text-label font-medium text-text shadow-overlay"
        >
          <span className="grid size-5 place-items-center rounded-full bg-accent-wash text-accent-text">
            <Icon.check {...ICON_PROPS} size={12} strokeWidth={2.5} />
          </span>
          {toast.message}
        </div>
      )}
    </div>
  );
}
