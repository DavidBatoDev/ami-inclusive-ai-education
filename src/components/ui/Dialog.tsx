import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { ICON_PROPS, Icon } from "../../brand/icons";
import { Illustration, type IllustrationName } from "../../brand/illustrations";
import { cn } from "./cn";

export interface DialogProps {
  open: boolean;
  /** Esc, scrim click, the close button, or a cancel button. The caller sets open=false. */
  onClose: () => void;
  /** ≤ 6 words, a question for confirmations ("Delete Office Helper?"). */
  title: ReactNode;
  /** One line under the title. */
  body?: ReactNode;
  /** Extra content between body and actions (a form, a list). */
  children?: ReactNode;
  /** Buttons, right aligned in the footer: secondary first, the one primary last. */
  actions?: ReactNode;
  /** Close when the scrim is clicked. Default true. */
  dismissOnScrim?: boolean;
  /** sm 400 (confirmations), md 520 (default, forms), lg 680, xl 880 (editors). drawer = right side panel. */
  size?: "sm" | "md" | "lg" | "xl" | "drawer";
  /** Spot illustration above the title (onboarding-like moments, confirmations). */
  illustration?: IllustrationName;
  /** Destructive confirmation: tints the illustration area. */
  tone?: "default" | "danger";
  /** Hide the × button (rare: a flow that must finish). */
  hideClose?: boolean;
  className?: string;
}

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

const WIDTH: Record<NonNullable<DialogProps["size"]>, string> = {
  sm: "max-w-sm",
  md: "max-w-lg",
  lg: "max-w-2xl",
  xl: "max-w-4xl",
  drawer: "max-w-xl",
};

/**
 * Modal on the native <dialog> (top layer, inert page behind it). Soft scrim, panel rises in and
 * fades out. Focus moves into the dialog, Tab wraps inside it, and focus returns to the opener.
 * Header (title, body, ×) · scrollable content · footer actions.
 */
export function Dialog({
  open,
  onClose,
  title,
  body,
  children,
  actions,
  dismissOnScrim = true,
  size = "md",
  illustration,
  tone = "default",
  hideClose = false,
  className,
}: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const opener = useRef<Element | null>(null);
  const titleId = useId();
  const bodyId = useId();
  // Keep the content mounted while the close animation plays.
  const [shown, setShown] = useState(open);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open) {
      setShown(true);
      d.classList.remove("ami-closing");
      if (!d.open) {
        opener.current = document.activeElement;
        try {
          d.showModal();
        } catch {
          d.setAttribute("open", "");
        }
        // Prefer the first field; otherwise the first control (usually Cancel / Keep).
        requestAnimationFrame(() => {
          // Never the × button: a field, else the first control in the body/footer, else the title.
          const field = d.querySelector<HTMLElement>('[data-dialog-body] input:not([disabled]):not([type="hidden"]):not([type="checkbox"]):not([type="radio"]),[data-dialog-body] textarea:not([disabled]),[data-dialog-body] select:not([disabled])');
          const control = d.querySelector<HTMLElement>(`[data-dialog-body] :is(${FOCUSABLE}), [data-dialog-footer] :is(${FOCUSABLE})`);
          const title = d.querySelector<HTMLElement>(`#${CSS.escape(titleId)}`);
          (field ?? control ?? title)?.focus({ preventScroll: true });
        });
      }
    } else if (d.open) {
      const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      if (reduce) {
        d.close();
        setShown(false);
        return;
      }
      d.classList.add("ami-closing");
      const t = window.setTimeout(() => {
        d.classList.remove("ami-closing");
        d.close();
        setShown(false);
      }, 160);
      return () => window.clearTimeout(t);
    }
  }, [open]);

  // Return focus whenever the dialog closes.
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    const restore = () => {
      const el = opener.current as HTMLElement | null;
      if (el && typeof el.focus === "function" && document.contains(el)) el.focus();
    };
    d.addEventListener("close", restore);
    return () => d.removeEventListener("close", restore);
  }, []);

  const trap = (e: KeyboardEvent<HTMLDialogElement>) => {
    if (e.key !== "Tab") return;
    const items = Array.from(e.currentTarget.querySelectorAll<HTMLElement>(FOCUSABLE));
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const drawer = size === "drawer";

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={body ? bodyId : undefined}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onKeyDown={trap}
      onClick={(e) => {
        if (dismissOnScrim && e.target === e.currentTarget) onClose();
      }}
      className={cn(
        "ami-dialog z-dialog w-full overflow-visible border border-border bg-surface p-0 text-text shadow-overlay outline-none focus-visible:outline-none",
        drawer
          ? "ami-drawer fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-dvh rounded-none rounded-l-panel"
          : "m-auto max-h-[calc(100dvh-48px)] rounded-panel",
        "w-[calc(100vw-32px)]",
        WIDTH[size],
        className,
      )}
    >
      {shown && (
        // Inner box so clicks on the padding are not read as scrim clicks.
        <div className={cn("flex flex-col", drawer ? "h-full" : "max-h-[calc(100dvh-48px)]")}>
          <header className="relative flex shrink-0 flex-col gap-1 px-5 pt-5 pb-3">
            {illustration && (
              <div
                className={cn(
                  "-mx-5 -mt-5 mb-4 grid place-items-center overflow-hidden rounded-t-panel border-b border-border pt-5 pb-3",
                  tone === "danger" ? "bg-danger-wash" : "bg-surface-2",
                )}
              >
                <Illustration name={illustration} size={176} className="ami-page-in" />
              </div>
            )}
            <h2 id={titleId} tabIndex={-1} className="pr-8 text-h2 font-display text-text outline-none">
              {title}
            </h2>
            {body && (
              <p id={bodyId} className="text-body text-text-2">
                {body}
              </p>
            )}
            {!hideClose && (
              <button
                type="button"
                aria-label="Close"
                onClick={onClose}
                className="absolute top-3.5 right-3.5 grid size-8 place-items-center rounded-button text-text-3 transition-colors hover:bg-surface-2 hover:text-text"
              >
                <Icon.close {...ICON_PROPS} size={16} />
              </button>
            )}
          </header>
          {children && (
            <div data-dialog-body className="ami-scroll min-h-0 flex-1 overflow-y-auto">
              {/* Padding lives on an inner box so a DialogFooter's negative margins meet the edges. */}
              <div className={cn("px-5 pb-5", !body && "pt-1")}>{children}</div>
            </div>
          )}
          {actions && (
            <div
              data-dialog-footer
              className="flex shrink-0 flex-wrap items-center justify-end gap-2 rounded-b-panel border-t border-border bg-surface-2 px-5 py-3"
            >
              {actions}
            </div>
          )}
        </div>
      )}
    </dialog>
  );
}

/** Footer row for forms rendered inside a Dialog's children (keeps the submit inside the <form>). */
export function DialogFooter({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "sticky bottom-0 z-raised -mx-5 mt-5 -mb-5 flex flex-wrap items-center justify-end gap-2 rounded-b-panel border-t border-border bg-surface-2 px-5 py-3",
        className,
      )}
    >
      {children}
    </div>
  );
}
