import { AMI_RATIO, amiSvg } from "./vendor/mascot";
import type { PointerView } from "./page-surface";

const AMI_HEIGHT = 72;
const RING_PADDING = 6;
/** Where Ami sits relative to the visitor's cursor while following (never on top of what they click). */
const CURSOR_OFFSET = { x: 18, y: 14 };
/** Follow easing per frame (0..1): higher = snappier. */
const FOLLOW_EASE = 0.22;
const TARGET_EASE = 0.18;

/**
 * Ami on the page. Two modes:
 * - companion (panel open, nothing to show): trails the visitor's cursor, eased, offset to the side;
 * - pointing (a step targets an element): flies beside the target with the sun ring, then returns to the cursor.
 */
export class Pointer implements PointerView {
  private readonly ami: HTMLDivElement;
  private readonly ring: HTMLDivElement;
  private target: Element | null = null;
  private companion = false;
  private frame = 0;
  private x = -200;
  private y = -200;
  private mouse: { x: number; y: number } | null = null;
  private flipped = false;
  private readonly reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  constructor(root: ShadowRoot) {
    this.ami = document.createElement("div");
    this.ami.className = "pointer-ami";
    this.ami.setAttribute("aria-hidden", "true");
    this.ami.append(amiSvg("point", AMI_HEIGHT));
    this.ring = document.createElement("div");
    this.ring.className = "pointer-ring";
    this.ring.setAttribute("aria-hidden", "true");
    root.append(this.ring, this.ami);
    window.addEventListener("pointermove", (e) => {
      this.mouse = { x: e.clientX, y: e.clientY };
      if (this.companion && !this.frame) this.loop();
    }, { passive: true });
    this.clear();
  }

  /** Panel open/closed: follow the cursor while open; hide everything when closed. */
  setCompanion(on: boolean): void {
    this.companion = on;
    if (!on && !this.target) {
      this.ami.hidden = true;
      this.stop();
      return;
    }
    if (on && this.mouse && !this.target) {
      this.x = this.mouse.x + CURSOR_OFFSET.x;
      this.y = this.mouse.y + CURSOR_OFFSET.y;
    }
    this.loop();
  }

  show(element: Element, _label: string): void {
    this.target = element;
    element.scrollIntoView({ block: "center", behavior: "instant" });
    this.ring.hidden = false;
    this.loop();
  }

  clear(): void {
    this.target = null;
    this.ring.hidden = true;
    if (!this.companion) {
      this.ami.hidden = true;
      this.stop();
    } else this.loop();
  }

  private stop() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  private loop = (): void => {
    this.stop();
    let goalX: number;
    let goalY: number;
    let ease = FOLLOW_EASE;
    if (this.target) {
      if (!this.target.isConnected) {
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
      // Beside the target and never on it; mirrored on the right side so Ami still faces it.
      const width = Math.round(AMI_HEIGHT * AMI_RATIO);
      const left = box.left - width - RING_PADDING * 2;
      this.flipped = left < 0;
      goalX = this.flipped ? box.right + RING_PADDING * 2 : left;
      goalY = box.top + box.height / 2 - AMI_HEIGHT * 0.55;
      ease = TARGET_EASE;
    } else if (this.companion && this.mouse) {
      this.flipped = false;
      goalX = this.mouse.x + CURSOR_OFFSET.x;
      goalY = this.mouse.y + CURSOR_OFFSET.y;
    } else {
      this.ami.hidden = true;
      return;
    }
    this.ami.hidden = false;
    if (this.reduced) {
      this.x = goalX;
      this.y = goalY;
    } else {
      this.x += (goalX - this.x) * ease;
      this.y += (goalY - this.y) * ease;
    }
    this.ami.style.transform = `translate(${Math.round(this.x)}px, ${Math.round(this.y)}px)${this.flipped ? " scaleX(-1)" : ""}`;
    const settled = Math.abs(goalX - this.x) < 0.5 && Math.abs(goalY - this.y) < 0.5;
    // Keep animating while moving or tracking a target (the page may scroll); idle otherwise.
    if (!settled || this.target) this.frame = requestAnimationFrame(this.loop);
  };
}
