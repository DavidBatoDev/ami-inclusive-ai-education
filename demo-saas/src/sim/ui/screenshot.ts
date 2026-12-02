/** PNG screenshots of the simulator board. */

const BOARD_SELECTOR = "svg[data-sim-board]";
const SVG_NS = "http://www.w3.org/2000/svg";
/** Output pixels per board unit (the board is 500 x 408 units). */
const SCALE = 2;

function isVisible(el: Element): boolean {
  if (el.closest("[inert]")) return false;
  const rect = el.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return false;
  const style = window.getComputedStyle(el);
  return style.display !== "none" && style.visibility !== "hidden";
}

/** The first board on the page the user can currently see (the fullscreen one while fullscreen is open). */
export function findVisibleBoard(): SVGSVGElement | null {
  const boards = Array.from(document.querySelectorAll<SVGSVGElement>(BOARD_SELECTOR));
  return boards.find(isVisible) ?? null;
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("The board image could not be rendered."));
    img.src = url;
  });
}

/** Renders a board SVG (without its sensor controls and focus rings) to a PNG. */
export async function renderBoardPng(svg: SVGSVGElement, scale = SCALE): Promise<Blob> {
  const box = svg.viewBox.baseVal;
  const width = box && box.width > 0 ? box.width : 500;
  const height = box && box.height > 0 ? box.height : 408;

  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.querySelectorAll("[data-sim-overlay], [data-sim-focus]").forEach((n) => n.remove());
  clone.removeAttribute("class");
  clone.removeAttribute("style");
  clone.setAttribute("xmlns", SVG_NS);
  clone.setAttribute("width", String(width * scale));
  clone.setAttribute("height", String(height * scale));

  const markup = new XMLSerializer().serializeToString(clone);
  const url = URL.createObjectURL(new Blob([markup], { type: "image/svg+xml;charset=utf-8" }));
  try {
    const img = await loadImage(url);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Screenshots are not supported in this browser.");
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("The screenshot could not be encoded."))), "image/png");
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Screenshot of the first visible simulator board, as a PNG blob. */
export async function takeBoardScreenshot(): Promise<Blob> {
  const svg = findVisibleBoard();
  if (!svg) throw new Error("Open the simulator to take a screenshot.");
  return renderBoardPng(svg);
}

/** Saves a blob through the browser's download flow. */
export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.rel = "noopener";
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
