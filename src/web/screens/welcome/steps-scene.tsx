// Setup as a journey: Ami walks a track past four stations; each builds its own small picture as
// Ami arrives and gets a check. Plays once per visit; reduced motion shows the finished journey.
// Decorative: the slide copy lists the same steps.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AmiHeadMark, AmiSprite, MOMENT_POSE, POSE_CYCLES, prefersReducedMotion, type Pose } from "../../../brand";
import { ICON_PROPS, Icon } from "../../../brand/icons";
import { AmiDot, cn } from "../../../components/ui";
import { BubbleGlyph, Caret } from "./scene-kit";

const STATIONS = [
  { title: "Connect a model", detail: "OpenAI, Anthropic or a trial" },
  { title: "Give it a purpose", detail: "Instructions and allowed actions" },
  { title: "Add knowledge", detail: "Documents and help pages" },
  { title: "Install the widget", detail: "One script tag" },
] as const;

const WALK_MS = 900;
const STAY_MS = 1100;
const PURPOSE = "Help shoppers find sizes and track orders.";
const SNIPPET = '<script src="ami.js">';
const SCALE = 3;

export function StepsScene() {
  const stage = useRef<HTMLDivElement>(null);
  const stations = useRef<(HTMLDivElement | null)[]>([]);
  const walker = useRef<HTMLDivElement>(null);
  const fill = useRef<HTMLDivElement>(null);
  const reduced = prefersReducedMotion();
  const [reached, setReached] = useState<number>(reduced ? STATIONS.length : 0);
  const [pose, setPose] = useState<Pose>(reduced ? MOMENT_POSE.endCard : MOMENT_POSE.moving);
  const [typed, setTyped] = useState(reduced ? { purpose: PURPOSE.length, snippet: SNIPPET.length } : { purpose: 0, snippet: 0 });

  useLayoutEffect(() => {
    const box = stage.current?.getBoundingClientRect();
    const w = walker.current;
    if (!box || !w || !fill.current) return;
    const xs = stations.current.map((s) => {
      const r = s!.getBoundingClientRect();
      return r.left - box.left + r.width / 2;
    });
    const half = w.getBoundingClientRect().width / 2;
    if (prefersReducedMotion()) {
      w.style.transform = `translateX(${xs[xs.length - 1] - half}px)`;
      fill.current.style.transform = `scaleX(${xs[xs.length - 1] / box.width})`;
      return;
    }
    const animations: Animation[] = [];
    const timers: number[] = [];
    let at = 400;
    let previous = 0;
    xs.forEach((x, index) => {
      const target = x - half;
      animations.push(
        w.animate([{ transform: `translateX(${previous}px)` }, { transform: `translateX(${target}px)` }], {
          delay: at,
          duration: WALK_MS,
          easing: "cubic-bezier(0.45, 0, 0.55, 1)",
          fill: "both",
        }),
        fill.current!.animate(
          [{ transform: `scaleX(${(previous + half) / box.width})` }, { transform: `scaleX(${x / box.width})` }],
          { delay: at, duration: WALK_MS, easing: "linear", fill: "both" },
        ),
      );
      timers.push(window.setTimeout(() => setReached(index + 1), at + WALK_MS));
      previous = target;
      at += WALK_MS + STAY_MS;
    });
    // Walk cycle (with a stepped hop, since the vector Ami shares one walking drawing), then celebrate.
    let frame = 0;
    const [[walkA], [walkB]] = POSE_CYCLES.walk;
    const cycle = window.setInterval(() => {
      frame += 1;
      setPose(frame % 2 ? walkB : walkA);
    }, 160);
    const hop = w.firstElementChild?.animate([{ translate: "0 0" }, { translate: `0 -${SCALE}px` }, { translate: "0 0" }], {
      duration: 320,
      iterations: Math.ceil((at - STAY_MS) / 320),
      delay: 400,
      easing: "steps(2, jump-none)",
    });
    if (hop) animations.push(hop);
    timers.push(
      window.setTimeout(() => {
        window.clearInterval(cycle);
        setPose(MOMENT_POSE.endCard);
      }, at - STAY_MS + 200),
    );
    const visibility = () => animations.forEach((a) => (document.hidden ? a.pause() : a.play()));
    document.addEventListener("visibilitychange", visibility);
    return () => {
      document.removeEventListener("visibilitychange", visibility);
      window.clearInterval(cycle);
      timers.forEach((t) => window.clearTimeout(t));
      animations.forEach((a) => a.cancel());
    };
  }, []);

  // Type the purpose and the snippet when their stations are reached.
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const key = reached === 2 ? "purpose" : reached === 4 ? "snippet" : null;
    if (!key) return;
    const text = key === "purpose" ? PURPOSE : SNIPPET;
    let count = 0;
    const timer = window.setInterval(() => {
      count += 1;
      setTyped((current) => ({ ...current, [key]: count }));
      if (count >= text.length) window.clearInterval(timer);
    }, 22);
    return () => window.clearInterval(timer);
  }, [reached]);

  return (
    <div ref={stage} aria-hidden="true" className="relative flex flex-col gap-4 rounded-panel border border-border bg-surface p-5 shadow-card">
      <p className="flex items-center gap-2 text-caption text-text-2">
        <span className="eyebrow">Setup</span> About 10 minutes
      </p>
      <div className="grid grid-cols-4 gap-4">
        {STATIONS.map((station, index) => {
          const on = reached > index;
          return (
            <div
              key={station.title}
              ref={(el) => {
                stations.current[index] = el;
              }}
              className="flex min-w-0 flex-col gap-3"
            >
              <div
                className={cn(
                  "flex h-28 flex-col justify-center gap-2 rounded-tile border p-3 transition-colors duration-300",
                  on ? "border-border-strong bg-surface" : "border-border bg-surface-2",
                )}
              >
                {art(index, on, typed)}
              </div>
              <p className="flex items-start gap-2">
                <span
                  className={cn(
                    "grid size-6 shrink-0 place-items-center rounded-code font-mono text-caption",
                    on ? "bg-accent text-on-accent" : "bg-surface-2 text-text-2",
                  )}
                >
                  {on ? <Icon.ready {...ICON_PROPS} /> : index + 1}
                </span>
                <span className="flex min-w-0 flex-col">
                  <b className="text-label font-semibold text-text">{station.title}</b>
                  <small className="text-caption text-text-3">{station.detail}</small>
                </span>
              </p>
            </div>
          );
        })}
      </div>
      <div className="relative mt-24 h-1 bg-border">
        <div ref={fill} className="absolute inset-0 origin-left bg-text-2" style={{ transform: "scaleX(0)" }} />
      </div>
      <div ref={walker} className="absolute bottom-6 left-0">
        <div>
          <AmiSprite pose={pose} scale={SCALE} label="" />
        </div>
      </div>
    </div>
  );
}

