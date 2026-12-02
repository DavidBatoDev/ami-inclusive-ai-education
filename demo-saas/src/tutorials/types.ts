export interface TutorialStep {
  /** Short heading shown above the step, e.g. "Draw a heart". */
  title: string;
  /**
   * Step text. Markdown subset: paragraphs separated by a blank line, **bold** for toolbox
   * categories, block names and on-screen controls, *italic* for emphasis, and "- " bullet lists.
   */
  markdown: string;
  /** The whole program as it should look after this step (MakeCode-style TypeScript). */
  hintTs?: string;
}

export interface Tutorial {
  id: string;
  title: string;
  /** One or two sentences for the card dialog and search results. */
  description: string;
  kind: "tutorial" | "example";
  /** Motif key for src/art (CardArt). */
  art: string;
  steps: TutorialStep[];
  /** Starting code for a tutorial project (empty = the default on start + forever). */
  startTs?: string;
  /** Complete program opened by an example. */
  exampleTs?: string;
  /** Needs the micro:bit (V2) speaker, microphone or touch logo. */
  v2?: boolean;
  /** Purple ribbon on the home page card, e.g. "New? Start Here!". */
  ribbon?: string;
  /** Extra search words. */
  keywords?: string[];
}

export interface GalleryRow {
  id: string;
  title: string;
  /** Tutorial ids, in display order. */
  items: string[];
}
