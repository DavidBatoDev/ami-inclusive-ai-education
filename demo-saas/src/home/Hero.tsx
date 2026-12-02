import { useEffect, useState, type FocusEvent } from "react";
import { HeroArt, type HeroArtId } from "../art";
import { cx } from "../ui";

export interface HeroSlide {
  id: HeroArtId;
  title: string;
  /** Button label, e.g. "Start Tutorial". */
  cta: string;
  onAction: () => void;
}

export interface HeroProps {
  slides: readonly HeroSlide[];
  /** Stops auto-advance, e.g. while a dialog is open over the page. */
  paused?: boolean;
}

/** Time each slide stays up before the next one fades in. */
export const HERO_INTERVAL_MS = 6000;

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false);
}

/**
 * 300px hero banner with six slides. Advances every 6 s; hovering or focusing anything inside pauses it.
 * The dots below the button jump to a slide (the active one is a hollow ring).
 */
export function Hero({ slides, paused = false }: HeroProps) {
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [reducedMotion] = useState(prefersReducedMotion);
  const count = slides.length;

  useEffect(() => {
    if (paused || hovered || focused || reducedMotion || count < 2) return;
    const timer = window.setTimeout(() => setIndex((i) => (i + 1) % count), HERO_INTERVAL_MS);
    return () => window.clearTimeout(timer);
  }, [index, paused, hovered, focused, reducedMotion, count]);

  const onBlur = (e: FocusEvent<HTMLElement>) => {
    const next = e.relatedTarget;
    if (!(next instanceof Node) || !e.currentTarget.contains(next)) setFocused(false);
  };

  return (
    <section
      className="home-hero"
      aria-roledescription="carousel"
      aria-label="Featured"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={onBlur}
    >
      {slides.map((slide, i) => {
        const active = i === index;
        return (
          <div
            key={slide.id}
            className={cx("home-hero__slide", active && "home-hero__slide--active")}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${count}: ${slide.title}`}
            aria-hidden={!active}
            inert={!active}
          >
            <HeroArt id={slide.id} className="home-hero__art" />
            <div className="home-hero__content">
              <h2 className="home-hero__title">{slide.title}</h2>
              <button type="button" className="home-hero__cta" onClick={slide.onAction}>
                {slide.cta}
              </button>
            </div>
          </div>
        );
      })}
      <div className="home-hero__dots" role="group" aria-label="Hero images">
        {slides.map((slide, i) => (
          <button
            key={slide.id}
            type="button"
            className={cx("home-hero__dot", i === index && "home-hero__dot--active")}
            aria-label={`View ${slide.title} hero image`}
            aria-current={i === index ? "true" : undefined}
            onClick={() => setIndex(i)}
          >
            <span className="home-hero__dot-mark" aria-hidden="true" />
          </button>
        ))}
      </div>
    </section>
  );
}
