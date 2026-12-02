import { Children, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Icon, cx } from "../ui";

export interface CarouselProps {
  /** Accessible name of the list, e.g. "Tutorials". */
  label: string;
  children: ReactNode;
  className?: string;
}

/** Gap between cards in px (keep in sync with .home-carousel__track). */
const GAP = 4;

/**
 * A horizontally scrolling row of 282 x 192 cards. When it overflows, a white fade with a purple
 * "See more" chevron sits on the right edge and pages forward; a matching chevron appears on the
 * left once the row has been scrolled.
 */
export function Carousel({ label, children, className }: CarouselProps) {
  const trackRef = useRef<HTMLUListElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);
  const items = Children.toArray(children);
  const count = items.length;

  const update = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setCanPrev(el.scrollLeft > 1);
    setCanNext(el.scrollLeft < max - 1);
  }, []);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    update();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
    observer?.observe(el);
    for (const child of Array.from(el.children)) observer?.observe(child);
    window.addEventListener("resize", update);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [update, count]);

  const page = (direction: 1 | -1) => {
    const el = trackRef.current;
    if (!el) return;
    const first = el.firstElementChild as HTMLElement | null;
    const step = (first?.offsetWidth ?? 291) + GAP;
    const padding = parseFloat(getComputedStyle(el).paddingLeft) || 0;
    const visible = Math.max(1, Math.floor((el.clientWidth - padding - 61) / step));
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    el.scrollBy({ left: direction * visible * step, behavior: reduceMotion ? "auto" : "smooth" });
  };

  return (
    <div className={cx("home-carousel", className)}>
      <ul ref={trackRef} className="home-carousel__track" aria-label={label} onScroll={update}>
        {items.map((child, i) => (
          <li key={(child as { key?: string | null }).key ?? i} className="home-carousel__item">
            {child}
          </li>
        ))}
      </ul>
      {canPrev && (
        <button
          type="button"
          className="home-carousel__arrow home-carousel__arrow--prev"
          aria-label="See previous"
          onClick={() => page(-1)}
        >
          <Icon name="chevron-left" size={30} />
        </button>
      )}
      {canNext && (
        <button
          type="button"
          className="home-carousel__arrow home-carousel__arrow--next"
          aria-label="See more"
          onClick={() => page(1)}
        >
          <Icon name="chevron-right" size={30} />
        </button>
      )}
    </div>
  );
}
