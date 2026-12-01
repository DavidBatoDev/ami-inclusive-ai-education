/**
 * Flat, self-contained visitor UI; never depends on the host site's CSS or fonts.
 * Colors are Ami's palette from src/brand/tokens.css, inlined (the shadow root cannot read the
 * app's custom properties, and the host page's must never leak in): paper/ink navy in light,
 * night/mist in dark, hot pink as the one accent, Riso blue (light) / sun (dark) for focus.
 * Layout mechanics (scrolling log, capped controls area, sticky decision row) are relied on by
 * embed/e2e/pilot-approval.mjs; change spacing here, not structure.
 */
export const PILOT_STYLES = `
:host {
  --pilot-bg:#ffffff; --pilot-ink:#101a4a; --pilot-text-2:#3a4270; --pilot-muted:#5e6488;
  --pilot-line:#ebe4da; --pilot-line-strong:#cbc2b4; --pilot-well:#faf7f3;
  --pilot-accent:#c2186f; --pilot-accent-fill:#ff4fa0; --pilot-accent-wash:#ffe6f1;
  --pilot-focus:#3b4df0; --pilot-focus-wash:#e4e7fd;
  --pilot-danger:#b3321d; --pilot-danger-wash:#fdecea; --pilot-inverse:#ffffff;
  --pilot-shadow:0 2px 4px rgba(16,26,74,.06),0 16px 40px rgba(16,26,74,.12);
  --pilot-shadow-1:0 1px 2px rgba(16,26,74,.06),0 4px 12px rgba(16,26,74,.06);
}
:focus-visible { outline:2px solid var(--pilot-focus);outline-offset:2px; }

/* Frame */
.panel,.launcher { background:var(--pilot-bg);color:var(--pilot-ink);border:1px solid var(--pilot-line-strong);font-size:14px;line-height:1.6; }
.panel { width:min(400px,calc(100vw - 32px));max-height:min(700px,calc(100dvh - 32px));border-radius:12px;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;box-shadow:var(--pilot-shadow); }
.launcher { width:56px;height:56px;border-radius:14px;box-shadow:var(--pilot-shadow-1);transition:border-color 140ms,transform 140ms; }
.launcher:hover { border-color:var(--pilot-muted); }
.launcher { display:grid;place-items:center; } .launcher svg { height:40px;width:auto; }

/* Header */
.header { padding:10px 10px 10px 18px;border-bottom:1px solid var(--pilot-line);gap:6px; }
.title { margin:0;font-size:15px;font-weight:700;letter-spacing:-.02em; }
.dot { width:8px;height:8px;border-radius:0;background:var(--pilot-accent-fill);box-shadow:0 0 0 1px var(--pilot-ink); }
.ghost { min-height:44px;padding:0 10px;border-radius:8px;font-size:13px;font-weight:500;color:var(--pilot-text-2);transition:background-color 140ms,color 140ms; }
.ghost:hover { background:var(--pilot-well);color:var(--pilot-ink); }
.panel > .ghost { align-self:flex-start;margin:0 12px 8px;color:var(--pilot-danger); }
.panel > .ghost:hover { background:var(--pilot-danger-wash);color:var(--pilot-danger); }

/* Conversation */
.log { min-height:80px;padding:18px 20px;gap:16px; }
.log > div { display:flex;flex-direction:column;gap:12px; }
.line.user { align-self:flex-end;max-width:85%;border-radius:14px 14px 4px 14px;background:var(--pilot-well);border:1px solid var(--pilot-line);padding:9px 13px;line-height:1.55; }
.line.agent { line-height:1.65;font-size:14px;color:var(--pilot-ink); }
.line.note,.pilot-meta { color:var(--pilot-muted);font-size:12px;line-height:1.6; }
.line.error { color:var(--pilot-danger); }

/* Progress line: a pixel cell plus the readable state; text always carries the meaning. */
.status { display:flex;align-items:center;gap:8px;min-height:0;margin:0;padding:9px 20px;border-top:1px solid var(--pilot-line);color:var(--pilot-text-2);font-size:12px;line-height:1.5; }
.status[data-state]:not([data-state=""])::before { content:"";flex:none;width:8px;height:8px;box-sizing:border-box;border:2px solid var(--pilot-accent);background:var(--pilot-accent); }
.status[data-state="succeeded"] { color:var(--pilot-accent);font-weight:600; }
.status[data-state="waiting_approval"],.status[data-state="waiting_user"] { color:var(--pilot-ink);font-weight:600; }
.status[data-state="waiting_approval"]::before,.status[data-state="waiting_user"]::before { border-color:var(--pilot-ink);background:transparent; }
.status[data-state="failed"],.status[data-state="needs_assistance"] { color:var(--pilot-danger);font-weight:600; }
.status[data-state="failed"]::before,.status[data-state="needs_assistance"]::before { border-color:var(--pilot-danger);background:var(--pilot-danger);transform:rotate(45deg) scale(.85); }
.status[data-state="cancelled"]::before,.status[data-state="declined"]::before,.status[data-state="handed_back"]::before { border-color:var(--pilot-line-strong);background:transparent; }
.status:empty,.pilot-alert:empty { display:none; }
.pilot-alert { margin:0 16px 12px;padding:8px 12px;border-left:2px solid var(--pilot-danger);background:var(--pilot-danger-wash);font-size:13px;line-height:1.55;overflow-wrap:anywhere; }

.header,.composer { flex-shrink:0; }
.pilot-controls { flex-shrink:0;min-height:0;max-height:50dvh;overflow-y:auto;overscroll-behavior:contain; }
.pilot-controls:empty { display:none; }

/* Cards: consent and continue stay flat; decisions get a bordered group with an edge. */
.card { margin:0 20px 14px;padding:16px 0;border-radius:0;border-top:1px solid var(--pilot-line);background:transparent; }
.card>p:first-child { font-size:15px;font-weight:600;letter-spacing:-.015em;line-height:1.4;margin-bottom:6px;color:var(--pilot-ink); }
.card .small,.card label { color:var(--pilot-text-2);font-size:12px;line-height:1.6; }
.card .small + .small { margin-top:6px; }
.card[role="group"] { margin:4px 16px 14px;padding:14px 16px 0;border:1px solid var(--pilot-line-strong);border-radius:10px;background:var(--pilot-bg); }
.card[aria-label="Action approval"] { border-left:3px solid var(--pilot-accent); }
.card[aria-label="Final step"] { border-left:3px solid var(--pilot-ink); }
.card[role="group"]::before { display:block;margin-bottom:6px;color:var(--pilot-muted);font-size:11px;font-weight:600;letter-spacing:.08em;line-height:1.5;text-transform:uppercase; }
.card[aria-label="Action approval"]::before { content:"Approval needed" / ""; color:var(--pilot-accent); }
.card[aria-label="Final step"]::before { content:"Your final step" / ""; }
.card[role="group"] .pilot-actions { margin-left:-16px;margin-right:-16px;padding:12px 16px 14px;border-top:1px solid var(--pilot-line);border-radius:0 0 10px 10px; }
.consent { border-top:0;padding-top:4px; }
.consent label { display:flex;gap:10px;margin:14px 0;align-items:flex-start; }
.consent input { accent-color:var(--pilot-accent);width:16px;height:16px;flex:none;margin-top:2px; }
.consent select { width:100%;min-height:44px;margin-top:12px;padding:10px 12px;border:1px solid var(--pilot-line-strong);border-radius:8px;color:inherit;background:var(--pilot-bg);font:inherit;font-size:13px; }
.consent select:focus-visible { outline:3px solid var(--pilot-focus-wash);outline-offset:0;border-color:var(--pilot-focus); }
.consent .primary { width:100%; }

/* Buttons */
.primary,.secondary { border-radius:8px;min-height:44px;padding:0 16px;font-size:13px;font-weight:600;transition:background-color 140ms,color 140ms,border-color 140ms,opacity 140ms; }
.primary { color:var(--pilot-inverse);background:var(--pilot-ink);border:1px solid var(--pilot-ink); }
.primary:hover:not(:disabled) { opacity:.86; }
.primary:disabled { opacity:1;color:var(--pilot-muted);background:var(--pilot-well);border-color:var(--pilot-line);cursor:not-allowed; }
.secondary { color:var(--pilot-ink);background:transparent;border:1px solid var(--pilot-line-strong); }
.secondary:hover:not(:disabled) { background:var(--pilot-well);border-color:var(--pilot-muted); }
.pilot-actions { position:sticky;bottom:0;display:flex;gap:8px;margin-top:14px;padding:12px 0 0;background:var(--pilot-bg); }

/* Composer */
.composer { gap:8px;padding:12px 16px 14px;border-color:var(--pilot-line);background:var(--pilot-bg);align-items:flex-end; }
.composer textarea { min-width:0;color:var(--pilot-ink);background:var(--pilot-bg);border:1px solid var(--pilot-line-strong);border-radius:10px;min-height:44px;max-height:100px;padding:10px 12px;font-size:14px;line-height:1.5;transition:border-color 140ms; }
.composer textarea:hover { border-color:var(--pilot-muted); }
.composer textarea:focus-visible { outline:3px solid var(--pilot-focus-wash);outline-offset:0;border-color:var(--pilot-focus); }
.composer textarea::placeholder { color:var(--pilot-muted); }
.composer .primary { flex:0 0 auto;min-width:68px; }

/* Citations */
.pilot-sources { margin:0;padding:0;list-style:none;border-top:1px solid var(--pilot-line); }
.pilot-sources::before { content:"Sources" / "";display:block;padding:12px 0 2px;color:var(--pilot-muted);font-size:11px;font-weight:600;letter-spacing:.08em;text-transform:uppercase; }
.pilot-sources li { border-bottom:1px solid var(--pilot-line);padding:8px 0; }
.pilot-sources summary { cursor:pointer;min-height:28px;font-size:13px;line-height:1.55;overflow-wrap:anywhere; }
.pilot-sources summary strong { font-weight:600; }
.pilot-sources summary:hover strong { color:var(--pilot-accent); }
.pilot-sources blockquote { margin:10px 0;padding:2px 0 2px 12px;border-left:2px solid var(--pilot-line-strong);font-size:12px;line-height:1.65;color:var(--pilot-text-2);white-space:pre-wrap;overflow-wrap:anywhere; }
.pilot-sources a { display:inline-block;color:var(--pilot-accent);font-size:12px;font-weight:600;text-underline-offset:3px;margin-bottom:4px; }
.pilot-sources details details { margin-top:4px; }
.pilot-sources details details summary { min-height:0;font-size:12px; }
.pilot-sources details details p { margin:4px 0 0;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11px;overflow-wrap:anywhere; }

/* Activity and exact parameters stay inspectable without dominating. */
.pilot-activity { margin-top:0;border-top:1px solid var(--pilot-line);padding-top:6px; }
.pilot-activity summary { color:var(--pilot-muted);font-size:12px;font-weight:500;cursor:pointer;min-height:28px;line-height:28px; }
.pilot-activity summary:hover { color:var(--pilot-ink); }
.pilot-activity > p { margin:0;padding:3px 0 3px 12px;border-left:1px solid var(--pilot-line); }
.pilot-activity > p:first-of-type { margin-top:6px; }
.pilot-values { margin:12px 0;padding:10px 12px;border:1px solid var(--pilot-line);border-radius:8px;background:var(--pilot-well); }
.pilot-values dt { color:var(--pilot-muted);font-size:11px;font-weight:600;letter-spacing:.04em;margin-bottom:4px; }
.pilot-values dd { margin:0;white-space:pre-wrap;overflow-wrap:anywhere;color:var(--pilot-ink); }
.pilot-parameters { margin:8px 0 0;padding:10px 12px;border-radius:8px;background:var(--pilot-well);font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11px;line-height:1.55;white-space:pre-wrap;overflow-wrap:anywhere;max-height:120px;overflow:auto; }

@media(prefers-color-scheme:dark) {
  :host {
    --pilot-bg:#131b52; --pilot-ink:#f6f4fb; --pilot-text-2:#c3c7e2; --pilot-muted:#9399c2;
    --pilot-line:#2a3470; --pilot-line-strong:#414c8a; --pilot-well:#1b245f;
    --pilot-accent:#ff8cc2; --pilot-accent-fill:#ff4fa0; --pilot-accent-wash:#3a1847;
    --pilot-focus:#ffd93d; --pilot-focus-wash:#3a1847;
    --pilot-danger:#ff8f78; --pilot-danger-wash:#3a1b14; --pilot-inverse:#101a4a;
    --pilot-shadow:0 2px 4px rgba(0,0,0,.4),0 16px 40px rgba(0,0,0,.5);
    --pilot-shadow-1:0 1px 2px rgba(0,0,0,.4),0 4px 12px rgba(0,0,0,.28);
  }
  .dot { box-shadow:none; }
}
@media(max-width:480px) { .panel,.launcher{right:12px;bottom:12px}.panel{width:calc(100vw - 24px);max-height:calc(100dvh - 24px)}.header{padding-left:16px}.log{padding:16px}.card{margin-left:16px;margin-right:16px}.card[role="group"]{margin-left:12px;margin-right:12px;padding-left:14px;padding-right:14px}.card[role="group"] .pilot-actions{margin-left:-14px;margin-right:-14px;padding-left:14px;padding-right:14px}.composer{padding:12px}.status{padding-left:16px;padding-right:16px}.ghost{padding:0 8px} }
@media(prefers-reduced-motion:no-preference) {
  .panel{animation:pilot-enter 180ms cubic-bezier(.2,.8,.2,1)}
  .line.agent,.card[role="group"]{animation:pilot-enter 140ms cubic-bezier(.2,.8,.2,1)}
  .status[data-state="queued"]::before,.status[data-state="planning"]::before,.status[data-state="verifying"]::before,.status[data-state="awaiting_surface"]::before{animation:pilot-cell 800ms steps(1,end) infinite}
  .launcher:hover{transform:translateY(-1px)}
  @keyframes pilot-enter{from{opacity:0;transform:translateY(5px)}to{opacity:1;transform:translateY(0)}}
  @keyframes pilot-cell{50%{opacity:.35}}
}
`;
