// First-run tour for a new account: what Ami does, then create the workspace
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { stepIn, useTheme, type ThemePref } from "../../brand";
import { Illustration } from "../../brand/illustrations";
import { Button, SegmentedControl, StepSquares, Wordmark, cn } from "../../components/ui";
import type { Organization } from "../api";
import { OrganizationForm } from "./workspace";
import { KnowledgeScene } from "./welcome/knowledge-scene";
import { WelcomeMascot } from "./welcome/mascot";
import { SiteScene } from "./welcome/site-scene";
import { LAST_STEP, SLIDES, headlineFor, parseStep, type SceneId } from "./welcome/slides";
import { StepsScene } from "./welcome/steps-scene";

const THEMES: { value: ThemePref; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System" },
];

const SITE_SCENES: SceneId[] = ["site", "chat", "approval"];

export function WelcomeTour({ name, onCreated }: { name: string; onCreated: (org: Organization) => void | Promise<void> }) {
  const { theme, setTheme } = useTheme();
  // Read ?step= on the first render, so a reload keeps the visitor's place.
  const [step, setStep] = useState(() => parseStep(new URLSearchParams(window.location.search).get("step")));
  const [direction, setDirection] = useState<1 | -1>(1);
  const [created, setCreated] = useState(false);
  const [draft, setDraft] = useState({ name: "", slug: "" });
  const heading = useRef<HTMLHeadingElement>(null);
  const copy = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const moved = useRef(false);
  const previous = useRef(step);

  const go = useCallback((next: number) => {
    const target = Math.min(LAST_STEP, Math.max(1, next));
    setStep((current) => {
      if (target === current) return current;
      setDirection(target > current ? 1 : -1);
      moved.current = true;
      return target;
    });
  }, []);

  useLayoutEffect(() => {
    window.history.replaceState(window.history.state, "", `/welcome?step=${step}`);
    const before = previous.current;
    previous.current = step;
    if (!moved.current) return;
    // The new step's heading takes focus, so keyboard and screen reader users follow.
    heading.current?.focus({ preventScroll: true });
    const timelines = [copy.current && stepIn(copy.current, direction)];
    // Slides 1-3 share one website: keep it in place; only its page changes.
    const sharedStage = [before, step].every((value) => value <= 3);
    if (stage.current && !sharedStage) timelines.push(stepIn(stage.current, direction, { delay: 0.06 }));
    return () => timelines.forEach((t) => t?.progress(1).kill());
  }, [step, direction]);

  useEffect(() => {
    const keys = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || created) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable], [role=radiogroup]")) return;
      if (event.key === "ArrowRight" || event.key === "PageDown") go(step + 1);
      else if (event.key === "ArrowLeft" || event.key === "PageUp") go(step - 1);
      else if (event.key === "Home") go(1);
      else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  }, [go, step, created]);

  const current = SLIDES[step - 1];
  const last = step === LAST_STEP;
  const layout = current.id === "steps" ? "stacked" : last ? "form" : "split";
  const site = SITE_SCENES.includes(current.id);

  return (
    <div className="flex h-dvh min-h-0 flex-col bg-surface">
      <header className="flex shrink-0 items-center justify-between gap-4 px-8 py-5">
        <Wordmark size="md" />
        <div className="flex items-center gap-4">
          <SegmentedControl label="Color theme" options={THEMES} value={theme} onChange={(value) => setTheme(value)} />
          {!last ? (
            <Button variant="ghost" onClick={() => go(LAST_STEP)}>
              Skip tour
            </Button>
          ) : null}
        </div>
      </header>

      <main className="flex min-h-0 flex-1 overflow-y-auto px-8 py-4">
        <div
          data-step={step}
          className={cn(
            "m-auto w-full max-w-6xl",
            layout === "stacked" ? "flex flex-col gap-8" : "grid grid-cols-1 items-center gap-12 md:grid-cols-12",
          )}
        >
          <section
            ref={copy}
            key={`copy-${current.id}`}
            aria-labelledby="welcome-heading"
            className={cn("flex min-w-0 flex-col gap-4", layout === "split" && "md:col-span-5", layout === "form" && "md:col-span-6")}
          >
            <p className="eyebrow">{current.eyebrow}</p>
            <h1 id="welcome-heading" ref={heading} tabIndex={-1} className="text-display font-display text-text outline-none">
              {headlineFor(current, name)}
            </h1>
            <p className="max-w-copy text-body text-text-2">{current.body}</p>
            {last ? (
              <div className="mt-4 max-w-md">
                <OrganizationForm onReady={() => setCreated(true)} onCreated={onCreated} onDraft={setDraft} />
              </div>
            ) : null}
          </section>

          {last ? (
            <div ref={stage} key="stage-workspace" aria-hidden="true" className="hidden md:col-span-6 md:block">
              <div className="relative flex h-96 flex-col items-center justify-center gap-2 overflow-hidden rounded-panel border border-border bg-surface-2">
                <Illustration name={created ? "success" : "workspace"} size={300} className="ami-page-in" />
                {/* Live preview: the workspace card fills in as the business name is typed. */}
                <div className="absolute top-6 left-6 flex min-w-56 items-center gap-3 rounded-panel border border-border bg-surface px-3 py-2.5 shadow-overlay transition-all duration-300">
                  <span className="grid size-9 shrink-0 place-items-center rounded-tile bg-accent-wash text-label font-semibold text-accent-text">
                    {(draft.name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? "").join("") || "A")}
                  </span>
                  <span className="flex min-w-0 flex-col">
                    <span className={cn("truncate text-row", draft.name.trim() ? "text-text" : "text-text-3")}>{draft.name.trim() || "Your business"}</span>
                    <span className="truncate font-mono text-caption text-text-3">{draft.slug ? `workspace/${draft.slug}` : "workspace/your-business"}</span>
                  </span>
                  {created && <span className="ml-auto rounded-pill bg-accent px-2 py-0.5 text-caption font-medium text-paper">Ready</span>}
                </div>
                <div className="absolute right-10 bottom-8">
                  <WelcomeMascot motion={created ? "celebrate" : current.mascot} scale={4} flip />
                </div>
              </div>
            </div>
          ) : (
            <div
              ref={stage}
              key={site ? "stage-site" : `stage-${current.id}`}
              className={cn("relative hidden min-w-0 md:block", layout === "split" ? "h-104 md:col-span-7" : "w-full")}
            >
              {site ? (
                <SiteScene
                  mode={current.id === "site" ? "home" : current.id === "chat" ? "chat" : "team"}
                  onOpen={() => go(step + 1)}
                />
              ) : current.id === "knowledge" ? (
                <KnowledgeScene />
              ) : (
                <StepsScene />
              )}
              {current.id === "site" ? (
                <div aria-hidden="true" className="pointer-events-none absolute -bottom-4 -left-20 z-raised">
                  <WelcomeMascot motion={current.mascot} scale={5} />
                </div>
              ) : null}
            </div>
          )}
        </div>
      </main>

      {/* Back and Next stay in the same place on every slide. */}
      <footer className="flex shrink-0 items-center justify-between gap-4 border-t border-border bg-surface-2 px-8 py-3">
        <div className="flex items-center gap-3">
          <StepSquares step={step} total={LAST_STEP} />
          <p className="text-caption nums text-text-3" role="status" aria-live="polite">
            Step {step} of {LAST_STEP}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="secondary" disabled={step === 1 || created} onClick={() => go(step - 1)}>
            Back
          </Button>
          {current.next ? <Button onClick={() => go(step + 1)}>{current.next}</Button> : null}
        </div>
      </footer>
    </div>
  );
}
