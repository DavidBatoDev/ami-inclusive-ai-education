/**
 * Vendored from fde-academy/src/brand/mascot/sprites.ts: Ami's base pixel map (the pointing pose)
 * and the sprite palette. 22 x 27 cells, faces right; the hand tip is at col 21, row 9.
 * Only the one pose the widget draws is copied, so the embed stays small.
 */
export const SPRITE_W = 22;
export const SPRITE_H = 27;

/** Cell key -> color. Fixed hex (same in both themes), mirrors --ami-sprite-* in tokens.css. */
export const PALETTE = {
  ".": "transparent",
  K: "#101A4A", // ink outline
  G: "#FFFFFF", // body (ami)
  L: "#FFE0CE", // highlight
  B: "#FFF1E4", // belly
  W: "#FFFFFF", // eye white
  P: "#FF4FA0", // cheek
  D: "#10163A", // open mouth (speaking)
} as const;

export type CellKey = keyof typeof PALETTE;

export const POINTING: readonly string[] = [
  "......KKKK..KKKK......",
  ".....KWWWWKKWWWWK.....",
  ".....KWKKWKKWKKWK.....",
  ".....KWKKWKKWKKWK.....",
  "....KGWWWWGGWWWWGK....",
  "...KGGGGGGGGGGGGGGK...",
  "...KGLGGGGGGGGGGPGK...",
  "...KGGKGGGGGGGGKGGK...",
  "...KGGGKKKKKKKKGGGK...",
  "....KGGGGGGGGGGGGK..KK",
  ".....KKGGGGGGGGKK..KGK",
  "......KGGGGGGGGK..KGK.",
  "......KGBBBBGGGK.KGK..",
  "......KGBBBBGGGGKGK...",
  ".....KGGBBBBGGGGKK....",
  "....KGKGBBBBGGGK......",
  "...KGK.KGBBBBGGK......",
  "..KGGK.KGBBBBGGK......",
  "..KKK..KGBBBBGGK......",
  ".......KGGBBBGGK......",
  ".KK....KGGGGGGGK......",
  "KGK...KGGGGGGGGGK.....",
  "KGK..KGGGGGGGGGGK.....",
  "KGGKKGGGGGGGGGGK......",
  ".KKKKKKGGKKKKGGK......",
  "......KGGGK.KGGGK.....",
  "......KKKKK.KKKKK.....",
];
