/** `basic` namespace: show number / string / leds / icon / arrow, clear screen, forever, pause. */
import type { BoardRuntime } from "../board";
import { LedImage } from "../display";
import { ARROWS, ARROW_NAMES, ICONS, ICON_NAMES } from "../../../shared/microbit";
import type { Handler } from "../scheduler";
import { intervalOr, numberText, showAnimation, showImage, showText } from "./screen";

/** LED image of an IconNames value (blank for unknown values). */
export function iconImage(icon: unknown): LedImage {
  const name = ICON_NAMES[Math.trunc(Number(icon))];
  return LedImage.fromPattern25(name ? ICONS[name] : ".".repeat(25));
}

/** LED image of an ArrowNames value (blank for unknown values). */
export function arrowImage(direction: unknown): LedImage {
  const name = ARROW_NAMES[Math.trunc(Number(direction))];
  return LedImage.fromPattern25(name ? ARROWS[name] : ".".repeat(25));
}

export function createBasic(board: BoardRuntime) {
  const sched = board.sched;
  return {
    async showNumber(value: number, interval?: number): Promise<void> {
      await showText(board, numberText(value), intervalOr(interval, 150));
    },
    async showString(text: string, interval?: number): Promise<void> {
      await showText(board, text === undefined || text === null ? "" : String(text), intervalOr(interval, 150));
    },
    async showLeds(leds: string, interval?: number): Promise<void> {
      await showImage(board, LedImage.parse(leds), 0, intervalOr(interval, 400));
    },
    async showIcon(icon: number, interval?: number): Promise<void> {
      await showImage(board, iconImage(icon), 0, intervalOr(interval, 600));
    },
    async showArrow(direction: number, interval?: number): Promise<void> {
      await showImage(board, arrowImage(direction), 0, intervalOr(interval, 600));
    },
    async showAnimation(leds: string, interval?: number): Promise<void> {
      await showAnimation(board, LedImage.parse(leds), intervalOr(interval, 400));
    },
    plotLeds(leds: string): void {
      board.display.showImageAt(LedImage.parse(leds), 0);
    },
    clearScreen(): void {
      board.display.clear();
    },
    async pause(ms: number): Promise<void> {
      await sched.sleep(Number(ms) || 0);
    },
    forever(body: Handler): void {
      if (typeof body !== "function") return;
      board.afterStart(() => {
        void sched.spawn(async () => {
          for (;;) {
            await body();
            await sched.sleep(20);
          }
        });
      });
    },
    setLedColor(_color: number): void {
      /* The simulated board has no RGB LED. */
    },
    turnRgbLedOff(): void {
      /* The simulated board has no RGB LED. */
    },
  };
}
