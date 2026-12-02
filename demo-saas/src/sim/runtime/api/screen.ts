/**
 * Display operations shared by basic, images and game: show (with a hold time), scroll text,
 * scroll images and frame animations. All of them run through the display's animation queue.
 */
import type { BoardRuntime } from "../board";
import { LedImage } from "../display";
import { glyph, textColumns } from "../font";

const BLANK = new Uint8Array(5);

function positiveInterval(v: unknown, fallback: number): number {
  const n = Number(v);
  if (v === undefined || v === null || Number.isNaN(n)) return fallback;
  return n <= 0 ? 1 : n;
}

export function intervalOr(v: unknown, fallback: number): number {
  return positiveInterval(v, fallback);
}

/** Shows 5 columns of `img` from `offset`, then holds for `interval` ms. */
export function showImage(board: BoardRuntime, img: LedImage, offset: number, interval: number): Promise<void> {
  return board.display.animate(board.sched, async (hold) => {
    board.display.showImageAt(img, offset);
    if (interval > 0) await hold(interval);
  });
}

/** Image of one character. */
export function charImage(ch: string): LedImage {
  return new LedImage(5, new Uint8Array(glyph(ch)));
}

/** Scrolls text from right to left until it has left the display. */
export function scrollText(board: BoardRuntime, text: string, interval: number): Promise<void> {
  const cols = textColumns(text);
  return board.display.animate(board.sched, async (hold) => {
    const d = board.display;
    for (let k = 0; k < cols.length + 4; k++) {
      d.shiftLeft(1);
      d.setColumn(4, k < cols.length ? cols[k] : BLANK);
      d.commit();
      if (!(await hold(interval))) return;
    }
  });
}

/** Shows a text: static for one character, scrolling otherwise (like basic.showString). */
export async function showText(board: BoardRuntime, text: string, interval: number): Promise<void> {
  const chars = [...text];
  if (chars.length === 0) {
    board.display.clear();
    await board.sched.sleep(interval * 5);
  } else if (chars.length === 1) {
    await showImage(board, charImage(chars[0]), 0, interval * 5);
  } else {
    await scrollText(board, text, interval);
  }
}

/** Scrolls an image in from the right, `stride` columns per frame (images.scrollImage). */
export function scrollImage(board: BoardRuntime, img: LedImage, stride: number, interval: number): Promise<void> {
  let step = Math.trunc(Number(stride)) || 1;
  if (step > 5) step = 5;
  if (step < -5) step = -5;
  return board.display.animate(board.sched, async (hold) => {
    const d = board.display;
    if (step > 0) {
      for (let off = 0; off < img.width; off += step) {
        d.shiftLeft(step);
        const c = Math.min(step, img.width - off);
        for (let i = 0; i < c; i++) d.setColumn(5 - step + i, img.column(off + i));
        d.commit();
        if (!(await hold(interval))) return;
      }
    } else {
      const s = -step;
      for (let off = img.width - 1; off >= 0; off -= s) {
        d.shiftRight(s);
        const c = Math.min(s, off + 1);
        for (let i = 0; i < c; i++) d.setColumn(s - 1 - i, img.column(off - i));
        d.commit();
        if (!(await hold(interval))) return;
      }
    }
  });
}

/** Shows the image frame by frame (5 columns each), holding each frame `interval` ms. */
export function showAnimation(board: BoardRuntime, img: LedImage, interval: number): Promise<void> {
  const frames = Math.max(1, Math.ceil(img.width / 5));
  return board.display.animate(board.sched, async (hold) => {
    for (let f = 0; f < frames; f++) {
      board.display.showImageAt(img, f * 5);
      if (!(await hold(interval))) return;
    }
  });
}

/** Formats a number like the device does for show number / serial. */
export function numberText(v: unknown): string {
  const n = Number(v);
  if (typeof v !== "number" && Number.isNaN(n)) return String(v);
  return String(n);
}
