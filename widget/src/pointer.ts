import { PALETTE, POINTING, SPRITE_H, SPRITE_W, type CellKey } from "./vendor/mascot";
import type { PointerView } from "./page-surface";

const SCALE = 3;
const RING_PADDING = 6;
const FLIGHT_MS = 480;

export function drawAmi(canvas: HTMLCanvasElement, scale: number): void {
  canvas.width = SPRITE_W * scale;
  canvas.height = SPRITE_H * scale;
  const context = canvas.getContext("2d");
  if (!context) return;
  POINTING.forEach((row, y) => {
    [...row].forEach((cell, x) => {
      const color = PALETTE[cell as CellKey];
      if (!color) return;
      context.fillStyle = color;
      context.fillRect(x * scale, y * scale, scale, scale);
    });
  });
}

/** Ami and the one sun ring. Follows its target while the page scrolls underneath. */
export class Pointer implements PointerView {
  private readonly ami: HTMLCanvasElement;
  private readonly ring: HTMLDivElement;
  private target: Element | null = null;
  private frame = 0;

  constructor(root: ShadowRoot) {
    this.ami = document.createElement("canvas");
    this.ami.className = "pointer-ami";
    this.ami.setAttribute("aria-hidden", "true");
    drawAmi(this.ami, SCALE);
    this.ring = document.createElement("div");
    this.ring.className = "pointer-ring";
    this.ring.setAttribute("aria-hidden", "true");
    root.append(this.ring, this.ami);
    this.clear();
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.ami.style.transition = `transform ${reduced ? 80 : FLIGHT_MS}ms cubic-bezier(.34,1.32,.64,1)`;
  }

  show(element: Element, _label: string): void {
    this.target = element;
    element.scrollIntoView({ block: "center", behavior: "instant" });
    this.ami.hidden = false;
    this.ring.hidden = false;
    cancelAnimationFrame(this.frame);
    this.track();
  }

  clear(): void {
    this.target = null;
    cancelAnimationFrame(this.frame);
    this.ami.hidden = true;
    this.ring.hidden = true;
  }

  private track = (): void => {
    if (!this.target?.isConnected) {
      this.clear();
      return;
    }
    const box = this.target.getBoundingClientRect();
    Object.assign(this.ring.style, {
      left: `${box.left - RING_PADDING}px`,
      top: `${box.top - RING_PADDING}px`,
      width: `${box.width + RING_PADDING * 2}px`,
      height: `${box.height + RING_PADDING * 2}px`,
    });
    // Beside the target and never on it, flipped when there is no room on that side.
    const width = SPRITE_W * SCALE;
    const left = box.left - width - RING_PADDING * 2;
    const x = left >= 0 ? left : box.right + RING_PADDING * 2;
    this.ami.style.transform = `translate(${Math.round(x)}px, ${Math.round(box.top)}px)`;
    this.frame = requestAnimationFrame(this.track);
  };
}
