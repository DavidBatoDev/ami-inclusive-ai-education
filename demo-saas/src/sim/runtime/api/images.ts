/** `images` namespace and the Image objects user programs hold. */
import type { BoardRuntime } from "../board";
import { LedImage } from "../display";
import { arrowImage, iconImage } from "./basic";
import { intervalOr, scrollImage, showImage } from "./screen";

/** An Image value in a user program. */
export class ImageObject {
  constructor(
    private readonly board: BoardRuntime,
    readonly image: LedImage,
  ) {}

  width(): number {
    return this.image.width;
  }

  height(): number {
    return 5;
  }

  plotImage(xOffset?: number): void {
    this.board.display.showImageAt(this.image, Number(xOffset) || 0);
  }

  async showImage(xOffset?: number, interval?: number): Promise<void> {
    await showImage(this.board, this.image, Number(xOffset) || 0, intervalOr(interval, 400));
  }

  async scrollImage(frameOffset?: number, interval?: number): Promise<void> {
    await scrollImage(this.board, this.image, frameOffset === undefined ? 1 : Number(frameOffset), intervalOr(interval, 200));
  }

  plotFrame(frame: number): void {
    this.plotImage((Math.trunc(Number(frame)) || 0) * 5);
  }

  async showFrame(frame: number, interval?: number): Promise<void> {
    await this.showImage((Math.trunc(Number(frame)) || 0) * 5, interval);
  }

  clear(): void {
    this.image.data.fill(0);
  }

  setPixel(x: number, y: number, value: boolean): void {
    this.image.set(x, y, value ? 255 : 0);
  }

  pixel(x: number, y: number): boolean {
    return this.image.get(x, y) > 0;
  }

  setPixelBrightness(x: number, y: number, value: number): void {
    this.image.set(x, y, value);
  }

  pixelBrightness(x: number, y: number): number {
    return this.image.get(x, y);
  }

  copy(): ImageObject {
    return new ImageObject(this.board, this.image.copy());
  }
}

export function createImages(board: BoardRuntime) {
  return {
    createImage(leds: string): ImageObject {
      return new ImageObject(board, LedImage.parse(leds));
    },
    createBigImage(leds: string): ImageObject {
      const img = LedImage.parse(leds);
      if (img.width >= 10) return new ImageObject(board, img);
      const wide = new LedImage(10);
      for (let y = 0; y < 5; y++) for (let x = 0; x < img.width; x++) wide.set(x, y, img.get(x, y));
      return new ImageObject(board, wide);
    },
    iconImage(icon: number): ImageObject {
      return new ImageObject(board, iconImage(icon));
    },
    arrowImage(direction: number): ImageObject {
      return new ImageObject(board, arrowImage(direction));
    },
    arrowNumber(direction: number): number {
      return Math.trunc(Number(direction)) || 0;
    },
    iconNumber(icon: number): number {
      return Math.trunc(Number(icon)) || 0;
    },
  };
}
