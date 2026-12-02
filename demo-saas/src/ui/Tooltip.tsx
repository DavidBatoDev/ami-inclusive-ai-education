import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";

export type TooltipPlacement = "top" | "bottom" | "left" | "right";

export interface TooltipProps {
  /** Text in the bubble. */
  content: string;
  /** The element the tooltip describes (its first element child is used for positioning). */
  children: ReactNode;
  placement?: TooltipPlacement;
  /** Hover delay in ms (default 500). Keyboard focus shows it immediately. */
  delay?: number;
  disabled?: boolean;
}

const GAP = 6;
const EDGE = 4;

/** Dark hover bubble, like a styled `title`. Wraps its child without adding a layout box. */
export function Tooltip({ content, children, placement = "bottom", delay = 500, disabled }: TooltipProps) {
  const wrapRef = useRef<HTMLSpanElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [visible, setVisible] = useState(false);

  const clear = () => {
    if (timer.current !== undefined) clearTimeout(timer.current);
    timer.current = undefined;
  };
  const hide = () => {
    clear();
    setVisible(false);
  };
  const showLater = () => {
    if (disabled) return;
    clear();
    timer.current = setTimeout(() => setVisible(true), delay);
  };

  useEffect(() => clear, []);

  useEffect(() => {
    if (disabled) setVisible(false);
  }, [disabled]);

  useEffect(() => {
    if (!visible) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setVisible(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [visible]);

  const anchor = () => wrapRef.current?.firstElementChild ?? null;

  return (
    <span
      ref={wrapRef}
      className="mc-tooltip-anchor"
      onMouseEnter={showLater}
      onMouseLeave={hide}
      onPointerDown={hide}
      onFocus={(e) => {
        if (disabled) return;
        if (e.target instanceof Element && e.target.matches(":focus-visible")) {
          clear();
          setVisible(true);
        }
      }}
      onBlur={hide}
    >
      {children}
      {visible && typeof document !== "undefined" && (
        <TooltipBubble content={content} placement={placement} getAnchor={anchor} />
      )}
    </span>
  );
}

function TooltipBubble({
  content,
  placement,
  getAnchor,
}: {
  content: string;
  placement: TooltipPlacement;
  getAnchor: () => Element | null;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [style, setStyle] = useState<CSSProperties>({ left: 0, top: 0, visibility: "hidden" });

  useLayoutEffect(() => {
    const el = ref.current;
    const target = getAnchor();
    if (!el || !target) return;
    const r = target.getBoundingClientRect();
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const viewW = document.documentElement.clientWidth;
    const viewH = window.innerHeight;
    let left: number;
    let top: number;
    switch (placement) {
      case "top":
        left = r.left + r.width / 2 - w / 2;
        top = r.top - GAP - h;
        break;
      case "left":
        left = r.left - GAP - w;
        top = r.top + r.height / 2 - h / 2;
        break;
      case "right":
        left = r.right + GAP;
        top = r.top + r.height / 2 - h / 2;
        break;
      default:
        left = r.left + r.width / 2 - w / 2;
        top = r.bottom + GAP;
        if (top + h > viewH - EDGE) top = r.top - GAP - h;
        break;
    }
    setStyle({
      left: Math.max(EDGE, Math.min(left, viewW - w - EDGE)),
      top: Math.max(EDGE, Math.min(top, viewH - h - EDGE)),
    });
  }, [getAnchor, placement]);

  return createPortal(
    <div ref={ref} className="mc-tooltip" role="tooltip" style={style}>
      {content}
    </div>,
    document.body,
  );
}
