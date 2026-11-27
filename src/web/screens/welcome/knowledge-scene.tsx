// Knowledge, told in one movement: the business's files fly into Ami, who reads them, then the
// workspace turns into the business's store with the helper waiting in its corner, ready to answer.
// Plays once each time the slide opens; reduced motion shows the final frame. Decorative.
import { useLayoutEffect, useRef, useState } from "react";
import { AmiHeadMark, AmiSprite, MOMENT_POSE, prefersReducedMotion, type Pose } from "../../../brand";
import { cn } from "../../../components/ui";
import { BrowserFrame, BubbleGlyph } from "./scene-kit";

const FILES = [
  ["PDF", "Shipping policy.pdf"],
  ["DOC", "Size guide.docx"],
  ["URL", "help.fernwood.shop"],
  ["MD", "Returns.md"],
] as const;

const PRODUCTS = [
  ["Linen shirt", "$68", "shirt"],
  ["Canvas tote", "$34", "tote"],
  ["Wool beanie", "$22", "beanie"],
] as const;

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
const EASE_IN_OUT = "cubic-bezier(0.65, 0, 0.35, 1)";

/** Timeline, ms from the slide opening. */
const AT = { filesIn: 200, gulp: 2700, storeIn: 3600, bubbleIn: 3900, note: 4500, done: 4900 };

