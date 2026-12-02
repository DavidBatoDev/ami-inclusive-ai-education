/** `game` namespace: LED sprites drawn over the display, score, lives, countdown and game over. */
import type { BoardRuntime, LedOverlay } from "../board";
import { LedImage } from "../display";
import { BUTTON_EVT, GLOBAL_ENUMS, ID } from "../enums";
import { scrollText, showAnimation } from "./screen";

const SCORE_ANIMATION = LedImage.parse(`
  . . . . . . . . . . . . . . . . . . . .
  . . . . . . . # . . . # # # . . . . . .
  . . # . . . # # # . # # # # # . . . . .
  . . . . . . . # . . . # # # . . . . . .
  . . . . . . . . . . . . . . . . . . . .`);

const LIFE_ANIMATION = LedImage.parse(`
  # . . . # . . . . . # . . . # . . . . .
  . # . # . . . . . . . # . # . . . . . .
  . . # . . . . . . . . . # . . . . . . .
  . # . # . . . . . . . # . # . . . . . .
  # . . . # . . . . . # . . . # . . . . .`);

const COUNTDOWN_ANIMATION = LedImage.parse(`
  # # # # # . . . . . . . . . .
  . . . . . # # # # # . . . . .
  . . . . . . . . . . # # # # #
  . . . . . . . . . . . . . . .
  . . . . . . . . . . . . . . .`);

const FULL = LedImage.parse(`
  # # # # #
  # # # # #
  # # # # #
  # # # # #
  # # # # #`);

/** Collapsing-box animation played between the flashes and the "GAME OVER" text. */
const WIPE = (() => {
  const frames = 4;
  const img = new LedImage(frames * 5);
  for (let f = 0; f < frames; f++) {
    for (let y = 0; y < 5; y++) {
      for (let x = 0; x < 5; x++) {
        const ring = Math.max(Math.abs(x - 2), Math.abs(y - 2));
        if (ring <= 2 - f) img.set(f * 5 + x, y, 255);
      }
    }
  }
  return img;
})();

const DIRS: Record<number, [number, number]> = {
  0: [0, -1],
  45: [1, -1],
  90: [1, 0],
  135: [1, 1],
  180: [0, 1],
  [-135]: [-1, 1],
  [-90]: [-1, 0],
  [-45]: [-1, -1],
};

function clampCell(v: number): number {
  const n = Math.round(Number(v) || 0);
  return n < 0 ? 0 : n > 4 ? 4 : n;
}

function normalizeDirection(deg: number): number {
  let d = Math.round((Number(deg) || 0) / 45) * 45;
  d = ((d % 360) + 360) % 360;
  return d > 180 ? d - 360 : d;
}

const Prop = GLOBAL_ENUMS.LedSpriteProperty;

interface GameState {
  sprites: LedSprite[];
  score: number;
  life: number;
  started: boolean;
  over: boolean;
  paused: boolean;
  feedback: boolean;
}

/** A sprite on the 5x5 grid. */
export class LedSprite {
  private _x: number;
  private _y: number;
  private _dir = 90;
  private _brightness = 255;
  private _blink = 0;
  private _deleted = false;

  constructor(
    private readonly game: GameApi,
    x: number,
    y: number,
  ) {
    this._x = clampCell(x);
    this._y = clampCell(y);
  }

  /** Drawing state for the overlay. */
  cell(): { x: number; y: number; brightness: number; blink: number; deleted: boolean } {
    return { x: this._x, y: this._y, brightness: this._brightness, blink: this._blink, deleted: this._deleted };
  }

  private changed(): void {
    this.game.redraw();
  }

  move(leds: number): void {
    const step = Math.trunc(Number(leds) || 0);
    const [dx, dy] = DIRS[this._dir] ?? [0, 0];
    this._x = clampCell(this._x + dx * step);
    this._y = clampCell(this._y + dy * step);
    this.changed();
  }

  goTo(x: number, y: number): void {
    this._x = clampCell(x);
    this._y = clampCell(y);
    this.changed();
  }

  turn(direction: number, degrees: number): void {
    const d = Number(degrees) || 0;
    this.setDirection(this._dir + (Math.trunc(Number(direction)) === 1 ? -d : d));
  }

