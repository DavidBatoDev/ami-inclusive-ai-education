import { AMI_RATIO, amiSvg } from "./vendor/mascot";
import type { PointerView } from "./page-surface";

const AMI_HEIGHT = 72;
const RING_PADDING = 6;
const FLIGHT_MS = 480;

/** Ami and the one sun ring. Follows its target while the page scrolls underneath. */
export class Pointer implements PointerView {
  private readonly ami: HTMLDivElement;
  private readonly ring: HTMLDivElement;
  private target: Element | null = null;
  private frame = 0;

  constructor(root: ShadowRoot) {
    this.ami = document.createElement("div");
    this.ami.className = "pointer-ami";
    this.ami.setAttribute("aria-hidden", "true");
    this.ami.append(amiSvg("point", AMI_HEIGHT));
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
    // Beside the target and never on it; on the right side Ami is mirrored so it still faces the target.
    const width = Math.round(AMI_HEIGHT * AMI_RATIO);
    const left = box.left - width - RING_PADDING * 2;
    const onLeft = left >= 0;
    const x = onLeft ? left : box.right + RING_PADDING * 2;
    const y = box.top + box.height / 2 - AMI_HEIGHT * 0.55;
    this.ami.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)${onLeft ? "" : " scaleX(-1)"}`;
    this.frame = requestAnimationFrame(this.track);
  };
}
