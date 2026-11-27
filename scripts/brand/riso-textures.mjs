// Regenerates every texture/section/plate SVG in public/brand (and site/public/brand) as Ami Riso art:
// halftone dots + fractal grain. Keeps each file's width/height so existing CSS sizes still fit.
// Light ground: tangerine dots. Dark ground: hot-pink dots. Intensity: subtle | standard | bold.
// Run: node scripts/brand/riso-textures.mjs
import fs from "node:fs";
import path from "node:path";

const ROOTS = ["public/brand", "site/public/brand"];
const DIRS = ["textures", "sections", "plates"];
const LEVEL = { subtle: 0.55, standard: 1, bold: 1.5 };
// Full-bleed art (sections, plates, canopy, watermarks) fades along the Riso diagonal; tiles stay uniform.
const FADES = /^(section-|plate-|canopy|dither-fade|watermark)/;

function svg(name, w, h) {
  const dark = /-dark/.test(name);
  const level = LEVEL[(name.match(/-(subtle|bold)\.svg$/) || [, "standard"])[1]];
  const dot = dark ? "#FF4FA0" : "#FF5F1F";
  const pitch = Math.max(8, Math.round(w / Math.max(1, Math.round(w / 30))));
  const pitchY = Math.max(8, Math.round(h / Math.max(1, Math.round(h / 30))));
  const r = (2.6 * pitch) / 30;
  const dotOpacity = Math.min(0.9, (dark ? 0.32 : 0.26) * level).toFixed(3);
  const grainOpacity = Math.min(0.5, (dark ? 0.1 : 0.14) * level).toFixed(3);
  const fade = FADES.test(name);
  const grainColor = dark ? "1 1 1" : "0.06 0.1 0.29";
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">` +
    `<defs>` +
    `<pattern id="h" width="${pitch}" height="${pitchY}" patternUnits="userSpaceOnUse">` +
    `<circle cx="${pitch / 2}" cy="${pitchY / 2}" r="${r.toFixed(2)}" fill="${dot}"/></pattern>` +
    `<filter id="g" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch"/>` +
    `<feColorMatrix values="0 0 0 0 ${grainColor.split(" ")[0]} 0 0 0 0 ${grainColor.split(" ")[1]} 0 0 0 0 ${grainColor.split(" ")[2]} 0 0 0 .55 0"/></filter>` +
    (fade
      ? `<linearGradient id="f" x1="0" y1="0" x2="1" y2="1"><stop offset=".35" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff"/></linearGradient>` +
        `<mask id="m"><rect width="100%" height="100%" fill="url(#f)"/></mask>`
      : "") +
    `</defs>` +
    `<rect width="100%" height="100%" filter="url(#g)" opacity="${grainOpacity}"/>` +
    `<rect width="100%" height="100%" fill="url(#h)" opacity="${dotOpacity}"${fade ? ' mask="url(#m)"' : ""}/>` +
    `</svg>`
  );
}

let n = 0;
for (const root of ROOTS) {
  for (const dir of DIRS) {
    const d = path.join(root, dir);
    if (!fs.existsSync(d)) continue;
    for (const f of fs.readdirSync(d).filter((x) => x.endsWith(".svg"))) {
      const p = path.join(d, f);
      const head = fs.readFileSync(p, "utf8").slice(0, 400);
      const w = +(head.match(/width="(\d+)"/) || [, 128])[1];
      const h = +(head.match(/height="(\d+)"/) || [, 128])[1];
      fs.writeFileSync(p, svg(f, w, h));
      n++;
    }
  }
}
console.log(`wrote ${n} Riso textures`);
