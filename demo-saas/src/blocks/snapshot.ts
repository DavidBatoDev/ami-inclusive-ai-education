/**
 * "Snapshot": renders the workspace's blocks to a PNG and downloads it.
 */
import type * as Blockly from "blockly/core";

const PADDING = 16;
const PIXEL_RATIO = 2;

/** Every CSS rule that styles Blockly or our block fields, so the detached SVG looks the same. */
function collectCss(): string {
  const parts: string[] = [];
  for (const sheet of Array.from(document.styleSheets)) {
    let rules: CSSRuleList;
    try {
      rules = sheet.cssRules;
    } catch {
      continue; // Cross-origin stylesheet (web fonts): not needed for blocks.
    }
    for (const rule of Array.from(rules)) {
      const text = rule.cssText;
      if (/blockly|\.cb[A-Z]|codebit/.test(text)) parts.push(text);
    }
  }
  return parts.join("\n");
}

function escapeXml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** Serializes the blocks as a standalone SVG string, or null when the workspace is empty. */
export function blocksSvg(workspace: Blockly.WorkspaceSvg): { svg: string; width: number; height: number } | null {
  if (workspace.getTopBlocks(false).length === 0) return null;
  const canvas = workspace.getCanvas();
  const box = canvas.getBBox();
  if (box.width <= 0 || box.height <= 0) return null;
  const clone = canvas.cloneNode(true) as SVGGElement;
  clone.removeAttribute("transform");
  const defs = workspace.getParentSvg().querySelector("defs");
  const width = Math.ceil(box.width + PADDING * 2);
  const height = Math.ceil(box.height + PADDING * 2);
  const injectionClasses = workspace.getInjectionDiv().className;
  const serializer = new XMLSerializer();
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" ` +
    `class="${escapeXml(injectionClasses)} blocklySvg" ` +
    `width="${width}" height="${height}" viewBox="${box.x - PADDING} ${box.y - PADDING} ${width} ${height}">` +
    `<style>${escapeXml(collectCss())}</style>` +
    (defs ? serializer.serializeToString(defs) : "") +
    serializer.serializeToString(clone) +
    `</svg>`;
  return { svg, width, height };
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not render the blocks image."));
    img.src = src;
  });
}

/** Renders the blocks to a PNG blob. */
export async function blocksPng(workspace: Blockly.WorkspaceSvg): Promise<Blob | null> {
  const result = blocksSvg(workspace);
  if (!result) return null;
  const img = await loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(result.svg)}`);
  const canvas = document.createElement("canvas");
  canvas.width = result.width * PIXEL_RATIO;
  canvas.height = result.height * PIXEL_RATIO;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.scale(PIXEL_RATIO, PIXEL_RATIO);
  ctx.drawImage(img, 0, 0, result.width, result.height);
  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), "image/png"));
}

/** Downloads the blocks as a PNG. Resolves false when there is nothing to capture. */
export async function downloadBlocksSnapshot(workspace: Blockly.WorkspaceSvg, fileName = "microbit-blocks.png"): Promise<boolean> {
  const blob = await blocksPng(workspace);
  if (!blob) return false;
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}