  turnRight(degrees: number): void {
    this.setDirection(this._dir + (Number(degrees) || 0));
  }

  turnLeft(degrees: number): void {
    this.setDirection(this._dir - (Number(degrees) || 0));
  }

  setDirection(degrees: number): void {
    this._dir = normalizeDirection(degrees);
    this.changed();
  }

  change(property: number, value: number): void {
    const v = Number(value) || 0;
    switch (Math.trunc(Number(property))) {
      case Prop.X:
        this.changeXBy(v);
        break;
      case Prop.Y:
        this.changeYBy(v);
        break;
      case Prop.Direction:
        this.setDirection(this._dir + v);
        break;
      case Prop.Brightness:
        this.setBrightness(this._brightness + v);
        break;
      case Prop.Blink:
        this.setBlink(this._blink + v);
        break;
    }
  }

  set(property: number, value: number): void {
    const v = Number(value) || 0;
    switch (Math.trunc(Number(property))) {
      case Prop.X:
        this.setX(v);
        break;
      case Prop.Y:
        this.setY(v);
        break;
      case Prop.Direction:
        this.setDirection(v);
        break;
      case Prop.Brightness:
        this.setBrightness(v);
        break;
      case Prop.Blink:
        this.setBlink(v);
        break;
    }
  }

  get(property: number): number {
    switch (Math.trunc(Number(property))) {
      case Prop.X:
        return this._x;
      case Prop.Y:
        return this._y;
      case Prop.Direction:
        return this._dir;
      case Prop.Brightness:
        return this._brightness;
      case Prop.Blink:
        return this._blink;
      default:
        return 0;
    }
  }

  changeXBy(v: number): void {
    this.setX(this._x + (Number(v) || 0));
  }

  changeYBy(v: number): void {
    this.setY(this._y + (Number(v) || 0));
  }

  setX(x: number): void {
    this._x = clampCell(x);
    this.changed();
  }

  setY(y: number): void {
    this._y = clampCell(y);
    this.changed();
  }

  x(): number {
    return this._x;
  }

  y(): number {
    return this._y;
  }

  direction(): number {
    return this._dir;
  }

  brightness(): number {
    return this._brightness;
  }

  setBrightness(v: number): void {
    this._brightness = Math.max(0, Math.min(255, Math.round(Number(v) || 0)));
    this.changed();
  }

  changeBrightnessBy(v: number): void {
    this.setBrightness(this._brightness + (Number(v) || 0));
  }

  blink(): number {
    return this._blink;
  }

  setBlink(ms: number): void {
    this._blink = Math.max(0, Math.round(Number(ms) || 0));
    this.changed();
  }

  /** Bounces off the edge it is on, turning away from it. */
  ifOnEdgeBounce(): void {
    let [dx, dy] = DIRS[this._dir] ?? [0, 0];
    if ((this._x === 4 && dx > 0) || (this._x === 0 && dx < 0)) dx = -dx;
    if ((this._y === 4 && dy > 0) || (this._y === 0 && dy < 0)) dy = -dy;
    for (const key of Object.keys(DIRS)) {
      const [ex, ey] = DIRS[Number(key)];
      if (ex === dx && ey === dy) {
        this._dir = Number(key);
        break;
      }
    }
    this.changed();
  }

  isTouching(other: unknown): boolean {
    if (!(other instanceof LedSprite) || other === this) return false;
    const a = this.cell();
    const b = other.cell();
    return !a.deleted && !b.deleted && a.x === b.x && a.y === b.y && a.brightness > 0 && b.brightness > 0;
  }

  isTouchingEdge(): boolean {
    return !this._deleted && (this._x === 0 || this._x === 4 || this._y === 0 || this._y === 4);
  }

  delete(): void {
    if (this._deleted) return;
    this._deleted = true;
    this.game.remove(this);
  }

  isDeleted(): boolean {
    return this._deleted;
  }
}

export interface GameApi {
  redraw(): void;
  remove(sprite: LedSprite): void;
}

