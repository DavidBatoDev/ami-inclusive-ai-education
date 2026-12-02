import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { cx } from "./cx";
import { Icon, type IconName } from "./icons";

interface MenuContextValue {
  close(): void;
  anchor: HTMLElement | null;
}

const MenuContext = createContext<MenuContextValue | null>(null);

export interface MenuProps {
  open: boolean;
  onClose: () => void;
  /** Element the menu is attached to (usually the trigger button). */
  anchor: HTMLElement | null;
  /** "left": menu's left edge on the anchor's left edge; "right": right edges aligned. Default "left". */
  align?: "left" | "right";
  /** Default "below". */
  placement?: "below" | "above";
  /** Gap between anchor and menu in px (default 0). */
  offset?: number;
  children: ReactNode;
  className?: string;
  id?: string;
  "aria-label"?: string;
}

const EDGE = 4;

/**
 * MakeCode dropdown card (white, 4px radius, shadow) portalled to <body> and positioned next to `anchor`.
 * Arrow keys / Home / End move between items, Escape closes and returns focus to the anchor,
 * clicking outside closes it.
 */
export function Menu(props: MenuProps) {
  if (!props.open || typeof document === "undefined") return null;
  return createPortal(<MenuCard {...props} />, document.body);
}

function MenuCard({
  onClose,
  anchor,
  align = "left",
  placement = "below",
  offset = 0,
  children,
  className,
  id,
  "aria-label": ariaLabel,
}: MenuProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [style, setStyle] = useState<CSSProperties>({ left: 0, top: 0, visibility: "hidden" });
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const viewW = document.documentElement.clientWidth;
      const viewH = window.innerHeight;
      const rect = anchor?.getBoundingClientRect() ?? new DOMRect(viewW / 2, viewH / 2, 0, 0);
      const width = el.offsetWidth;
      // Natural height even while a max-height is applied: content height plus borders.
      const height = el.scrollHeight + (el.offsetHeight - el.clientHeight);
      let left = align === "right" ? rect.right - width : rect.left;
      left = Math.max(EDGE, Math.min(left, viewW - width - EDGE));
      let top: number;
      let maxHeight: number | undefined;
      if (placement === "above") {
        const room = rect.top - offset - EDGE;
        maxHeight = height > room ? Math.max(room, 96) : undefined;
        top = rect.top - offset - Math.min(height, maxHeight ?? height);
      } else {
        top = rect.bottom + offset;
        const room = viewH - top - EDGE;
        maxHeight = height > room ? Math.max(room, 96) : undefined;
      }
      setStyle({ left, top: Math.max(EDGE, top), maxHeight });
    };
    update();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
    observer?.observe(el);
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [anchor, align, placement, offset]);

  useEffect(() => {
    const el = ref.current;
    const first = el?.querySelector<HTMLElement>('[role="menuitem"]:not([aria-disabled="true"])');
    (first ?? el)?.focus({ preventScroll: true });

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target instanceof Node ? e.target : null;
      if (!target) return;
      if (ref.current?.contains(target) || anchor?.contains(target)) return;
      onCloseRef.current();
    };
    const onWindowBlur = () => {
      // Clicks inside iframes (e.g. code editors) do not reach the document.
      if (document.activeElement instanceof HTMLIFrameElement) onCloseRef.current();
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    window.addEventListener("blur", onWindowBlur);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      window.removeEventListener("blur", onWindowBlur);
    };
  }, [anchor]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const items = Array.from(
      ref.current?.querySelectorAll<HTMLElement>('[role="menuitem"]:not([aria-disabled="true"])') ?? [],
    );
    const index = items.indexOf(document.activeElement as HTMLElement);
    const focusAt = (i: number) => items[(i + items.length) % items.length]?.focus();
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        focusAt(index + 1);
        break;
      case "ArrowUp":
        e.preventDefault();
        focusAt(index < 0 ? -1 : index - 1);
        break;
      case "Home":
        e.preventDefault();
        focusAt(0);
        break;
      case "End":
        e.preventDefault();
        focusAt(-1);
        break;
      case "Escape":
        e.preventDefault();
        e.stopPropagation();
        onClose();
        anchor?.focus({ preventScroll: true });
        break;
      case "Tab":
        onClose();
        break;
      default:
        break;
    }
  };

  return (
    <MenuContext.Provider value={{ close: onClose, anchor }}>
      <div
        ref={ref}
        id={id}
        role="menu"
        aria-label={ariaLabel}
        tabIndex={-1}
        className={cx("mc-menu", className)}
        style={style}
        onKeyDown={onKeyDown}
      >
        {children}
      </div>
    </MenuContext.Provider>
  );
}

export interface MenuItemProps {
  icon?: IconName;
  label: string;
  onClick: () => void;
  /** Check-style items show a check mark on the right when true; checkbox-style items show a checked square. */
  checked?: boolean;
  /** How `checked` is shown: "check" (✓ on the right, bold label) or "checkbox" (square instead of the icon). */
  checkStyle?: "check" | "checkbox";
  disabled?: boolean;
  /** Keyboard shortcut hint shown on the right, e.g. "Ctrl + V". */
  shortcut?: string;
  /** Draws a separator line above this item. */
  divider?: boolean;
  id?: string;
  className?: string;
}

/** A row of a Menu: 16px label with an optional 18px icon. Selecting it closes the menu, then runs onClick. */
export function MenuItem({
  icon,
  label,
  onClick,
  checked,
  checkStyle = "check",
  disabled,
  shortcut,
  divider,
  id,
  className,
}: MenuItemProps) {
  const ctx = useContext(MenuContext);
  const isCheckbox = checkStyle === "checkbox";
  const activate = () => {
    if (disabled) return;
    ctx?.close();
    ctx?.anchor?.focus({ preventScroll: true });
    onClick();
  };
  return (
    <>
      {divider && <div className="mc-menu__divider" role="separator" />}
      <button
        type="button"
        id={id}
        role="menuitem"
        tabIndex={-1}
        aria-disabled={disabled || undefined}
        aria-checked={checked === undefined ? undefined : checked}
        className={cx(
          "mc-menu-item",
          checked && !isCheckbox && "mc-menu-item--active",
          disabled && "mc-menu-item--disabled",
          className,
        )}
        onClick={activate}
      >
        {isCheckbox ? (
          <span className={cx("mc-menu-item__checkbox", checked && "mc-menu-item__checkbox--on")} aria-hidden="true">
            {checked && <Icon name="check" size={12} />}
          </span>
        ) : icon ? (
          <span className="mc-menu-item__icon" aria-hidden="true">
            <Icon name={icon} size={18} />
          </span>
        ) : null}
        <span className="mc-menu-item__label">{label}</span>
        {shortcut && <span className="mc-menu-item__shortcut">{shortcut}</span>}
        {checked && !isCheckbox && (
          <span className="mc-menu-item__check" aria-hidden="true">
            <Icon name="check" size={14} />
          </span>
        )}
      </button>
    </>
  );
}

/** A standalone separator line between groups of MenuItems. */
export function MenuDivider() {
  return <div className="mc-menu__divider" role="separator" />;
}