export function KnowledgeScene() {
  const stage = useRef<HTMLDivElement>(null);
  const files = useRef<(HTMLDivElement | null)[]>([]);
  const ami = useRef<HTMLDivElement>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const note = useRef<HTMLDivElement>(null);
  // Reduced motion starts (and stays) on the final frame: the store with the helper ready.
  const [store, setStore] = useState(() => prefersReducedMotion());
  const [pose, setPose] = useState<Pose>(() => (prefersReducedMotion() ? MOMENT_POSE.ready : MOMENT_POSE.processing));

  useLayoutEffect(() => {
    if (prefersReducedMotion() || !stage.current) return;
    const animations: Animation[] = [];
    const play = (el: HTMLElement | null, frames: Keyframe[], delay: number, duration: number, easing = EASE) => {
      if (el) animations.push(el.animate(frames, { delay, duration, easing, fill: "both" }));
    };
    const centre = (el: HTMLElement) => {
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    };

    // 1. Files drop in, then fly one by one into Ami.
    const target = ami.current ? centre(ami.current) : null;
    files.current.forEach((file, index) => {
      if (!file || !target) return;
      const from = centre(file);
      const dx = target.x - from.x;
      const dy = target.y - from.y;
      play(
        file,
        [
          { opacity: 0, transform: "translateY(-14px)" },
          { opacity: 1, transform: "none", offset: 0.2 },
          { opacity: 1, transform: "none", offset: 0.55 },
          { opacity: 0, transform: `translate(${dx}px, ${dy}px) scale(0.25)` },
        ],
        AT.filesIn + index * 160,
        2000,
        EASE_IN_OUT,
      );
    });
    // 2. Ami takes them in: one small gulp.
    play(ami.current, [{ transform: "none" }, { transform: "scale(1.12)", offset: 0.4 }, { transform: "none" }], AT.gulp, 380);
    // 3. The store opens; the helper pops into its corner; the note rises.
    const timers = [
      window.setTimeout(() => setPose(MOMENT_POSE.ready), AT.gulp + 200),
      window.setTimeout(() => setStore(true), AT.storeIn),
    ];
    const visibility = () => animations.forEach((a) => (document.hidden ? a.pause() : a.play()));
    document.addEventListener("visibilitychange", visibility);
    return () => {
      document.removeEventListener("visibilitychange", visibility);
      timers.forEach((t) => window.clearTimeout(t));
      animations.forEach((a) => a.cancel());
    };
  }, []);

  useLayoutEffect(() => {
    if (!store || prefersReducedMotion()) return;
    const a = [
      bubble.current?.animate(
        [
          { opacity: 0, transform: "scale(0.3)" },
          { opacity: 1, transform: "scale(1.1)", offset: 0.75 },
          { opacity: 1, transform: "none" },
        ],
        { delay: AT.bubbleIn - AT.storeIn, duration: 420, easing: EASE, fill: "both" },
      ),
      note.current?.animate(
        [
          { opacity: 0, transform: "translateY(8px)" },
          { opacity: 1, transform: "none" },
        ],
        { delay: AT.note - AT.storeIn, duration: 360, easing: EASE, fill: "both" },
      ),
    ];
    return () => a.forEach((x) => x?.cancel());
  }, [store]);

  return (
    <div ref={stage} aria-hidden="true" className="relative h-full min-h-0">
      {store ? (
        <div className="ami-rise-in flex h-full flex-col">
          <BrowserFrame url="fernwood.shop" className="h-full">
            <div className="relative flex flex-1 flex-col gap-3 p-4">
              <nav className="flex items-center gap-4 text-caption text-text-2">
                <strong className="mr-2 font-display text-label font-semibold text-text">Fernwood</strong>
                <span>New in</span>
                <span>Clothing</span>
                <span>Bags</span>
                <span className="font-semibold text-danger">Sale</span>
                <b className="ml-auto flex items-center gap-1 font-semibold text-text">
                  Cart <i className="grid size-5 place-items-center rounded-pill bg-inverse font-mono text-caption not-italic text-inverse-text">2</i>
                </b>
              </nav>
              <div className="flex items-center justify-between rounded-tile bg-surface-2 px-4 py-3">
                <span className="flex flex-col">
                  <small className="text-caption text-text-2">Autumn edit</small>
                  <b className="text-label font-semibold text-text">Free shipping on orders over $50</b>
                </span>
                <em className="rounded-input bg-inverse px-2.5 py-1.5 text-caption font-semibold not-italic text-inverse-text">Shop now</em>
              </div>
              <div className="grid grid-cols-3 gap-3">
                {PRODUCTS.map(([name, price, kind]) => (
                  <p key={name} className="flex flex-col gap-1.5 rounded-tile border border-border p-2">
                    <span className="grid h-20 place-items-center rounded-input bg-surface-2 text-text-3">
                      <ProductArt kind={kind} />
                    </span>
                    <span className="flex items-baseline justify-between gap-2">
                      <b className="truncate text-caption font-semibold text-text">{name}</b>
                      <small className="font-mono text-caption nums text-text-2">{price}</small>
                    </span>
                    <em className="text-caption not-italic text-text-2 underline underline-offset-4">Add to cart</em>
                  </p>
                ))}
              </div>
              <div ref={note} className="absolute right-20 bottom-4 flex flex-col rounded-panel border border-border bg-surface px-4 py-2.5 shadow-overlay">
                <b className="text-caption font-semibold text-text">Ready to answer from 4 sources</b>
                <span className="text-caption text-text-3">Shipping · Sizes · Help center · Returns</span>
              </div>
              <div
                ref={bubble}
                className="absolute right-4 bottom-4 grid size-12 place-items-center rounded-button bg-inverse text-inverse-text shadow-overlay"
              >
                <BubbleGlyph />
              </div>
            </div>
          </BrowserFrame>
        </div>
      ) : (
        <div className="grid h-full grid-cols-12 items-center gap-6">
          <div className="col-span-7 flex flex-col gap-3 rounded-panel border border-border bg-surface p-5 shadow-card">
            <p className="flex items-center gap-2 text-caption text-text-2">
              <span className="eyebrow">Knowledge</span> Published to your helper
            </p>
            <div className="flex flex-col gap-2">
              {FILES.map(([kind, name], index) => (
                <div
                  key={name}
                  ref={(el) => {
                    files.current[index] = el;
                  }}
                  className="flex h-11 items-center gap-3 rounded-tile border border-border bg-surface px-3"
                >
                  <b className={cn("w-10 rounded-code py-0.5 text-center font-mono text-caption", kind === "URL" ? "bg-accent-wash text-accent-text" : "bg-surface-2 text-text-2")}>
                    {kind}
                  </b>
                  <span className="truncate text-label text-text">{name}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="col-span-5 flex flex-col items-center gap-3">
            <div ref={ami}>
              <AmiSprite pose={pose} scale={5} label="" />
            </div>
            <span className="flex items-center gap-2 text-caption text-text-2">
              <AmiHeadMark size={20} label="" /> Reading your files
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

/** Simple drawn product placeholders (no photos). */
function ProductArt({ kind }: { kind: "shirt" | "tote" | "beanie" }) {
  const d =
    kind === "shirt"
      ? "M8 4h3l1 2 1-2h3l5 4-3 3-2-1v10H7V10l-2 1-3-3z"
      : kind === "tote"
        ? "M8 9V6a4 4 0 0 1 8 0v3M4 9h16l-1 12H5z"
        : "M4 15a8 8 0 0 1 16 0zM3 15h18v4H3zM12 3v4";
  return (
    <svg width="40" height="40" viewBox="0 0 24 24" aria-hidden="true">
      <path d={d} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}
