/**
 * The 5x5 LED display of one board: pixel buffer, brightness, display mode and the animation queue
 * (show/scroll calls run one after another; led.stopAnimation cancels the current and queued ones).
 */
import { Pacer, Scheduler, WakeGroup } from "./scheduler";

export const DISPLAY_BW = 0;
export const DISPLAY_GREYSCALE = 1;

function clampByte(v: number): number {
  const n = Math.round(Number(v));
  if (!Number.isFinite(n)) return 0;
  return n < 0 ? 0 : n > 255 ? 255 : n;
}

/** A 5-row LED image of any width; data is row-major (index = y * width + x), values 0..255. */
export class LedImage {
  readonly height = 5;

  constructor(
    public width: number,
    public data: Uint8Array = new Uint8Array(width * 5),
  ) {}

  static fromPattern25(pattern: string): LedImage {
    const img = new LedImage(5);
    for (let i = 0; i < 25; i++) img.data[i] = pattern[i] === "#" ? 255 : 0;
    return img;
  }

  /** Parses an image literal: rows on separate lines, '#' / '*' / '1' lit, '.' / '0' / '_' off. */
  static parse(text: unknown): LedImage {
    const rows: number[][] = [];
    for (const line of String(text ?? "").split(/\r?\n/)) {
      const row: number[] = [];
      for (const ch of line) {
        if (ch === " " || ch === "\t" || ch === "\r") continue;
        row.push(ch === "." || ch === "0" || ch === "_" ? 0 : 255);
      }
      if (row.length) rows.push(row);
    }
    const width = Math.max(1, ...rows.slice(0, 5).map((r) => r.length));
    const img = new LedImage(width);
    for (let y = 0; y < 5 && y < rows.length; y++) {
      const r = rows[y];
      for (let x = 0; x < width && x < r.length; x++) img.data[y * width + x] = r[x];
    }
    return img;
  }

  inRange(x: number, y: number): boolean {
    return x >= 0 && x < this.width && y >= 0 && y < 5;
  }

  get(x: number, y: number): number {
    x = Math.trunc(x);
    y = Math.trunc(y);
    return this.inRange(x, y) ? this.data[y * this.width + x] : 0;
  }

  set(x: number, y: number, v: number): void {
    x = Math.trunc(x);
    y = Math.trunc(y);
    if (this.inRange(x, y)) this.data[y * this.width + x] = clampByte(v);
  }

  /** Column x as 5 values (0 outside the image). */
  column(x: number): Uint8Array {
    const col = new Uint8Array(5);
    if (x >= 0 && x < this.width) for (let y = 0; y < 5; y++) col[y] = this.data[y * this.width + x];
    return col;
  }

  copy(): LedImage {
    return new LedImage(this.width, new Uint8Array(this.data));
  }
}

export class Display {
  readonly pixels = new Uint8Array(25);
  /** Global brightness 0..255. */
  brightness = 255;
  mode = DISPLAY_BW;
  enabled = true;
  private generation = 0;
  private chain: Promise<void> = Promise.resolve();
  private readonly wake = new WakeGroup();

  constructor(private readonly changed: () => void) {}

  reset(): void {
    this.pixels.fill(0);
    this.brightness = 255;
    this.mode = DISPLAY_BW;
    this.enabled = true;
    this.generation++;
    this.chain = Promise.resolve();
    this.wake.wakeAll();
    this.changed();
  }

  get(x: number, y: number): number {
    x = Math.trunc(x);
    y = Math.trunc(y);
    if (x < 0 || x > 4 || y < 0 || y > 4) return 0;
    return this.pixels[y * 5 + x];
  }

  set(x: number, y: number, v: number): void {
    x = Math.trunc(x);
    y = Math.trunc(y);
    if (x < 0 || x > 4 || y < 0 || y > 4) return;
    const b = clampByte(v);
    if (this.pixels[y * 5 + x] === b) return;
    this.pixels[y * 5 + x] = b;
    this.changed();
  }

  clear(): void {
    this.pixels.fill(0);
    this.changed();
  }

  /** Publishes direct pixel edits (shiftLeft / setColumn) to the view. */
  commit(): void {
    this.changed();
  }

  /** Copies 5 columns of `img` starting at column `offset` onto the display. */
  showImageAt(img: LedImage, offset: number): void {
    const off = Math.trunc(offset);
    for (let x = 0; x < 5; x++) {
      const col = img.column(off + x);
      for (let y = 0; y < 5; y++) this.pixels[y * 5 + x] = col[y];
    }
    this.changed();
  }

  /** Shifts the display left by n columns, filling with blanks. */
  shiftLeft(n: number): void {
    for (let y = 0; y < 5; y++) {
      for (let x = 0; x < 5; x++) this.pixels[y * 5 + x] = x + n < 5 ? this.pixels[y * 5 + x + n] : 0;
    }
  }

  shiftRight(n: number): void {
    for (let y = 0; y < 5; y++) {
      for (let x = 4; x >= 0; x--) this.pixels[y * 5 + x] = x - n >= 0 ? this.pixels[y * 5 + x - n] : 0;
    }
  }

  setColumn(x: number, col: ArrayLike<number>): void {
    if (x < 0 || x > 4) return;
    for (let y = 0; y < 5; y++) this.pixels[y * 5 + x] = col[y] ?? 0;
  }

  /**
   * Queues an animation. `body` draws frames and calls `hold(ms)` between them; hold resolves to false once
   * the animation was cancelled by stopAnimation (the body should then return). Resolves when the animation
   * finished or was cancelled; rejects with CANCEL if the board stops.
   */
  async animate(sched: Scheduler, body: (hold: (ms: number) => Promise<boolean>) => Promise<void> | void): Promise<void> {
    sched.check();
    const gen = this.generation;
    const previous = this.chain;
    let release: () => void = () => undefined;
    this.chain = new Promise<void>((r) => {
      release = r;
    });
    try {
      await previous;
      if (gen !== this.generation) return;
      const pacer = new Pacer(sched);
      const hold = async (ms: number): Promise<boolean> => {
        if (gen !== this.generation) return false;
        await pacer.wait(ms, this.wake);
        return gen === this.generation;
      };
      await body(hold);
    } finally {
      release();
    }
  }

  /** Cancels the running animation and every queued one. */
  stopAnimation(): void {
    this.generation++;
    this.wake.wakeAll();
  }

  /** Display values as shown: mode, global brightness and enable applied. */
  rendered(): number[] {
    const out = new Array<number>(25);
    for (let i = 0; i < 25; i++) {
      if (!this.enabled) {
        out[i] = 0;
        continue;
      }
      const p = this.pixels[i];
      const v = this.mode === DISPLAY_BW ? (p > 0 ? 255 : 0) : p;
      out[i] = Math.round((v * this.brightness) / 255);
    }
    return out;
  }
}
