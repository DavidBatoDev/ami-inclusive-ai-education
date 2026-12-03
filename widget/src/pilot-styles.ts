/**
 * Visitor UI: a compact launcher pill and, when open, a floating stack docked bottom-right (swapping to the left while it would cover a highlighted target)
 * (history/answer, error note, step card, status pill, command bar). Self-contained: never reads
 * the host site's CSS, fonts or custom properties. Ami palette inlined; dark mode follows the
 * visitor's system setting.
 */
export const PILOT_STYLES = `
:host {
  --bg:#ffffff; --ink:#23252F; --muted:#6B6F7B; --line:#E8E8ED; --well:#F6F6F8;
  --accent:#FF4FA0; --accent-ink:#C2186F; --accent-wash:#FFE6F1;
  --focus:#3B4DF0; --danger:#B3321D; --danger-wash:#FDECEA; --on-ink:#ffffff;
  --shadow:0 1px 2px rgba(20,21,28,.06),0 8px 24px rgba(20,21,28,.08),0 24px 56px rgba(20,21,28,.10);
  --shadow-sm:0 1px 2px rgba(20,21,28,.06),0 4px 14px rgba(20,21,28,.08);
}
@media (prefers-color-scheme: dark) {
  :host {
    --bg:#1B1D26; --ink:#F4F4F6; --muted:#A3A6B2; --line:#2E3140; --well:#242734;
    --accent-ink:#FF8CC2; --accent-wash:#3A2232; --focus:#8C99FF;
    --danger:#FF8F78; --danger-wash:#3A2420; --on-ink:#1B1D26;
    --shadow:0 1px 2px rgba(0,0,0,.3),0 8px 24px rgba(0,0,0,.3),0 24px 56px rgba(0,0,0,.35);
    --shadow-sm:0 1px 2px rgba(0,0,0,.3),0 4px 14px rgba(0,0,0,.3);
  }
}
.launcher,.panel { font:14px/1.5 "Atkinson Hyperlegible Next",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:var(--ink); }
:focus-visible { outline:2px solid var(--focus);outline-offset:2px; }
p { margin:0; }

/* Launcher pill */
.launcher { position:fixed;right:20px;bottom:var(--dock-bottom,20px);z-index:2147483000;display:flex;align-items:center;gap:8px;height:48px;padding:0 18px 0 10px;border:1px solid var(--line);border-radius:999px;background:var(--bg);box-shadow:var(--shadow-sm);font-weight:700;transition:transform 180ms ease-out,box-shadow 180ms ease-out,bottom 220ms ease-out; }
.launcher:hover { transform:translateY(-2px);box-shadow:var(--shadow); }
.launcher svg { height:28px;width:auto;flex:none; }

/* Floating stack */
/* --dock-bottom: raised above the host page's own bottom-right controls (dock.ts). */
.panel { position:fixed;right:20px;bottom:var(--dock-bottom,20px);left:auto;z-index:2147483000;width:380px;max-width:calc(100vw - 24px);max-height:calc(100dvh - var(--dock-bottom,20px) - 20px);display:flex;flex-direction:column;gap:8px;background:transparent;pointer-events:none;padding:0;transition:transform 260ms cubic-bezier(.2,.7,.2,1),bottom 220ms ease-out; }
.panel.left { transform:translateX(var(--swap,0px)); }
.panel * { box-sizing:border-box;min-width:0; }
.panel > :not(.pilot-controls) { max-width:100%; }
.panel > * { pointer-events:auto;animation:ami-in 200ms ease-out both; }
.panel > [hidden],.history [hidden] { display:none !important; }
.history,.card,.pill,.composer,.pilot-alert { background:var(--bg);border:1px solid var(--line);box-shadow:var(--shadow); }

/* History + answer */
.history { flex:0 1 auto;display:flex;flex-direction:column;min-height:0;max-height:45vh;border-radius:18px;overflow:hidden; }
.earlier { align-self:flex-start;margin:10px 16px 0;min-height:24px;padding:0;border:0;background:none;color:var(--muted);font-size:12px;font-weight:600;text-decoration:underline;text-decoration-color:var(--line);text-underline-offset:3px; }
.earlier:hover { color:var(--ink);text-decoration-color:var(--accent); }
.log { flex:1 1 auto;min-height:0;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;padding:12px 16px 14px;overflow-wrap:anywhere; }
.log.running .turn.current { display:none; }
.turn.past { display:none; }
.log.show-past .turn.past { display:block;padding-bottom:12px;margin-bottom:12px;border-bottom:1px solid var(--line);opacity:.8; }
.turn { display:flex;flex-direction:column;gap:8px; }
.log.show-past .turn.past { display:flex; }
.line { white-space:pre-wrap;overflow-wrap:anywhere; }
.line.user { color:var(--muted);font-size:12px;font-weight:600; }
.answer { display:flex;flex-direction:column;gap:10px; }
.line.agent { font-size:14.5px;line-height:1.6; }
.line.note,.pilot-meta { color:var(--muted);font-size:12px;line-height:1.5; }

/* Citation chips */
.pilot-sources { display:flex;flex-wrap:wrap;gap:6px;margin:0;padding:0;list-style:none; }
.pilot-sources > li { max-width:100%; }
.pilot-sources > li:has(> details[open]) { flex-basis:100%; }
.chip { max-width:100%; }
.chip > summary { list-style:none;display:inline-flex;align-items:center;gap:2px;max-width:100%;min-height:28px;padding:3px 10px;border-radius:999px;background:var(--well);border:1px solid var(--line);font-size:12px;cursor:pointer;overflow:hidden;white-space:nowrap;text-overflow:ellipsis; }
.chip > summary::-webkit-details-marker { display:none; }
.chip > summary strong { font-weight:600;overflow:hidden;text-overflow:ellipsis; }
.chip > summary:hover,.chip[open] > summary { border-color:var(--accent);background:var(--accent-wash); }
.chip blockquote { margin:8px 0 4px;padding:2px 0 2px 12px;border-left:2px solid var(--accent);font-size:13px;line-height:1.55;overflow-wrap:anywhere; }
.chip a { display:inline-block;margin:2px 0;color:var(--accent-ink);font-size:12px;font-weight:600; }
.chip details summary { cursor:pointer; }

/* Steps disclosure */
.steps > summary { width:max-content;color:var(--muted);font-size:12px;font-weight:600;cursor:pointer; }
.steps > summary:hover { color:var(--ink); }
.steps-list { margin:6px 0 0;padding-left:18px; }
.steps-list li { padding:1px 0; }

/* Error note */
.pilot-alert { border-radius:14px;padding:10px 14px;background:var(--danger-wash);border-color:transparent;color:var(--danger);font-size:13px;line-height:1.5;overflow-wrap:anywhere;box-shadow:var(--shadow-sm); }
.pilot-alert:empty { display:none; }

/* Step + consent cards */
/* --card-lift: raised off a host control the step card would cover (pilot-widget place()). */
.pilot-controls { display:flex;flex-direction:column;gap:8px;min-height:0;max-height:55vh;margin:-8px -12px calc(var(--card-lift,0px) - 12px);padding:8px 12px 12px;overflow-y:auto;overflow-x:hidden;background:transparent;box-shadow:none;border:0;overscroll-behavior:contain;pointer-events:auto; }
.pilot-controls:empty { display:none; }
.pilot-controls .card { box-shadow:var(--shadow-sm); }
.card { border-radius:16px;padding:14px 16px;overflow-wrap:anywhere;display:flex;flex-direction:column;gap:8px;animation:ami-in 200ms ease-out both; }
.card-kicker { color:var(--accent-ink);font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase; }
.card-title { font-size:15px;font-weight:700;letter-spacing:-.01em;line-height:1.4;overflow-wrap:anywhere; }
.small,.hint { color:var(--muted);font-size:12.5px;line-height:1.5; }
.say { font-size:15px;font-weight:600;line-height:1.45;letter-spacing:-.005em;overflow-wrap:anywhere; }
.why { color:var(--muted);font-size:12.5px;line-height:1.5;overflow-wrap:anywhere; }
.say strong { font-weight:800; }
.line strong,.small strong,.why strong { font-weight:700;color:var(--ink); }
.say code,.line code,.small code,.why code { font:.9em/1.4 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;padding:1px 5px;border-radius:6px;background:var(--well); }
.guide-footer { display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap; }
.guide-footer .secondary { min-height:34px;padding:0 16px; }
.guide-nav { display:flex;gap:8px;margin-left:auto; }
.guide-nav button { min-height:34px;padding:0 16px; }
.guide-nav button:disabled { opacity:.45;cursor:default; }
.pilot-actions { display:flex;gap:8px;margin-top:6px; }
.pilot-values { margin:0;padding:8px 12px;border-radius:10px;background:var(--well);font-size:13px; }
.pilot-values dt { color:var(--muted);font-size:11px;font-weight:600; }
.pilot-values dd { margin:0;overflow-wrap:anywhere; }
.pilot-activity > summary { color:var(--muted);font-size:12px;cursor:pointer; }
.pilot-parameters { margin:6px 0 0;padding:8px 10px;border-radius:8px;background:var(--well);font-size:11px;white-space:pre-wrap;overflow-wrap:anywhere; }

.card-head { display:flex;align-items:center;gap:10px; }
.card-head .card-title { flex:1; }
.card-mark svg { display:block;height:34px;width:auto; }
.modes { margin:4px 0 0;padding:0;border:0;display:grid;grid-template-columns:1fr 1fr;gap:8px; }
.modes legend { padding:0;margin-bottom:6px;font-size:12px;font-weight:700; }
.mode { display:flex;gap:10px;align-items:flex-start;padding:10px 12px;border:1px solid var(--line);border-radius:12px;cursor:pointer;transition:border-color 160ms,background-color 160ms; }
.mode:hover { border-color:var(--muted); }
.mode:has(input:checked) { border-color:var(--accent);background:var(--accent-wash); }
.mode:has(input:disabled) { opacity:.5;cursor:not-allowed; }
.mode:has(input:focus-visible) { outline:2px solid var(--focus);outline-offset:2px; }
.mode input { accent-color:var(--accent);margin:3px 0 0;flex:none; }
.mode-text { display:flex;flex-direction:column;gap:2px; }
.mode-text strong { font-size:13.5px; }
.mode-text span { color:var(--muted);font-size:12px;line-height:1.45; }
.agree { display:flex;gap:10px;align-items:flex-start;color:var(--muted);font-size:12px;line-height:1.5;cursor:pointer; }
.agree input { accent-color:var(--accent);width:16px;height:16px;flex:none;margin-top:1px; }
.consent .primary { align-self:stretch; }

/* Buttons */
.primary,.secondary { min-height:40px;padding:0 18px;border-radius:999px;font-size:13px;font-weight:700;transition:background-color 160ms,border-color 160ms,color 160ms; }
.primary { background:var(--ink);color:var(--on-ink);border:1px solid var(--ink); }
.primary:hover:not(:disabled) { background:var(--accent);border-color:var(--accent);color:#ffffff; }
.primary:disabled { background:var(--well);border-color:var(--line);color:var(--muted);cursor:not-allowed; }
.secondary { background:transparent;border:1px solid var(--line); }
.secondary:hover { background:var(--well); }
.text-button { min-height:32px;padding:0 4px;border:0;background:none;color:var(--ink);font-size:13px;font-weight:700;text-decoration:underline;text-decoration-color:var(--line);text-underline-offset:3px; }
.text-button:hover { text-decoration-color:var(--accent); }
.icon-button { display:grid;place-items:center;width:36px;height:36px;flex:none;padding:0;border:0;border-radius:999px;background:transparent;color:var(--muted); }
.icon-button:hover,.icon-button[aria-expanded="true"] { background:var(--well);color:var(--ink); }

/* Status pill */
.pill { display:flex;align-items:center;gap:12px;min-height:52px;max-height:56px;padding:8px 8px 8px 16px;border-radius:999px; }
.dot { position:relative;width:8px;height:8px;flex:none;border-radius:50%;background:var(--line); }
.pill.running .dot,.pill[data-state="succeeded"] .dot { background:var(--accent); }
.pill[data-state="failed"] .dot,.pill[data-state="needs_assistance"] .dot { background:var(--danger); }
.pill.running .dot::after { content:"";position:absolute;inset:0;border-radius:50%;background:var(--accent);animation:ami-pulse 1.6s ease-out infinite; }
.pill-text { flex:1;min-width:0; }
.pill-task { font-size:13.5px;font-weight:700;overflow:hidden;white-space:nowrap;text-overflow:ellipsis; }
.status { color:var(--muted);font-size:12px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis; }
.pill[data-state="failed"] .status,.pill[data-state="needs_assistance"] .status { color:var(--danger); }
.stop { flex:none;min-height:32px;padding:0 14px;border:1px solid var(--line);border-radius:999px;background:transparent;color:var(--muted);font-size:12px;font-weight:700; }
.stop:hover { color:var(--ink);border-color:var(--muted); }

/* Command bar */
.composer { position:relative;display:flex;align-items:flex-end;gap:6px;min-height:52px;padding:8px 8px 8px 10px;border-radius:26px;margin:0; }
.composer:focus-within { border-color:#C9CBD6; }
.bar-mark { display:grid;place-items:center;width:34px;height:34px;flex:none;border-radius:50%;background:var(--well); }
.bar-mark svg { height:24px;width:auto; }
.composer textarea { flex:1;min-width:0;min-height:34px;max-height:132px;padding:7px 4px;border:0;background:transparent;resize:none;font-size:14.5px;line-height:20px;outline:none; }
.composer textarea:focus-visible { outline:none; }
.composer:has(textarea:focus-visible) { box-shadow:var(--shadow),0 0 0 2px var(--focus); }
.composer textarea::placeholder { color:var(--muted); }
.send { display:grid;place-items:center;width:34px;height:34px;flex:none;padding:0;border:0;border-radius:50%;background:var(--ink);color:var(--on-ink);transition:background-color 160ms; }
.send:hover:not(:disabled) { background:var(--accent);color:#ffffff; }
.send:disabled { background:var(--well);color:var(--muted);cursor:not-allowed; }
.mic { width:34px;height:34px;touch-action:none;user-select:none;-webkit-user-select:none;transition:background-color 160ms,color 160ms; }
.mic[hidden] { display:none; }
.mic[aria-pressed="true"],.mic[aria-pressed="true"]:hover { background:var(--accent);color:#ffffff; }
.composer.listening,.composer.listening:has(textarea:focus-visible) { border-color:var(--accent);box-shadow:var(--shadow),0 0 0 1px var(--accent); }
.composer.listening::after { content:"";position:absolute;inset:-1px;border-radius:inherit;pointer-events:none;box-shadow:0 0 0 2px var(--accent);animation:ami-listen 1.4s ease-out infinite; }
.menu-wrap { position:relative;flex:none; }
.menu-wrap .icon-button { width:34px;height:34px; }
.menu { position:absolute;right:0;bottom:calc(100% + 10px);min-width:210px;padding:6px;border:1px solid var(--line);border-radius:14px;background:var(--bg);box-shadow:var(--shadow);display:flex;flex-direction:column;animation:ami-in 160ms ease-out both; }
.menu-item { min-height:38px;padding:0 12px;border:0;border-radius:9px;background:transparent;text-align:left;font-size:13px;font-weight:600; }
.menu-item:hover:not(:disabled),.menu-item:focus-visible { background:var(--well); }
.menu-item:disabled { color:var(--muted);cursor:not-allowed; }

@keyframes ami-in { from { opacity:0;transform:translateY(6px); } to { opacity:1;transform:none; } }
@keyframes ami-listen { from { box-shadow:0 0 0 1px var(--accent);opacity:1; } to { box-shadow:0 0 0 8px var(--accent);opacity:0; } }
@keyframes ami-pulse { from { transform:scale(1);opacity:.6; } to { transform:scale(2.8);opacity:0; } }

@media (max-width:480px) {
  .panel,.panel.left { left:12px;right:12px;bottom:var(--dock-bottom,12px);width:auto;max-width:none;transform:none; }
  .launcher { right:12px;bottom:var(--dock-bottom,12px); }
  .modes { grid-template-columns:1fr; }
}
@media (prefers-reduced-motion: reduce) {
  .panel > *,.card,.menu { animation:none; }
  .composer.listening::after { animation:none;box-shadow:0 0 0 2px var(--accent); }
  .panel { transition:none; }
  .pill.running .dot::after { animation:none;display:none; }
  .launcher,.launcher:hover { transition:none;transform:none; }
}
`;
