/**
 * Tutorials and examples shown on the home page.
 *
 * Starting a tutorial:  createProject(title, { tutorial: { id, step: 0 }, code: startTs ?? "", blocks: null })
 * Opening an example:   createProject(title, { code: exampleTs, mode: "blocks", blocks: null })
 * (The editor builds the blocks from `code` when `blocks` is null.)
 */

import { EXAMPLE_LIST } from "./examples";
import { TUTORIAL_LIST } from "./tutorials";
import type { GalleryRow, Tutorial } from "./types";

export type { GalleryRow, Tutorial, TutorialStep } from "./types";

/** Every tutorial and example, tutorials first. */
export const TUTORIALS: Tutorial[] = [...TUTORIAL_LIST, ...EXAMPLE_LIST];

const BY_ID: ReadonlyMap<string, Tutorial> = new Map(TUTORIALS.map((t) => [t.id, t]));

/** The tutorial or example with this id, or null. */
export function getTutorial(id: string): Tutorial | null {
  return BY_ID.get(id) ?? null;
}

/** The content rows of the home page, in order. */
export const GALLERY: GalleryRow[] = [
  {
    id: "tutorials",
    title: "Tutorials",
    items: ["flashing-heart", "name-tag", "smiley-buttons", "dice", "love-meter", "micro-chat"],
  },
  {
    id: "tutorials-v2",
    title: "Tutorials for the new micro:bit (V2)",
    items: ["pet-hamster", "countdown", "morse-chat", "clap-lights", "blow-away", "cat-napping"],
  },
  {
    id: "games",
    title: "Games",
    items: [
      "rock-paper-scissors",
      "coin-flipper",
      "hot-potato",
      "reaction-time",
      "tug-of-led",
      "magic-button-trick",
      "snap-the-dot",
      "karel-the-led",
      "crashy-bird",
    ],
  },
  {
    id: "radio-games",
    title: "Radio Games",
    items: ["multi-dice", "mood-radio", "tele-potato", "fireflies", "hot-or-cold", "voting-machine"],
  },
  { id: "fashion", title: "Fashion", items: ["duct-tape-wallet", "watch", "step-counter", "name-badge"] },
  { id: "music", title: "Music", items: ["hack-your-headphones", "banana-keyboard", "guitar"] },
  { id: "toys", title: "Toys", items: ["inchworm", "milk-carton-robot", "robot-unicorn", "two-player-maze"] },
  { id: "science", title: "Science", items: ["timing-gates", "soil-moisture", "plant-watering"] },
  { id: "tools", title: "Tools", items: ["stopwatch", "level", "compass", "plot-acceleration", "light-level-meter"] },
];

/** The tutorials of a gallery row (unknown ids are skipped). */
export function galleryItems(row: GalleryRow): Tutorial[] {
  return row.items.map((id) => BY_ID.get(id)).filter((t): t is Tutorial => t !== undefined);
}

/** Case-insensitive search over titles, descriptions and keywords; every word must match. */
export function searchTutorials(query: string): Tutorial[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  return TUTORIALS.filter((t) => {
    const haystack = [t.title, t.description, ...(t.keywords ?? [])].join(" ").toLowerCase();
    return words.every((w) => haystack.includes(w));
  });
}
