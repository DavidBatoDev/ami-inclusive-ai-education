/** Math extensions and global helpers used by generated code (randint, convertToText). */

function randomInt(min: number, max: number): number {
  let lo = Number(min) || 0;
  let hi = Number(max) || 0;
  if (lo === hi) return lo;
  if (lo > hi) [lo, hi] = [hi, lo];
  if (Number.isInteger(lo) && Number.isInteger(hi)) return lo + Math.floor(Math.random() * (hi - lo + 1));
  return lo + Math.random() * (hi - lo);
}

/** Pick a random number between min and max, inclusive (integers when both bounds are integers). */
export function randint(min: number, max: number): number {
  return randomInt(min, max);
}

/** Converts any value to text the way the editor's "convert to text" block does. */
export function convertToText(value: unknown): string {
  return `${value}`;
}

const extensions = {
  randomRange(min: number, max: number): number {
    return randomInt(min, max);
  },
  randomBoolean(): boolean {
    return Math.random() < 0.5;
  },
  constrain(value: number, low: number, high: number): number {
    return value < low ? low : value > high ? high : value;
  },
  map(value: number, fromLow: number, fromHigh: number, toLow: number, toHigh: number): number {
    return ((value - fromLow) * (toHigh - toLow)) / (fromHigh - fromLow) + toLow;
  },
  idiv(x: number, y: number): number {
    return Math.trunc(x / y) | 0;
  },
  roundWithPrecision(x: number, digits: number): number {
    const d = Math.max(0, Math.trunc(Number(digits) || 0));
    const f = Math.pow(10, d);
    return Math.round(x * f) / f;
  },
};

/** `Math` for user programs: every standard member plus the editor's extensions. */
export const MathEx: Math & typeof extensions = Object.assign(Object.create(Math) as Math, extensions);
