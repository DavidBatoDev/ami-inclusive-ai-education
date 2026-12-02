/**
 * Matching a planned step's label against an element's accessible name, word by word. A short name
 * never wins just because the wanted label contains it: "LED" is not "show leds".
 */

/** Trailing words that only say what kind of control it is ("show icon block", "Save button"). */
const GENERIC_TAIL = new Set(["block", "button", "link"]);
/** Planned labels for unseen pages are guesses: "Add customer" should find "New customer". */
const CREATE_WORDS = new Set(["add", "new", "create"]);

/** Exact accessible name. A wrong role is only accepted at this score. */
export const EXACT_LABEL_SCORE = 10;
/** Below this, a label alone never decides what to point at. */
export const MIN_LABEL_SCORE = 4;

/** Lowercase words without punctuation or a trailing generic word ("Show icon block" -> show, icon). */
export function labelWords(value: string): string[] {
  const words = value.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  if (words.length > 1 && GENERIC_TAIL.has(words[words.length - 1]!)) words.pop();
  return words;
}

/**
 * The words of a name and, when it reads "name, value" (a block that shows its value: "pause (ms)
 * block, 500"), of the part before the first comma: the name without its current value.
 */
export function labelForms(value: string): string[][] {
  const forms = [labelWords(value)];
  const comma = value.indexOf(",");
  if (comma > 0) forms.push(labelWords(value.slice(0, comma)));
  // "pause (ms) block, 100" as a planner writes it from the screen: "pause (ms) 100".
  const bare = forms[0]!.filter((word) => !GENERIC_TAIL.has(word));
  if (bare.length && bare.length < forms[0]!.length) forms.push(bare);
  return forms.filter((words) => words.length > 0);
}

/** Same thing named, ignoring case, punctuation, a trailing "block"/"button" and a ", value" tail. */
export function sameLabel(name: string, want: string): boolean {
  const wanted = labelForms(want);
  return labelForms(name).some((named) => wanted.some((words) => sameWords(named, words)));
}

/** "forever block" -> "forever": the label as a person would say it in a sentence. */
export function plainLabel(label: string): string {
  const name = label.indexOf(",") > 0 ? label.slice(0, label.indexOf(",")) : label;
  return name.replace(/\s+(block|button|link)\s*$/i, "").trim() || label.trim();
}

const startsWith = (words: string[], prefix: string[]) =>
  prefix.length > 0 && prefix.length <= words.length && prefix.every((word, i) => words[i] === word);

export const sameWords = (a: string[], b: string[]) => a.length === b.length && startsWith(a, b);

const containsRun = (words: string[], run: string[]) => {
  for (let start = 1; start + run.length <= words.length; start += 1)
    if (run.every((word, i) => words[start + i] === word)) return true;
  return false;
};

const sameAfterCreateWord = (a: string[], b: string[]) =>
  a.length > 1 &&
  a.length === b.length &&
  CREATE_WORDS.has(a[0]!) &&
  CREATE_WORDS.has(b[0]!) &&
  a[0] !== b[0] &&
  sameWords(a.slice(1), b.slice(1));

const stem = (word: string) =>
  word.length > 3 && word.endsWith("s") && !word.endsWith("ss") ? word.slice(0, -1) : word;

/** Shared words over all distinct words (plural-insensitive), 0..1. */
function overlap(a: string[], b: string[]): number {
  const left = new Set(a.map(stem));
  const right = new Set(b.map(stem));
  let shared = 0;
  for (const word of left) if (right.has(word)) shared += 1;
  return shared / (left.size + right.size - shared);
}

/**
 * 10 exact name; 9 exact name before its ", value" tail; 8 exact placeholder/title/text; 7 the
 * name starts with the wanted label; 6 the
 * name contains it as whole words; 5 add/new/create variants; 4 the name begins the wanted label
 * and covers at least half of it, or most words are shared; 1-3 weak overlap (never enough to point
 * at); 0 unrelated.
 */
export function labelMatch(name: string, others: readonly string[], want: string): number {
  const wanted = labelWords(want);
  if (!wanted.length) return 0;
  const named = labelWords(name);
  if (sameWords(named, wanted)) return EXACT_LABEL_SCORE;
  // "pause (ms) block, 500" is "pause (ms) block" showing its value. Just below exact, so a full
  // match still wins ("Smith, John" over "Smith, Jane").
  if (sameLabel(name, want)) return EXACT_LABEL_SCORE - 1;
  if (others.some((other) => other.length <= 1000 && sameWords(labelWords(other), wanted))) return 8;
  if (!named.length) return 0;
  if (startsWith(named, wanted)) return 7;
  if (containsRun(named, wanted)) return 6;
  if (sameAfterCreateWord(named, wanted)) return 5;
  if (startsWith(wanted, named) && named.length * 2 >= wanted.length) return MIN_LABEL_SCORE;
  const shared = overlap(named, wanted);
  return shared >= 0.6 ? MIN_LABEL_SCORE : Math.floor(shared * 6);
}
