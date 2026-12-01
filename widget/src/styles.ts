/**
 * Lives inside a shadow root so the host page's CSS can't reach in. Colors are Ami's brand tokens
 * (src/brand/tokens.css) inlined as hex: ink navy chrome, hot pink for the helper, sun for the
 * target only. System fonts, because an embed must not fetch anything from the host page.
 */
export const STYLES = `
:host { all: initial; }
* { box-sizing: border-box; }
[hidden] { display: none !important; }
button, input, textarea { font: inherit; color: inherit; }
button { cursor: pointer; }
:focus-visible { outline: 2px solid #3b4df0; outline-offset: 2px; }

.launcher, .panel {
  position: fixed; right: 20px; bottom: 20px; z-index: 2147483000;
  font: 14px/20px "Atkinson Hyperlegible Next", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  color: #ffffff; background: #101a4a; border: 1px solid #2a3470;
}
.launcher {
  display: flex; width: 64px; height: 64px; padding: 0; border-radius: 16px;
  align-items: center; justify-content: center;
}
.launcher svg { height: 40px; width: auto; }

.panel {
  display: flex; flex-direction: column; width: min(380px, calc(100vw - 32px));
  max-height: min(600px, calc(100vh - 40px)); border-radius: 16px; overflow: hidden;
}
.header { display: flex; align-items: center; gap: 8px; padding: 12px 12px 12px 16px; }
.title { flex: 1; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dot { width: 8px; height: 8px; border-radius: 50%; background: #ff4fa0; flex: none; }
.ghost {
  min-height: 36px; padding: 0 12px; border: 0; border-radius: 10px;
  background: transparent; color: #c3c7e2;
}
.ghost:hover { background: #1b245f; color: #ffffff; }

.modes { display: flex; gap: 4px; margin: 0 16px 12px; padding: 4px; border-radius: 12px; background: #1b245f; }
.modes button {
  flex: 1; min-height: 36px; border: 0; border-radius: 8px; background: transparent; color: #c3c7e2;
}
.modes button[aria-pressed="true"] { background: #101a4a; color: #ffffff; }

.log {
  flex: 1; min-height: 120px; overflow-y: auto; padding: 4px 16px 12px;
  display: flex; flex-direction: column; gap: 10px; overscroll-behavior: contain;
}
.line { white-space: pre-wrap; overflow-wrap: anywhere; }
.line.user { align-self: flex-end; max-width: 85%; padding: 8px 12px; border-radius: 12px; background: #1b245f; }
.line.note { color: #9399c2; font-size: 12px; line-height: 16px; }
.line.error { color: #ff8f78; }
.sources { display: flex; flex-wrap: wrap; gap: 6px; }
.sources a {
  max-width: 100%; padding: 2px 8px; border-radius: 8px; background: #1b245f; color: #ff8cc2;
  font-size: 12px; line-height: 18px; text-decoration: none;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.status { min-height: 20px; padding: 0 16px 8px; color: #9399c2; font-size: 12px; line-height: 16px; }

.card { margin: 0 16px 12px; padding: 12px; border-radius: 12px; background: #1b245f; }
.card p { margin: 0 0 4px; overflow-wrap: anywhere; }
.card .small { color: #c3c7e2; font-size: 12px; line-height: 16px; }
.card .actions { display: flex; gap: 8px; margin-top: 12px; }
.card label { display: flex; gap: 8px; align-items: flex-start; margin-top: 8px; color: #c3c7e2; }
.primary {
  flex: 1; min-height: 44px; padding: 0 16px; border: 0; border-radius: 10px;
  background: #ff4fa0; color: #ffffff; font-weight: 700;
}
.secondary {
  flex: 1; min-height: 44px; padding: 0 16px; border: 1px solid #414c8a; border-radius: 10px;
  background: transparent; color: #ffffff;
}
.primary:disabled { opacity: .5; cursor: default; }

.composer { display: flex; gap: 8px; padding: 12px 16px 16px; border-top: 1px solid #2a3470; }
.composer textarea {
  flex: 1; min-height: 44px; max-height: 120px; padding: 11px 12px; resize: none;
  border: 1px solid #414c8a; border-radius: 10px; background: #101a4a; color: #ffffff;
}
.composer textarea::placeholder { color: #9399c2; }
.composer .primary, .composer .secondary { flex: none; }

.pointer-ring {
  position: fixed; z-index: 2147482999; pointer-events: none; border-radius: 10px;
  box-shadow: 0 0 0 3px #ffd93d, 0 0 0 4px #101a4a;
}
.pointer-cursor {
  position: fixed; left: 0; top: 0; z-index: 2147482999; pointer-events: none;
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
