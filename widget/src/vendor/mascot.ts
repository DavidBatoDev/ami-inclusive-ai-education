// Ami mascot for the widget: the same flat vector drawing as the dashboard (src/brand/mascot/AmiMascot.tsx),
// as plain SVG so the widget stays framework-free. Fixed colors: it looks the same on every site.

const BODY =
  "M38 240 C14 240 8 204 12 162 C16 122 32 92 46 62 C54 40 64 14 80 12 C92 11 97 38 100 52 C103 38 108 11 120 12 C136 14 146 40 154 62 C168 92 184 122 188 162 C192 204 186 240 162 240 Z";
const C = { body: "#FFFFFF", line: "#23252F", belly: "#FFF3EC", shoe: "#23252F", eye: "#23252F", cheek: "#FF7AB6", shadow: "rgba(20,21,28,.10)" };
const ARM_ROT = { down: -8, out: -40, up: -150, point: -100 } as const;
type Arm = keyof typeof ARM_ROT;
export type AmiPose = "idle" | "wave" | "point";

/** Width / height of the drawing (viewBox -30 -20 290 332). */
export const AMI_RATIO = 290 / 332;
let uid = 0;

/** Ami as an SVG element, `height` CSS px tall. "point" raises the right arm toward what Ami faces. */
export function amiSvg(pose: AmiPose, height: number): SVGSVGElement {
  const id = `ami${++uid}`;
  const right: Arm = pose === "wave" ? "up" : pose === "point" ? "point" : "down";
  const arm = (cx: number, rot: number) =>
    `<rect x="${cx - 15}" y="140" width="30" height="72" rx="15" transform="rotate(${rot} ${cx} 146)" fill="${C.body}" stroke="${C.line}" stroke-width="6"/>`;
  const eye = (cx: number) => `<ellipse cx="${cx}" cy="146" rx="8" ry="13" fill="${C.eye}"/><circle cx="${cx + 2.5}" cy="140.5" r="3" fill="#fff"/>`;
  const mouth = pose === "wave"
    ? `<ellipse cx="110" cy="176" rx="6" ry="5" fill="${C.eye}"/>`
    : `<path d="M103 172 Q110 178 117 172" stroke="${C.eye}" stroke-width="4.5" stroke-linecap="round" fill="none"/>`;
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "-30 -20 290 332");
  svg.setAttribute("height", String(height));
  svg.setAttribute("width", String(Math.round(height * AMI_RATIO)));
  svg.setAttribute("aria-hidden", "true");
  svg.style.display = "block";
  svg.style.overflow = "visible";
  svg.innerHTML =
    `<defs><clipPath id="${id}"><path d="${BODY}" transform="translate(10 0)"/></clipPath></defs>` +
    `<ellipse cx="110" cy="276" rx="78" ry="10" fill="${C.shadow}"/>` +
    `<rect x="54" y="232" width="48" height="34" rx="17" fill="${C.shoe}"/><rect x="118" y="232" width="48" height="34" rx="17" fill="${C.shoe}"/>` +
    arm(20, -ARM_ROT.down) + arm(200, ARM_ROT[right]) +
    `<path d="${BODY}" transform="translate(10 0)" fill="${C.body}"/>` +
    `<g clip-path="url(#${id})"><ellipse cx="110" cy="246" rx="74" ry="44" fill="${C.belly}"/></g>` +
    `<path d="${BODY}" transform="translate(10 0)" fill="none" stroke="${C.line}" stroke-width="6" stroke-linejoin="round"/>` +
    eye(90) + eye(130) +
    `<ellipse cx="72" cy="174" rx="11" ry="6.5" fill="${C.cheek}" opacity=".55"/><ellipse cx="148" cy="174" rx="11" ry="6.5" fill="${C.cheek}" opacity=".55"/>` +
    mouth;
  return svg;
}
