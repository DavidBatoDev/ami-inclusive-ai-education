/**
 * Base reset and the on-page pointer. Lives inside a shadow root so the host page's CSS can't
 * reach in. The assistant UI itself is styled in pilot-styles.ts.
 */
export const STYLES = `
:host { all: initial; }
* { box-sizing: border-box; }
[hidden] { display: none !important; }
button, input, textarea { font: inherit; color: inherit; }
button { cursor: pointer; }
.pointer-ring {
  position: fixed; z-index: 2147483001; pointer-events: none; border-radius: 10px;
  box-shadow: 0 0 0 3px #ffd93d, 0 0 0 4px #101a4a;
}
.pointer-cursor {
  position: fixed; left: 0; top: 0; z-index: 2147483001; pointer-events: none;
  filter: drop-shadow(0 2px 3px rgba(20,21,28,.25));
}
.pointer-bubble {
  position: absolute; left: 22px; top: 22px; max-width: 260px; width: max-content;
  padding: 8px 12px; border-radius: 12px; background: #23252F; color: #fff;
  font: 500 13px/1.4 "Atkinson Hyperlegible Next", system-ui, sans-serif; white-space: normal;
}
.pointer-bubble[hidden] { display: none; }
.pointer-bubble strong { font-weight: 700; color: #ffd93d; }
.pointer-bubble code {
  font: 12px/1.3 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  padding: 1px 4px; border-radius: 4px; background: rgba(255,255,255,.14);
}
/* Drag steps: the destination (dashed) and the path from the item to it. */
.pointer-drop {
  position: fixed; z-index: 2147483001; pointer-events: none; border-radius: 12px;
  border: 3px dashed #ffd93d; box-shadow: 0 0 0 1px #101a4a, inset 0 0 0 1px #101a4a;
}
.pointer-path {
  position: fixed; left: 0; top: 0; width: 100vw; height: 100vh; overflow: visible;
  z-index: 2147483001; pointer-events: none;
}
.pointer-track { fill: none; stroke: #101a4a; stroke-width: 6; stroke-linecap: round; opacity: .8; }
.pointer-line {
  fill: none; stroke: #ffd93d; stroke-width: 2.5; stroke-linecap: round; stroke-dasharray: 8 8;
  animation: ami-march 800ms linear infinite;
}
.pointer-head { fill: #ffd93d; stroke: #101a4a; stroke-width: 1.5; stroke-linejoin: round; }
.pointer-ghost { fill: #ffd93d; stroke: #101a4a; stroke-width: 2; }
@keyframes ami-march { to { stroke-dashoffset: -16; } }
@media (prefers-reduced-motion: reduce) {
  * { scroll-behavior: auto !important; }
  .pointer-line { animation: none; }
}
`;