function art(index: number, on: boolean, typed: { purpose: number; snippet: number }) {
  if (index === 0)
    return (
      <>
        <span className="flex gap-1.5 text-caption font-semibold text-text">
          <span className="rounded-input border border-border px-2 py-0.5">OpenAI</span>
          <span className="rounded-input border border-border px-2 py-0.5">Anthropic</span>
        </span>
        <em className="flex items-center gap-1.5 text-caption not-italic text-text-2">
          {on ? <AmiDot /> : <i className="size-2 bg-border-strong" />}
          {on ? "Connected" : "Not connected"}
        </em>
      </>
    );
  if (index === 1)
    return (
      <>
        <span className="flex items-center gap-2 text-caption font-semibold text-text">
          <AmiHeadMark size={22} label="" /> Store helper
        </span>
        <small className="min-h-8 text-caption text-text-2">
          {on ? PURPOSE.slice(0, typed.purpose) : ""}
          {on && typed.purpose < PURPOSE.length ? <Caret /> : null}
        </small>
      </>
    );
  if (index === 2)
    return (
      <span className="flex gap-1.5">
        {["PDF", "DOC", "URL"].map((kind) => (
          <span
            key={kind}
            className={cn(
              "flex flex-1 flex-col gap-1 rounded-input border p-1.5 transition-colors",
              on ? "border-border-strong bg-surface" : "border-border",
            )}
          >
            <b className="font-mono text-caption text-text-2">{kind}</b>
            <i className="h-1 bg-border" />
            <i className="h-1 w-2/3 bg-border" />
          </span>
        ))}
      </span>
    );
  return (
    <>
      <code className="min-h-5 truncate rounded-code bg-surface-2 px-1.5 font-mono text-caption text-text">
        {on ? SNIPPET.slice(0, typed.snippet) : ""}
        {on && typed.snippet < SNIPPET.length ? <Caret /> : null}
      </code>
      <span className="relative flex h-14 flex-col gap-1 rounded-input border border-border p-1.5">
        <i className="h-1 w-1/2 bg-border" />
        <i className="h-1 w-2/3 bg-border" />
        {on ? (
          <>
            <span className="absolute right-1 bottom-1 grid size-6 place-items-center rounded-code bg-inverse text-inverse-text">
              <BubbleGlyph size={14} />
            </span>
            <em className="absolute bottom-1 left-1.5 text-caption font-semibold not-italic text-accent-text">Live</em>
          </>
        ) : null}
      </span>
    </>
  );
}
