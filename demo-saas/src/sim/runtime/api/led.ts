/** `led` namespace: plot / unplot / toggle / point, brightness, bar graph, display mode. */
import type { BoardRuntime } from "../board";
import { DISPLAY_GREYSCALE, LedImage } from "../display";
import { ImageObject } from "./images";

export function createLed(board: BoardRuntime) {
  const d = board.display;
  let lastBarSerial = -Infinity;
  let barHigh = 0;

  const api = {
    plot(x: number, y: number): void {
      d.set(x, y, 255);
    },
    unplot(x: number, y: number): void {
      d.set(x, y, 0);
    },
    toggle(x: number, y: number): void {
      d.set(x, y, d.get(x, y) > 0 ? 0 : 255);
    },
    point(x: number, y: number): boolean {
      return d.get(x, y) > 0;
    },
    plotBrightness(x: number, y: number, brightness: number): void {
      const b = Math.max(0, Math.min(255, Math.round(Number(brightness) || 0)));
      if (b !== 0 && b !== 255 && d.mode !== DISPLAY_GREYSCALE) d.mode = DISPLAY_GREYSCALE;
      d.set(x, y, b);
    },
    pointBrightness(x: number, y: number): number {
      return d.get(x, y);
    },
    brightness(): number {
      return d.brightness;
    },
    setBrightness(value: number): void {
      d.brightness = Math.max(0, Math.min(255, Math.round(Number(value) || 0)));
      d.commit();
    },
    plotBarGraph(value: number, high: number, valueToConsole?: boolean): void {
      const v = Number(value) || 0;
      const t = board.runningTimeMs();
      if (valueToConsole !== false && t - lastBarSerial >= 100) {
        lastBarSerial = t;
        board.serialWrite(`${v}\r\n`);
      }
      let h = Number(high) || 0;
      if (h <= 0) {
        barHigh = Math.max(barHigh, Math.abs(v));
        h = barHigh;
      }
      const level = h > 0 ? (Math.abs(v) * 15) / h : 0;
      let k = 0;
      for (let y = 4; y >= 0; y--) {
        for (let x = 0; x < 3; x++) {
          const on = k > level ? 0 : 255;
          d.set(2 - x, y, on);
          d.set(2 + x, y, on);
          k++;
        }
      }
    },
    enable(on: boolean): void {
      d.enabled = !!on;
      d.commit();
    },
    stopAnimation(): void {
      d.stopAnimation();
    },
    setDisplayMode(mode: number): void {
      d.mode = Number(mode) === DISPLAY_GREYSCALE ? DISPLAY_GREYSCALE : 0;
      d.commit();
    },
    displayMode(): number {
      return d.mode;
    },
    screenshot(): ImageObject {
      const img = new LedImage(5, new Uint8Array(d.pixels));
      return new ImageObject(board, img);
    },
  };
  return api;
}
