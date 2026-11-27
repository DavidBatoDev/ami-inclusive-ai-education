// Shared pieces for the welcome tour scenes: a timed script, a drawn browser window, a typing caret,
// the floating label, and "where should Ami stand" measurement inside a scene.
import { useEffect, useLayoutEffect, useState, type ReactNode, type RefObject } from "react";
import { prefersReducedMotion } from "../../../brand";
import { cn } from "../../../components/ui";

/** Runs a timed script once (or on a loop) unless reduced motion is on; returns the step index. */
export function useScript(durations: readonly number[], loop = false): number {
  const [index, setIndex] = useState(() => (prefersReducedMotion() ? durations.length - 1 : 0));
  useEffect(() => {
    if (prefersReducedMotion()) {
      setIndex(durations.length - 1);
      return;
    }
    let current = 0;
    let timer = 0;
    let stopped = false;
    const run = () => {
      if (stopped) return;
      if (document.hidden) {
        timer = window.setTimeout(run, 400);
        return;
      }
      setIndex(current);
      const wait = durations[current];
      current += 1;
      if (current >= durations.length) {
        if (!loop) return;
        current = 0;
      }
      timer = window.setTimeout(run, wait);
    };
    run();
    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
    // The script is static per component.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return index;
}

export interface Spot {
  /** Ami's top-left inside the scene, px. */
  x: number;
  y: number;
  /** true = Ami stands right of the target, facing left. */
  flip: boolean;
}

/**
 * Where a small Ami of `size` should stand so its pointing hand sits just beside `target`, in
 * `scene` coordinates. Left of the target when it fits, otherwise right (flipped).
 */
export function useSpot(
  scene: RefObject<HTMLElement | null>,
  target: RefObject<HTMLElement | null> | null,
  size: { w: number; h: number },
  dependency: unknown,
): Spot | null {
  const [spot, setSpot] = useState<Spot | null>(null);
  useLayoutEffect(() => {
    const measure = () => {
      if (!scene.current || !target?.current) return setSpot(null);
      const box = scene.current.getBoundingClientRect();
      const rect = target.current.getBoundingClientRect();
      const left = rect.left - box.left;
      const top = rect.top - box.top;
      const gap = 2;
      // The hand of the pointing pose sits about 40% down the drawing.
      const y = Math.round(top + rect.height / 2 - size.h * 0.42);
      const leftX = left - size.w - gap;
      if (leftX >= 4) setSpot({ x: Math.round(leftX), y, flip: false });
      else setSpot({ x: Math.round(left + rect.width + gap), y, flip: true });
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (scene.current) observer.observe(scene.current);
    return () => observer.disconnect();
  }, [scene, target, dependency, size.w, size.h]);
  return spot;
}

/** A drawn browser window: three squares, the address in mono, then the page. */
export function BrowserFrame({ url, children, className }: { url: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={cn("flex min-h-0 flex-col overflow-hidden rounded-window border border-border bg-surface shadow-card", className)}>
      <div className="flex h-9 shrink-0 items-center gap-1.5 border-b border-border bg-surface-2 px-3">
        <span className="size-2 bg-border-strong" />
        <span className="size-2 bg-border-strong" />
        <span className="size-2 bg-border-strong" />
        <span className="ml-3 truncate rounded-pill bg-surface px-3 py-0.5 font-mono text-caption text-text-2">{url}</span>
      </div>
      {children}
    </div>
  );
}

/** Typing caret: a hard-stepped blinking bar. */
export function Caret() {
  return <i aria-hidden="true" className="ami-cell-blink ml-0.5 inline-block h-4 w-0.5 translate-y-0.5 bg-text" />;
}

/** The small ink label that travels with Ami ("This way", "Press Share"). */
export function SpotLabel({ children, flip }: { children: ReactNode; flip?: boolean }) {
  return (
    <span
      className={cn(
        "absolute bottom-full mb-1 w-max max-w-56 rounded-button bg-inverse px-2.5 py-1 text-caption font-semibold text-inverse-text shadow-card",
        flip ? "right-0" : "left-0",
      )}
    >
      {children}
    </span>
  );
}

/** Speech bubble glyph for the helper launcher on the drawn websites. */
export function BubbleGlyph({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" shapeRendering="crispEdges">
      <path d="M4 4h16v11H9l-5 4z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <path d="M8 9h8M8 12h5" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}
