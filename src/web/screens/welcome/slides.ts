// The welcome tour's content. Pure data.
import type { MascotMotion } from "./mascot";

export type SceneId = "site" | "chat" | "approval" | "knowledge" | "steps" | "workspace";

export interface Slide {
  id: SceneId;
  eyebrow: string;
  /** Six words at most (onboarding headline rule). `{name}` is the first name. */
  headline: string;
  body: string;
  /** The one primary action. The last slide's action is the workspace form instead. */
  next: string | null;
  mascot: MascotMotion;
}

export const SLIDES: readonly Slide[] = [
  {
    id: "site",
    eyebrow: "Welcome",
    headline: "Welcome to Ami, {name}.",
    body: "Ami puts a helper inside your website, so every visitor gets a guide.",
    next: "Show me how",
    mascot: "wave",
  },
  {
    id: "chat",
    eyebrow: "Answers",
    headline: "A helper inside your product.",
    body: "Visitors ask in their own words. Ami answers, then points them to the exact button on the page.",
    next: "Next",
    mascot: "talk",
  },
  {
    id: "approval",
    eyebrow: "Actions",
    headline: "The last click is yours.",
    body: "Ami fills in forms and clicks through your app. It stops before anything that sends, pays or deletes, and visitors can stop it at any time.",
    next: "Next",
    mascot: "point",
  },
  {
    id: "knowledge",
    eyebrow: "Knowledge",
    headline: "It knows your business.",
    body: "Add documents and help pages. Ami answers from what you publish and cites the source.",
    next: "Next",
    mascot: "read",
  },
  {
    id: "steps",
    eyebrow: "Setup",
    headline: "Four steps to go live.",
    body: "Connect a model, give your agent a purpose, add knowledge, then install the widget on your site.",
    next: "Create my workspace",
    mascot: "walk",
  },
  {
    id: "workspace",
    eyebrow: "Last step",
    headline: "Name your workspace.",
    body: "A workspace holds your agents, knowledge and websites. You can invite your team later.",
    next: null,
    mascot: "idle",
  },
];

export const LAST_STEP = SLIDES.length;

/** Step numbers in the URL are 1-based; anything unusable falls back to the first slide. */
export function parseStep(value: string | null | undefined): number {
  const step = Number.parseInt(value ?? "", 10);
  if (!Number.isFinite(step)) return 1;
  return Math.min(LAST_STEP, Math.max(1, step));
}

export function firstName(name: string | null | undefined): string {
  const first = (name ?? "").trim().split(/\s+/)[0] ?? "";
  return first.slice(0, 40);
}

/** The headline with the visitor's first name, or without the name clause if there is none. */
export function headlineFor(slide: Slide, name: string | null | undefined): string {
  const first = firstName(name);
  return first ? slide.headline.replace("{name}", first) : slide.headline.replace(", {name}", "");
}
