// Hero copy. Every word is a canonical term from docs/brand/lexicon.md (v0.5, web platform), pulled
// from T where a key exists. The strings marked PROPOSED have no lexicon.ts key yet; they use
// canonical wording (lexicon §1 "Pointing" and the trust line, §2.1 "point" and "source") and should
// move to T.hero when the lexicon owner adds it.
// Sample content (the form, the question, the answer) is data, as in Showcase.tsx.

import { T, sourceLabel } from "../lexicon";

export type HeroBeat = "ask" | "point" | "source" | "click";

export const HERO_BEATS: readonly HeroBeat[] = ["ask", "point", "source", "click"];

export const HERO_COPY = {
  /** PROPOSED T.hero.headline. 5 words. `mark` is the highlighted word. */
  headline: { before: `Ask out loud. ${T.product.name}`, mark: "points", after: "." },
  /** Support line: T.product.descriptor ("A helper inside your website."). */
  support: T.product.descriptor,
  /** One keyword per beat. Ask is a lexicon key; Point, Source and You click are PROPOSED keys. */
  beats: {
    ask: T.actions.ask,
    point: "Point", // PROPOSED T.hero.beats.point (lexicon §2.1: verb "point")
    source: "Source", // PROPOSED T.hero.beats.source (lexicon §2.1: noun "source")
    click: "You click", // PROPOSED T.hero.beats.click (lexicon §1 "Pointing": "Ami shows the way. You click.")
  } satisfies Record<HeroBeat, string>,
  listening: T.status.listening,
  /** Push-to-talk, the same keys and words as the widget (widget/src/pilot-widget.ts TALK_HINT). */
  talk: { keys: ["ctrl", "space"], before: "Hold", after: "to talk" },
  /** PROPOSED T.trust. The lexicon's one trust line (§3), word for word. */
  trust: "Answers come from what you publish.",
  /** Beat 4 chip. PROPOSED T.hero.lastClick. Design principle 3 (docs/ami-design-system.md §1). */
  lastClick: "The last click is yours.",
  tagline: T.product.tagline,
} as const;

/**
 * Sample data for the mock e-service form: an LGU business permit renewal, step 2 of 4. Name and
 * TIN are filled, the valid ID is missing, so Next stays disabled. Ami points at Upload ID; the
 * visitor presses it. All names and numbers are synthetic.
 */
export const HERO_SAMPLE = {
  windowTitle: "eServices · Business Permit Renewal",
  /** The agent's name in the answer card header (sample data). */
  agent: "Permits helper",
  stepLabel: "Owner details",
  step: 2,
  steps: 4,
  fields: [
    { label: "Owner name", value: "Juan dela Cruz" },
    { label: "TIN", value: "123-456-789-000", mono: true },
  ],
  idLabel: "Valid ID",
  idEmpty: "No file chosen",
  /** The target: the one button Ami points at. */
  target: "Upload ID",
  back: "Back",
  next: "Next",
  question: "Why can't I click Next?",
  /** Answer: action first (the button by name), then the reason; the source chip follows. */
  answer: { before: "Click", target: "Upload ID", after: " first. A valid ID is required before you can continue." },
  source: { doc: "Permit guide", page: 2 },
  sourceText: sourceLabel("Permit guide", 2),
} as const;
