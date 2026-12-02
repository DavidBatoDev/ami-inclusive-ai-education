/**
 * Recognises toolbox category names and block names written in **bold** in tutorial text, so the
 * tutorial card can show them in their category colour (like MakeCode's block references).
 */

export interface TermMatch {
  kind: "category" | "block";
  /** Category id, e.g. "basic". */
  category: string;
}

const CATEGORY_NAMES: Record<string, string> = {
  basic: "basic",
  input: "input",
  music: "music",
  led: "led",
  radio: "radio",
  loops: "loops",
  logic: "logic",
  variables: "variables",
  math: "math",
  functions: "functions",
  arrays: "arrays",
  text: "text",
  game: "game",
  images: "images",
  pins: "pins",
  serial: "serial",
  control: "control",
  extensions: "extensions",
  advanced: "advanced",
};

/** Block-name prefixes (lower case), most specific first. */
const BLOCK_PREFIXES: readonly [string, string][] = [
  ["on radio received", "radio"],
  ["radio ", "radio"],
  ["received packet", "radio"],
  ["on start", "basic"],
  ["forever", "basic"],
  ["show icon", "basic"],
  ["show number", "basic"],
  ["show leds", "basic"],
  ["show string", "basic"],
  ["show arrow", "basic"],
  ["clear screen", "basic"],
  ["pause", "basic"],
  ["set loud sound threshold", "input"],
  ["set accelerometer range", "input"],
  ["on button", "input"],
  ["on shake", "input"],
  ["on logo", "input"],
  ["on loud sound", "input"],
  ["on quiet sound", "input"],
  ["on pin", "input"],
  ["on gesture", "input"],
  ["button a is pressed", "input"],
  ["button b is pressed", "input"],
  ["logo is pressed", "input"],
  ["acceleration", "input"],
  ["light level", "input"],
  ["compass heading", "input"],
  ["temperature", "input"],
  ["sound level", "input"],
  ["calibrate compass", "input"],
  ["running time", "input"],
  ["play tone", "music"],
  ["play sound", "music"],
  ["play melody", "music"],
  ["ring tone", "music"],
  ["rest for", "music"],
  ["set volume", "music"],
  ["stop all sounds", "music"],
  ["set tempo", "music"],
  ["change tempo", "music"],
  ["stop melody", "music"],
  ["plot bar graph", "led"],
  ["plot", "led"],
  ["unplot", "led"],
  ["toggle x", "led"],
  ["point x", "led"],
  ["set brightness", "led"],
  ["stop animation", "led"],
  ["repeat", "loops"],
  ["while", "loops"],
  ["for index", "loops"],
  ["for element", "loops"],
  ["every ", "loops"],
  ["pause until", "loops"],
  ["if ", "logic"],
  ["if", "logic"],
  ["then", "logic"],
  ["else", "logic"],
  ["not", "logic"],
  ["and", "logic"],
  ["or", "logic"],
  ["true", "logic"],
  ["false", "logic"],
  ["0 = 0", "logic"],
  ["0 < 0", "logic"],
  ["0 ≠ 0", "logic"],
  ["make a variable", "variables"],
  ["pick random", "math"],
  ["0 + 0", "math"],
  ["0 - 0", "math"],
  ["0 × 0", "math"],
  ["0 / 0", "math"],
  ["remainder of", "math"],
  ["absolute of", "math"],
  ["square root", "math"],
  ["round", "math"],
  ["constrain", "math"],
  ["map ", "math"],
  ["call ", "functions"],
  ["make a function", "functions"],
  ["join", "text"],
  ["create sprite", "game"],
  ["change score", "game"],
  ["set score", "game"],
  ["game over", "game"],
  ["digital write", "pins"],
  ["digital read", "pins"],
  ["analog write", "pins"],
  ["analog read", "pins"],
  ["servo write", "pins"],
  ["serial write", "serial"],
  ["serial read", "serial"],
  // Generic variable blocks last, so "set volume" or "change score" match their own category first.
  ["change ", "variables"],
  ["set ", "variables"],
  ["set", "variables"],
];

/** Classifies a bold phrase as a category name, a block name, or neither (null). */
export function classifyTerm(text: string): TermMatch | null {
  const trimmed = text.trim();
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();
  // Category names are capitalised in the text ("Basic", "LED").
  if (/^[A-Z]/.test(trimmed) && CATEGORY_NAMES[lower]) return { kind: "category", category: CATEGORY_NAMES[lower] };
  for (const [prefix, category] of BLOCK_PREFIXES) {
    const exactWord = !prefix.endsWith(" ") && prefix.length <= 4;
    if (exactWord ? lower === prefix || lower.startsWith(prefix + " ") : lower.startsWith(prefix)) {
      return { kind: "block", category };
    }
  }
  return null;
}