export function createGame(board: BoardRuntime) {
  const sched = board.sched;
  const state: GameState = { sprites: [], score: 0, life: 3, started: false, over: false, paused: false, feedback: false };

  const overlay: LedOverlay = {
    render(t: number): number[] | null {
      if (state.over || state.sprites.length === 0) return null;
      const out = new Array<number>(25).fill(0);
      for (const s of state.sprites) {
        const c = s.cell();
        if (c.deleted || c.brightness <= 0) continue;
        if (c.blink > 0 && Math.floor(t / c.blink) % 2 === 1) continue;
        const i = c.y * 5 + c.x;
        if (c.brightness > out[i]) out[i] = c.brightness;
      }
      return out;
    },
    animated(): boolean {
      return !state.over && state.sprites.some((s) => {
        const c = s.cell();
        return !c.deleted && c.blink > 0;
      });
    },
  };

  const host: GameApi = {
    redraw: () => board.markDirty(),
    remove: (sprite) => {
      state.sprites = state.sprites.filter((s) => s !== sprite);
      board.markDirty();
    },
  };

  function start(): void {
    if (state.started) return;
    state.started = true;
    board.overlay = overlay;
  }

  function feedback(img: LedImage, interval: number): void {
    if (state.paused || state.over || state.feedback) return;
    state.feedback = true;
    void sched.spawn(async () => {
      try {
        await showAnimation(board, img, interval);
      } finally {
        state.feedback = false;
      }
    });
  }

  async function blockForever(): Promise<never> {
    for (;;) await sched.sleep(10000);
  }

  async function gameOver(): Promise<void> {
    if (state.over) {
      await blockForever();
      return;
    }
    state.over = true;
    // Unplug the button and shake handlers like the device's game over.
    for (const id of [ID.BUTTON_A, ID.BUTTON_B, ID.BUTTON_AB]) board.bus.unlisten(`${id}:${BUTTON_EVT.CLICK}`);
    board.bus.unlisten(`${ID.GESTURE}:${GLOBAL_ENUMS.Gesture.Shake}`);
    board.display.stopAnimation();
    board.display.brightness = 255;
    board.markDirty();
    for (;;) {
      for (let i = 0; i < 4; i++) {
        board.display.clear();
        await sched.sleep(100);
        board.display.showImageAt(FULL, 0);
        await sched.sleep(300);
      }
      await showAnimation(board, WIPE, 100);
      await scrollText(board, "GAME OVER", 150);
      await scrollText(board, `SCORE ${state.score}`, 150);
      await sched.sleep(1000);
    }
  }

  function setLifeValue(v: number): Promise<void> | void {
    start();
    state.life = Math.max(0, Math.round(Number(v) || 0));
    if (state.life <= 0) return gameOver();
  }

  const game = {
    createSprite(x: number, y: number): LedSprite {
      start();
      const s = new LedSprite(host, x, y);
      state.sprites.push(s);
      board.markDirty();
      return s;
    },
    score(): number {
      return state.score;
    },
    setScore(value: number): void {
      start();
      state.score = Math.max(0, Math.round(Number(value) || 0));
    },
    addScore(points: number): void {
      game.setScore(state.score + (Number(points) || 0));
      feedback(SCORE_ANIMATION, 20);
    },
    life(): number {
      return state.life;
    },
    async setLife(value: number): Promise<void> {
      await setLifeValue(value);
    },
    async addLife(lives: number): Promise<void> {
      await setLifeValue(state.life + (Number(lives) || 0));
    },
    async removeLife(life: number): Promise<void> {
      const next = state.life - (Number(life) || 0);
      if (next > 0) feedback(LIFE_ANIMATION, 40);
      await setLifeValue(next);
    },
    async startCountdown(ms: number): Promise<void> {
      start();
      state.paused = false;
      await showAnimation(board, COUNTDOWN_ANIMATION, 400);
      const wait = Math.max(500, Number(ms) || 0);
      void sched.spawn(async () => {
        await sched.sleep(wait);
        await gameOver();
      });
    },
    async gameOver(): Promise<void> {
      await gameOver();
    },
    isGameOver(): boolean {
      return state.over;
    },
    isPaused(): boolean {
      return state.paused;
    },
    isRunning(): boolean {
      return state.started && !state.over && !state.paused;
    },
    pause(): void {
      state.paused = true;
    },
    resume(): void {
      state.paused = false;
      board.markDirty();
    },
    async showScore(): Promise<void> {
      await scrollText(board, String(state.score), 150);
    },
  };
  return game;
}
