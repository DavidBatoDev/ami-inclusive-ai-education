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
@media (prefers-reduced-motion: reduce) { * { scroll-behavior: auto !important; } }
`;
