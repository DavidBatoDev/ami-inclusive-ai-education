# Ami brand kit · Riso (locked)

For the dev building the app. Source of truth is `riso-tokens.json`; `riso-tokens.css` mirrors it.

Ami is now a web platform: businesses set it up in a desktop-browser dashboard and install a widget on their own site, where visitors ask it questions (`PRODUCT.md`). The current design system for the dashboard and widget is `docs/ami-design-system.md`; its trust line is "Answers come from what you publish." Nothing runs locally, so no copy here or in the JSON should promise that data stays on a device.

| File | What it is |
|---|---|
| `riso-tokens.json` | Colours, grounds, textures, fonts, type scale, radii, shadows, overlay spec, motion, a11y, mascot, voice, do-nots |
| `riso-tokens.css` | Drop-in CSS variables, texture helpers (`.ami-grain`, `.ami-halftone`), buttons, pointer ring, overlay panel |
| `ami-mark.svg` | Logo mark (ink square, Sunshine silhouette) |
| `ami-mascot-idle.svg` | Mascot, idle pose (point and wave poses are in `mockups/*.html` as `mascot(pose)`) |

## The rules that matter most
1. **Two registers.** *Lab Studio* (mentor tool) is calm and professional: paper-calm surfaces, bold sans headings, crisp 8-10px controls, no mascot. *Learner side, QR poster, marketing* can be warmer: textured grounds, mascot, Caprasimo for the wordmark and poster only.
2. **Pink is for the main action, the current step and the pointer.** Sunshine is for warnings and the speaker marker. Foil is hairlines only.
3. **Pointer colour follows the ground:** Sunshine on dark pages, Pink on light pages, Ink on tangerine.
4. **Text on tangerine is ink**, never white (contrast).
5. **Textures are never flat on public pages**, and turned down on working screens (see `texture` in the JSON).
6. **Widget panel** (on the business's website): docked bottom-right above its launcher, `min(400px, 100vw − 32px)` wide, never covers what it points at, Esc closes and returns focus to the launcher, no pulse under reduced motion. Ami points first; it fills, clicks or moves pages only after the visitor approves, and leaves delete, send, pay, invite and cancel for the visitor to press.
7. **Voice:** calm, warm, plain. See `voice` in the JSON. Avoid "just", "simply", "wrong", "failed", "user".
8. **Not Kinulayan.** No Tagalog brand names, parol or weave motifs, cream Papel, or mono-caps kickers with italic serif.

## References
- Product spec: `PRODUCT.md` (current web platform); `docs/PRD.md` (original positioning, audience, Lab Studio, voice)
- Visual references: `mockups/ami-pitch-flow.html`, `mockups/ami-in-cloud-agent-lab.html`, `mockups/ami-in-microbit-kids-lab.html`, `mockups/ami-overlay-states.html`
- Figma: FDE Academy file `rm9bYlN6Jo94Iv96Rjsv7a`, page "Round 2 · Ami directions", section "A · Riso". Studio screens: file `aFFbsdTwy10QI8XZOGNMXd`.
