import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent } from "react";

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Keeps a ref pointing at the latest value (updated before effects run). */
export function useLatest<T>(value: T): { readonly current: T } {
  const ref = useRef(value);
  useLayoutEffect(() => {
    ref.current = value;
  });
  return ref;
}

/** Only the primary mouse button, or any touch / pen contact. */
export function isPrimaryPointer(e: ReactPointerEvent): boolean {
  return e.pointerType !== "mouse" || e.button === 0;
}

/** Converts a client (screen) position into the local user space of an SVG element. */
export function toLocalPoint(el: SVGGraphicsElement, clientX: number, clientY: number): { x: number; y: number } | null {
  const ctm = el.getScreenCTM();
  if (!ctm) return null;
  const p = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse());
  return { x: p.x, y: p.y };
}

function isActivationKey(key: string): boolean {
  return key === "Enter" || key === " " || key === "Spacebar";
}

export interface PressHandlers {
  onPointerDown(e: ReactPointerEvent<SVGGElement>): void;
  onPointerUp(e: ReactPointerEvent<SVGGElement>): void;
  onPointerCancel(e: ReactPointerEvent<SVGGElement>): void;
  onLostPointerCapture(e: ReactPointerEvent<SVGGElement>): void;
  onKeyDown(e: ReactKeyboardEvent<SVGGElement>): void;
  onKeyUp(e: ReactKeyboardEvent<SVGGElement>): void;
  onBlur(): void;
}

/**
 * A momentary (press-and-hold) control: pointer down/up and Enter/Space down/up.
 * `onChange` fires once per transition.
 */
export function usePress(onChange: (down: boolean) => void): { pressed: boolean; set(down: boolean): void; handlers: PressHandlers } {
  const [pressed, setPressed] = useState(false);
  const pressedRef = useRef(false);
  const onChangeRef = useLatest(onChange);

  const set = useCallback(
    (down: boolean) => {
      if (pressedRef.current === down) return;
      pressedRef.current = down;
      setPressed(down);
      onChangeRef.current(down);
    },
    [onChangeRef],
  );

  const handlers = useMemo<PressHandlers>(
    () => ({
      onPointerDown(e) {
        if (!isPrimaryPointer(e)) return;
        e.preventDefault();
        e.stopPropagation();
        e.currentTarget.focus({ preventScroll: true });
        e.currentTarget.setPointerCapture(e.pointerId);
        set(true);
      },
      onPointerUp() {
        set(false);
      },
      onPointerCancel() {
        set(false);
      },
      onLostPointerCapture() {
        set(false);
      },
      onKeyDown(e) {
        if (!isActivationKey(e.key)) return;
        e.preventDefault();
        e.stopPropagation();
        if (!e.repeat) set(true);
      },
      onKeyUp(e) {
        if (!isActivationKey(e.key)) return;
        e.preventDefault();
        e.stopPropagation();
        set(false);
      },
      onBlur() {
        set(false);
      },
    }),
    [set],
  );

  return { pressed, set, handlers };
}

/**
 * Pointer dragging inside an SVG group: reports every position (in the group's local coordinates)
 * from pointer down until release.
 */
export function useSvgDrag(onPoint: (x: number, y: number) => void): {
  dragging: boolean;
  handlers: {
    onPointerDown(e: ReactPointerEvent<SVGGElement>): void;
    onPointerMove(e: ReactPointerEvent<SVGGElement>): void;
    onPointerUp(e: ReactPointerEvent<SVGGElement>): void;
    onPointerCancel(e: ReactPointerEvent<SVGGElement>): void;
  };
} {
  const [dragging, setDragging] = useState(false);
  const onPointRef = useLatest(onPoint);

  const handlers = useMemo(
    () => ({
      onPointerDown(e: ReactPointerEvent<SVGGElement>) {
        if (!isPrimaryPointer(e)) return;
        e.preventDefault();
        e.stopPropagation();
        e.currentTarget.focus({ preventScroll: true });
        e.currentTarget.setPointerCapture(e.pointerId);
        setDragging(true);
        const p = toLocalPoint(e.currentTarget, e.clientX, e.clientY);
        if (p) onPointRef.current(p.x, p.y);
      },
      onPointerMove(e: ReactPointerEvent<SVGGElement>) {
        if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
        const p = toLocalPoint(e.currentTarget, e.clientX, e.clientY);
        if (p) onPointRef.current(p.x, p.y);
      },
      onPointerUp() {
        setDragging(false);
      },
      onPointerCancel() {
        setDragging(false);
      },
    }),
    [onPointRef],
  );

  return { dragging, handlers };
}

export interface SliderKeyOptions {
  value: number;
  min: number;
  max: number;
  step: number;
  page: number;
  /** Wrap around instead of clamping (compass). */
  wrap?: boolean;
}

/** Standard slider keys: arrows step, PageUp/PageDown jump, Home/End go to the ends. Returns the new value or null. */
export function sliderKeyValue(e: ReactKeyboardEvent, o: SliderKeyOptions): number | null {
  let next: number;
  switch (e.key) {
    case "ArrowUp":
    case "ArrowRight":
      next = o.value + o.step;
      break;
    case "ArrowDown":
    case "ArrowLeft":
      next = o.value - o.step;
      break;
    case "PageUp":
      next = o.value + o.page;
      break;
    case "PageDown":
      next = o.value - o.page;
      break;
    case "Home":
      next = o.min;
      break;
    case "End":
      next = o.max;
      break;
    default:
      return null;
  }
  e.preventDefault();
  e.stopPropagation();
  if (o.wrap) {
    const span = o.max - o.min + 1;
    return ((((next - o.min) % span) + span) % span) + o.min;
  }
  return clamp(next, o.min, o.max);
}
