import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { cx } from "./cx";
import { focusableWithin } from "./focus";
import { Icon } from "./icons";

export type ModalSize = "small" | "default" | "large";

export interface ModalProps {
  open: boolean;
  title: ReactNode;
  onClose: () => void;
  children?: ReactNode;
  /** Buttons for the actions bar (right-aligned). */
  actions?: ReactNode;
  /** small = 440px, default = 540px, large = 720px. */
  size?: ModalSize;
  /** Show the black close circle in the header (default true). */
  closeIcon?: boolean;
  className?: string;
  /** Close when the blue dimmer is clicked (default true). */
  closeOnDimmerClick?: boolean;
}

/** Ids of open modals, innermost last: only the top one reacts to Escape/Tab. */
const modalStack: string[] = [];

/** MakeCode-style dialog: portal to <body>, blue dimmer, Escape and dimmer click close it, focus is trapped. */
export function Modal(props: ModalProps) {
  if (!props.open || typeof document === "undefined") return null;
  return createPortal(<ModalDialog {...props} />, document.body);
}

function ModalDialog({
  title,
  onClose,
  children,
  actions,
  size = "default",
  closeIcon = true,
  className,
  closeOnDimmerClick = true,
}: ModalProps) {
  const uid = useId();
  const titleId = `${uid}-title`;
  const dimmerRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const pressedOnDimmer = useRef(false);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    modalStack.push(uid);
    document.body.classList.add("mc-modal-open");

    const dialog = dialogRef.current;
    if (dialog && !dialog.contains(document.activeElement)) {
      const field = contentRef.current?.querySelector<HTMLElement>(
        "[data-autofocus], input:not([disabled]):not([type=hidden]), textarea:not([disabled]), select:not([disabled])",
      );
      (field ?? dialog).focus({ preventScroll: true });
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (modalStack[modalStack.length - 1] !== uid) return;
      const target = e.target instanceof Node ? e.target : null;
      const fromModal = !target || target === document.body || !!dimmerRef.current?.contains(target);
      if (!fromModal) return;
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (e.key !== "Tab") return;
      const box = dialogRef.current;
      const items = focusableWithin(box);
      if (!box || items.length === 0) {
        e.preventDefault();
        box?.focus();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      const inside = !!active && box.contains(active) && active !== box;
      if (e.shiftKey && (!inside || active === first)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (!inside || active === last)) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown, true);

    return () => {
      document.removeEventListener("keydown", onKeyDown, true);
      const index = modalStack.lastIndexOf(uid);
      if (index >= 0) modalStack.splice(index, 1);
      if (modalStack.length === 0) document.body.classList.remove("mc-modal-open");
      if (previous && previous.isConnected) previous.focus({ preventScroll: true });
    };
  }, [uid]);

  return (
    <div
      ref={dimmerRef}
      className="mc-dimmer"
      onMouseDown={(e) => {
        pressedOnDimmer.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (closeOnDimmerClick && pressedOnDimmer.current && e.target === e.currentTarget) onClose();
        pressedOnDimmer.current = false;
      }}
    >
      <div
        ref={dialogRef}
        className={cx("mc-modal", size !== "default" && `mc-modal--${size}`, className)}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <div className="mc-modal__header">
          <h2 id={titleId} className="mc-modal__title">
            {title}
          </h2>
          {closeIcon && (
            <button type="button" className="mc-modal__close" aria-label="Close" title="Close" onClick={onClose}>
              <Icon name="close-circle" size={32} />
            </button>
          )}
        </div>
        <div ref={contentRef} className="mc-modal__content">
          {children}
        </div>
        {actions && <div className="mc-modal__actions">{actions}</div>}
      </div>
    </div>
  );
}
