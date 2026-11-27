# Ami Design System (v0.5)

> Source of truth for anyone (human or agent) building Ami's UI, marketing, slides or video.

| | |
|---|---|
| Product | A multi-tenant web platform: businesses set up a helper (agents, knowledge, model provider key) in a web dashboard and install a widget on their own website, where visitors ask it questions. Product spec: `PRODUCT.md` |
| Stack | React 19 + Vite + Tailwind v4 dashboard for desktop browsers, on Supabase (Auth, Postgres, Storage, Vault, Edge Functions); embeddable widget `ami.js` (`widget/src/`), vanilla TS in a shadow root. Nothing runs on the visitor's or the owner's device beyond the browser page |
| Screens | `src/web/app.tsx` (routes, shell), `src/web/screens/*` |
| Code | `src/brand/` (tokens, theme, fonts, motion, lexicon, icons, mascot), `src/components/ui/` (primitives) |
| Conflicts | **Code wins for values, this file wins for intent**; report the drift |
| Agent shortcut | `ami-brand` skill (`.claude/skills/ami-brand/`), triggered by "use brand"; snippets in its `references/recipes.md` |
| Captures | `docs/brand/showcase-light.png`, `docs/brand/showcase-dark.png`; canvas `docs/ami-design-system.html` (v0.1) |

| Version | Adds |
|---|---|
| **v0.5** | Web platform: dashboard viewports (§4.1), web recipes for auth, welcome tour, dashboard pages, agent studio, knowledge inspector, install snippet, executions, widget panel and on-page pointer (§9); "The last click is yours" replaces "It points, never clicks" (§1); **"Answers come from what you publish."** replaces "Nothing leaves this Mac." everywhere; desktop overlay, session bar, global shortcut, OS permissions, model downloads, voice and on-device numbers removed (§8.5 lists the desktop-era components) |
| v0.4 | Show, don't tell (§11.1); component-first recipes (§9); window sizes and z-index (§4); page transitions (§5.6); focus and keyboard map (§13); data formatting and honest numbers via `MEASURED` (§11.3); logo lockup and app icon (§10.1); "desktop helper" replaces "copilot"; "Nothing leaves this Mac." everywhere |
| v0.3 | Textured sections (§6.0), controlled vocabulary (§11), pixel icon set (§7), 31 mascot poses (§10), sprite outline fix |
| v0.2 | Dark theme, measured contrast, motion, texture, iconography, recipes, Taglish, anti-slop |

---

## 0. How to use it in code

| Need | Import |
|---|---|
| CSS, once per entry | `import "./brand/index.css"` + `initTheme()` (already in `main.tsx`). The widget cannot read the app's CSS: it inlines Ami's token values in its shadow root (`widget/src/pilot-styles.ts`) and never inherits the host site's CSS or fonts |
| Colors, type, radius, shadows | Tailwind utilities from `src/brand/theme.css` (`bg-surface`, `text-text-2`, `text-h1`, `rounded-panel`, `shadow-overlay`) |
| Theme switch | `useTheme()` → `{ theme, resolved, setTheme, toggle }` |
| Components | `src/components/ui/index.ts` (§8). Build screens from them, never from raw markup |
| Words | `T`, `say`, `linesFor`, `sourceLabel` from `src/brand/lexicon.ts` (§11); dashboard formatters `fmtDate`, `fmtNumber`, `fmtUsd`, `fmtBytes` from `src/web/ui.tsx`. `MEASURED`, `PLACE`, `latencyLine` are desktop-era: don't use |
| Icons | `Icon`, `ICON_PROPS`, `docIcon` from `src/brand/icons.ts` (§7) |
| Motion | `DUR`, `EASE`, `flyTo`, `haloIn`, `answerCardIn`, `pageIn`, `stepIn`, `staggerIn` from `src/brand/motion.ts` (§5) |
| Mascot | `AmiSprite`, `AmiHeadMark`, `MOMENT_POSE` from `src/brand/mascot/` (§10) |
| Textures | `Surface`; `injectTextureStyles()` (called once in `main.tsx`), `textureStyle`, `plateStyle` from `src/brand/textures.ts` (§6) |
| Logo | `public/brand/logo/*.svg`, `public/brand/favicon.svg`, `docs/brand/app-icon-1024.png` (§10.1) |
| Image prompts, video | `docs/brand/image-prompts.md`, `docs/brand/video.md` |

**Rule:** components use **semantic** tokens (`bg`, `surface`, `text`, `accent-text`...). Raw palette (`paper`, `ink`, `night`, `ami`...) is for the mascot, marketing frames and video, where the color must not flip with the theme.

---

## 1. Principles

- **North star: "The helper at your elbow."** Textured sections from the ami's world, solid content cards, one small green creature, one yellow ring around the thing you need.

| # | Principle | In practice |
|---|---|---|
| 1 | **Textured sections, solid content** | Every section wears one texture (`docs/brand/textures.md`); content sits on `bg-surface` cards. Working screens stay flat or `subtle`; the widget is never textured; never texture near the halo |
| 2 | **One green, one sun** | Green marks the helper (mascot, live dot, accent fill). Sun yellow marks the target. Nothing else is colorful |
| 3 | **The last click is yours** | Ami points first. It fills a field, clicks or moves to another page only with the visitor's approval (or, in "Only changes" mode, by policy for routine steps). Delete, send, pay, invite, cancel and other critical controls are always handed back: the visitor presses them |
| 4 | **Show, don't tell** | Headline ≤ 6 words, body ≤ 1 line; the rest becomes keyword chips, steps, a diagram or motion (§11.1) |
| 5 | **At home in the browser** | The dashboard is a desktop-browser web app; the widget sits on any business's site without borrowing its CSS. Flat surfaces |
| 6 | **Grounded and honest** | Answers come from what you publish, with sources, or "I don't know"; real numbers from the workspace only |
| 7 | **The eye follows the ami** | Question → Ami → target → source (§9) |

---


## 2. Color

### 2.1 Raw palette, light side

| Token | Hex | Use | Rules |
|---|---|---|---|
| `paper` | `#FFFFFF` | Default surface | |
| `canvas` | `#F6F7F4` | Wells, hover, secondary panels | |
| `line` | `#E6E8E3` | Borders, dividers | 1px |
| `line-strong` | `#C9CCC4` | Input borders, keycap edges | |
| `ink` | `#0E0F0C` | Text, primary button, chat bubble, ink chrome | |
| `ink-2` | `#4A4D46` | Secondary text | |
| `ink-3` | `#6C7067` | Captions, disabled text | 5.06:1 on paper, 4.70:1 on canvas (v0.2; was `#73776E`, which failed on canvas) |
| `ami` | `#39D86F` | Mascot, live dot, accent fills | **Fill only. Never text on light** (1.87:1) |
| `ami-deep` | `#0F7A3D` | Links, citations, green text, focus border (light) | Never on dark (3.42:1) |
| `ami-wash` | `#EAFBEF` | Ready chips, tints, focus outline | |
| `sun` | `#FFC83D` | **Target halo only** | Never decorative, never text |
| `alert` / `alert-wash` | `#B3321D` / `#FDECEA` | Errors, Failed status | |

### 2.2 Raw palette, dark side (v0.2)

- Ink family with a faint green-black undertone. Not `#000`, not navy, not charcoal blue.

| Token | Hex | Use |
|---|---|---|
| `night` | `#121410` | Dark ground |
| `night-1` | `#191B16` | Raised surface (cards, panels) |
| `night-2` | `#21241E` | Wells, hover, secondary panels |
| `night-line` | `#2E3229` | Borders, dividers |
| `night-line-strong` | `#474C41` | Input borders, keycap edges (non-text, 2.1:1 is fine for a border with a label) |
| `mist` | `#F1F3EC` | Primary text on dark; inverse fill (primary button on dark) |
| `mist-2` | `#B8BDB0` | Secondary text on dark |
| `mist-3` | `#8D9285` | Captions on dark |
| `ami-tint` | `#6FE598` | Green **text** on dark (links, citations) |
| `ami-night` | `#15301E` | Green wash on dark (Ready chip, focus wash) |
| `alert-tint` / `alert-night` | `#FF8F78` / `#3A1B14` | Error text / error wash on dark |
| `ink-raised` | `#1E201B` | Raised chip on ink chrome |
| `keycap-dark` | `#2A2C27` | Keycap inside a primary button |

### 2.3 Semantic tokens: light vs dark

- Set by `<html data-theme="light|dark">`; with no attribute the OS setting wins (`theme.ts`, key `ami-theme`). Tailwind name in parens.

| Semantic (`--ami-*`) | Light | Dark | Role |
|---|---|---|---|
| `bg` (`bg`) | paper `#FFFFFF` | night `#121410` | Window ground |
| `surface` (`surface`) | paper `#FFFFFF` | night-1 `#191B16` | Cards, panels, widget panel |
| `surface-2` (`surface-2`) | canvas `#F6F7F4` | night-2 `#21241E` | Wells, hover, question strip |
| `border` | line `#E6E8E3` | night-line `#2E3229` | Dividers, card edges |
| `border-strong` | line-strong `#C9CCC4` | night-line-strong `#474C41` | Inputs, keycaps, dashed "new" card |
| `text` | ink `#0E0F0C` | mist `#F1F3EC` | Primary text |
| `text-2` | ink-2 `#4A4D46` | mist-2 `#B8BDB0` | Secondary text, eyebrows |
| `text-3` | ink-3 `#6C7067` | mist-3 `#8D9285` | Captions, timestamps |
| `accent-fill` (`accent`) | ami `#39D86F` | ami `#39D86F` | Fills only |
| `on-accent` | ink | ink | Icon/text on a ami fill |
| `accent-text` | ami-deep `#0F7A3D` | ami-tint `#6FE598` | Links, citations |
| `accent-wash` | ami-wash `#EAFBEF` | ami-night `#15301E` | Ready chip, tints |
| `target` | sun | sun | Halo only |
| `danger` / `danger-wash` | alert / alert-wash | alert-tint / alert-night | Errors |
| `inverse-bg` / `inverse-text` (`inverse`, `inverse-text`) | ink / paper | mist / ink | Primary button, Ami chat bubble |
| `chrome-bg` / `chrome-raised` (`chrome`, `chrome-raised`) | ink / ink-raised | ink / ink-raised | Ink chrome (ink islands, video frames): **dark in both themes** |
| `chrome-text` / `chrome-text-2` | paper / line-strong | mist / mist-2 | Text on ink chrome |
| `focus` / `focus-wash` | ami-deep / ami-wash | ami / ami-night | Focus ring |
| `selection` | ami-wash | `#24502F` | `::selection` |
| `disabled` / `disabled-border` / `disabled-text` | canvas / line / ink-3 | night-2 / night-line / mist-3 | Disabled controls |
| `keycap` / `keycap-border` | paper / line-strong | night-2 / night-line-strong | Keycaps |

Dark-theme notes:
- On dark, the **primary button inverts to `mist` with `ink` text** (17.19:1). Do not make it green.
- Dark halo is two rings: `0 0 0 3px night, 0 0 0 6px sun` (the night gap separates the ring from the element). On always-dark ink chrome or an ink video frame use `--ami-halo-on-dark` (`6px white, 10px sun`).
- Shadows on dark are deeper black (`rgba(0,0,0,.4/.5)`) and do most of their work through the `border` token; every dark card keeps its 1px `border`.

### 2.4 Contrast, measured (WCAG 2.x relative luminance)

- Computed from the hex values in `src/brand/tokens.css`. Target: 4.5:1 for text under 24px, 3:1 for 24px+ and for non-text UI.

**Light**

| Pair | Ratio | Verdict |
|---|---|---|
| text (ink) on bg/surface (paper) | 19.23 | AAA |
| text on surface-2 (canvas) | 17.88 | AAA |
| text-2 (ink-2) on paper | 8.60 | AAA |
| text-2 on canvas | 8.00 | AAA |
| text-3 (ink-3) on paper | 5.06 | AA |
| text-3 on canvas | 4.70 | AA (v0.2 token fix; captions are fine on `surface-2`) |
| accent-text (ami-deep) on paper | 5.42 | AA |
| accent-text on canvas | 5.04 | AA |
| accent-text on accent-wash | 5.05 | AA (Ready chip) |
| danger (alert) on paper | 6.19 | AA |
| danger on danger-wash | 5.42 | AA (Failed chip) |
| on-accent (ink) on ami | 10.28 | AAA (accent icon button) |
| inverse-text (paper) on ink | 19.23 | AAA (primary button, bubble) |
| chrome-text-2 (line-strong) on ink | 11.83 | AAA (hint text on chrome) |
| paper on ink-raised | 16.44 | AAA (chip on chrome) |
| ami on paper | 1.87 | **Never as text** |
| sun on paper | 1.55 | Halo only, so the light halo adds a 1px ink keyline outside the sun ring (`0 0 0 3px sun, 0 0 0 4px ink`) to clear 3:1 for non-text UI. It never carries meaning alone (the ami and the answer do) |

**Dark**

| Pair | Ratio | Verdict |
|---|---|---|
| text (mist) on bg (night) | 16.56 | AAA |
| text on surface (night-1) | 15.52 | AAA |
| text on surface-2 (night-2) | 14.05 | AAA |
| text-2 (mist-2) on night / night-1 / night-2 | 9.66 / 9.05 / 8.19 | AAA |
| text-3 (mist-3) on night / night-1 / night-2 | 5.81 / 5.44 / **4.93** (lowest) | AA |
| accent-text (ami-tint) on night / night-1 / night-2 | 11.77 / 11.03 / 9.98 | AAA |
| accent-text on accent-wash (ami-night) | 9.05 | AAA (Ready chip) |
| ami (fill) on night / night-1 | 9.91 / 9.28 | Live dot and icon fills read clearly |
| danger (alert-tint) on night / night-1 / alert-night | 8.34 / 7.81 / 7.02 | AAA |
| inverse-text (ink) on inverse-bg (mist) | 17.19 | AAA (primary button on dark) |
| chrome-text-2 (mist-2) on ink / ink-raised | 10.02 / 8.57 | AAA |
| text on selection `#24502F` | 8.29 | AAA |
| sun on night / night-2 | 11.98 / 10.17 | Halo is strongly visible on dark |
| ami-deep on night | 3.42 | **Never use ami-deep on dark** |

### 2.5 Color rules

- **The 3% rule.** On any app screen, green covers at most ~3% of pixels (mascot, one live dot, one accent button). Sun appears on exactly one element or not at all.
- No gradients, no glows, no gradient washes, no glassmorphism, no purple, no blue. Where a fade is needed, use a **dither step** (§6), never a gradient.
- Dark surfaces in the light theme are `ink` only: chat bubble, primary button, ink islands (`tone="ink"`), icon tile.
- Colors that must be told apart also differ in lightness (Ready vs Failed chips differ in hue **and** carry a word).

---

## 3. Typography

- All fonts are self-hosted via fontsource in `src/brand/index.css`. Never a CDN; never Inter, Roboto, Arial or system-ui as the visible face.

| Style | Tailwind | Font | Size/line | Weight | Tracking | Use |
|---|---|---|---|---|---|---|
| Hero | `text-hero font-display` | Bricolage Grotesque | 84/82 | 800 | -0.035em | Marketing hero, video title card |
| Display | `text-display font-display` | Bricolage Grotesque | 64/64 | 800 | -0.035em | Welcome tour slide title, slides. **Never on dashboard screens** |
| H1 | `text-h1 font-display` | Bricolage Grotesque | 36/40 | 700 | -0.02em | Page titles. **The biggest headline in the app** |
| H2 | `text-h2 font-display` | Bricolage Grotesque | 24/30 | 700 | 0 | Section titles, empty-state titles |
| Title | `text-title font-display` | Bricolage Grotesque | 20/26 | 700 | 0 | Card titles (agent, knowledge base) |
| Row | `text-row` | Geist | 15/20 | 600 | 0 | List-row names, inline error titles |
| Body | `text-body` | Geist | 16/24 | 400 | 0 | Settings, descriptions (one line) |
| Answer | `text-answer` | Geist | 16/1.55 | 400 | 0 | Ami's answer text |
| Label | `text-label` | Geist | 14/20 | 500 | 0 | Buttons, tabs, chips |
| Eyebrow | `eyebrow` | Geist | 13/16 | 600 | 0.08em UPPERCASE | Section labels in `text-2` |
| Caption | `text-caption text-text-3` | Geist | 12/16 | 400 | 0 | Sources, timestamps |
| Keys | `text-keys font-mono nums` | Geist Mono | 13/16 | 500 | 0 | Keys, IDs, install snippet, step numbers, real counts and timestamps |
| Pixel | `text-pixel font-pixel` | Silkscreen | 22/24 | 400 | 0 | Mascot badge ("Gets mo na."), video stamps |

- Headings left-aligned. Centered only on the video title card and the single-line app-icon lockup.
- Display weights (800) only at 36px and up. Body never bolder than 600.
- **Silkscreen is a seasoning:** max once per screen, ≤ 4 words, beside the mascot or a pixel element.
- Numbers that update use `font-mono nums`. Answers max `max-w-answer`; copy columns `max-w-copy`.
- No arbitrary values: no `text-[…]`, `rounded-[…]`, `w-[…]`, `max-w-[…]`, `z-[…]` in components.

---

## 4. Spacing, radius, elevation, viewports, layers

| Token | Values |
|---|---|
| Spacing (4px base) | 4, 8, 12, 16, 24, 32, 48, 64 (`--ami-space-1..8`, Tailwind `1, 2, 3, 4, 6, 8, 12, 16`) |
| Rhythm | Inside a component 8–16 · between components 24 · between sections 48 · gutter 32 (app), 64 (marketing) |
| Radius | `rounded-input` 8 · `keycap` 7 · `window` 10 (mock browser or app frames in scenes) · `button` 14 · `bubble` 18 (tail 4) · `panel` 20 · `icon` 22 at 96 · `pill`. Nested: inner = outer − padding |
| Elevation | 0 = 1px `border` · 1 = `shadow-card` · 2 = `shadow-overlay`. Nothing higher. Dark keeps the 1px border |
| Targets | ≥ 44px (`hit`) |

### 4.1 Viewports

| Surface | Design at | Min | Rule |
|---|---|---|---|
| Dashboard (`AppShell`) | ~1280 wide, desktop browser | ~900 wide | Fixed sidebar; content scrolls, nav does not. **No `lg:`/`xl:` breakpoints in dashboard screens**: the dashboard targets one desktop width range, so breakpoints would only add layouts nobody tests. Still true for v0.5 |
| Sign-in / sign-up, welcome tour | Same | — | 12-col split (text + visual). These two may use `md:` only, to drop the visual column on narrow windows. The welcome tour is the only app surface allowed `text-display` |
| Agent studio | Full height of the viewport | ~900 wide | Two panes: Design with Ami (2 of 5 cols) + agent configuration (3 of 5, `max-w-2xl` column) |
| Widget (on the business's site) | Panel `min(400px, 100vw − 32px)`, max 700 tall | Any site width | Docked bottom-right above a 56px launcher; Ami's pointer and the sun ring sit on the host page, beside the control, never on it |
| Marketing | 1440 | 360 | Breakpoints allowed, 64px gutter |
| Video | 1920×1080, 1080×1920 | — | `docs/brand/video.md` |

### 4.2 Z-index scale

| Token | Layer |
|---|---|
| `z-base` | Page content |
| `z-raised` | Hovered or dragged cards |
| `z-sticky` | Sticky page headers |
| `z-scrim` | Dialog backdrop (flat `ink` at low opacity, no blur) |
| `z-dialog` | `Dialog` |
| `z-toast` | `Toast` |
| `z-overlay` | Ami and the halo above page content (welcome scenes, explainers) |

Never `z-[…]` or raw numbers in the dashboard. The widget lives in its own shadow root on someone else's page and sets its own top-level stacking there.

---


## 5. Motion system

| | |
|---|---|
| Code | `src/brand/motion.ts` (GSAP) mirrors the CSS tokens; helper values there win |
| Character | Quick and calm. UI gets out of the way; only the ami has personality (landing hop, stepped frames) |
| Order | Ami → halo → words → sources |

### 5.1 Durations and eases

| Token | CSS | GSAP (`DUR`, `EASE`) | Use |
|---|---|---|---|
| instant | 80ms | `DUR.instant` | Press feedback, reduced-motion crossfade |
| fast | 140ms | `DUR.fast` | Hover, chip state, halo draw (default transition) |
| base | 220ms | `DUR.base` | Panel enter, card enter, tab switch |
| slow | 360ms | `DUR.slow` | Answer card or widget panel enter, page transition |
| pointer | 520ms | `DUR.pointer` | Ami flight to a target |
| ease-out | `cubic-bezier(.2,.8,.2,1)` | `EASE.out` = `power3.out` | Anything entering |
| ease-in-out | `cubic-bezier(.65,0,.35,1)` | `EASE.inOut` = `power2.inOut` | Moves between two places, panels sliding |
| ease-point | `cubic-bezier(.34,1.32,.64,1)` | `EASE.point` = `back.out(1.6)` | Ami landing only (GSAP `flyTo`). Not exposed as a Tailwind utility, so it cannot land on UI |
| ease-step | `steps(2, jump-none)` | `EASE.step` = `steps(2)` | Sprite frame swaps, pixel trail fades |

Exits are faster than entrances (use the next shorter duration, `ease-in-out`). Never animate width/height/top/left on UI; use `transform` and `opacity`.
### 5.2 The ami flight path (pointing)

- Applies to Ami pointing at a control: on the visitor's page (widget pointer, `widget/src/pointer.ts`, which keeps its own values; code wins) and in the welcome scenes and explainers.

| Step | Rule |
|---|---|
| Takeoff | Pose from `MOMENT_POSE` (`pointPoseFor()` for right / down-right), flip toward the target with a frame swap, never a mirror tween |
| Landing spot | `placeBeside()`: hand tip just outside the target's side (8px default on a live page; 12px / `gap-3` in static layouts). On a live page it flips to the other side when there is no room. Never covers the target or the caret |
| Flight | `flyTo(el, rect, opts)`: one shallow arc, `DUR.pointer`, then a small landing hop (the only bounce in the product) |
| Pixel snap | x/y snapped to whole pixels (`snap` = sprite scale for a pixel feel); scale stays an integer |
| Trail (optional) | 3–4 `ami` squares along the path, each fading in 2 steps over 220ms. No blur, no smears |
| Long flights | `MOMENT_POSE.moving` (walk frames) during the arc |

### 5.3 Halo pulse

- Draw: target gets `target-halo`; ring spread animates 0 → 3px over 140ms `ease-out`, no overshoot, plus the 1px ink keyline in light (dark: 0 → 6px including the night gap).
- Pulse: **two** soft pulses, spread 3 → 6 → 3px, 360ms each, `ease-in-out`. Then it holds still until the user acts or dismisses. Never an infinite pulse, never a glow or blur.
- One halo at a time. Moving to the next step removes the old halo (80ms fade) before the ami takes off.

### 5.4 Entrance choreography

| t (ms) | What (always ami → target → words → source) |
|---|---|
| 0 | Ami lands (end of flight) |
| 0–140 | Halo draws |
| 80–440 | Answer (widget card or explainer card) enters: opacity 0 → 1, translateY 8px → 0, 360ms `ease-out` |
| 200+ | Answer text appears whole or by sentence (no per-letter typewriter) |
| after text | Source chips fade in, 140ms, 40ms stagger |

- Screens: `pageIn` / `staggerIn` (§5.6). Mascot enters with a 2-frame step pop (`steps(2)`), not a smooth scale.
- Sprite loops (`speakLoop`, `thinkingLoop`, `idleLoop`, `frameLoop`) follow the moment (§10 States). **Never animate the mascot while the user is typing.**

### 5.5 Reduced motion

- Trigger: `prefersReducedMotion()` (CSS already clamps durations to 1ms); every helper checks it.
- Ami **teleports** to the landing spot (80ms crossfade), no arc, no trail.
- Halo draws at full size, no pulse.
- Panels crossfade (80ms opacity only), no translate.
- Sprite frame swaps for speaking/thinking stay (they are state, not decoration) but at half rate.

### 5.6 Page transitions

| Change | Helper | Motion |
|---|---|---|
| Route mount | `pageIn(el)` | Rise 8px + fade, 220ms `EASE.out` |
| Welcome tour slide | `stepIn(el, dir)` | Short slide in the step direction (`1` forward, `-1` back) + fade |
| Nav switch | crossfade | Opacity only, no slide, no stagger |
| Lists, cards | `staggerIn(els)` | 40ms stagger, max 4 items |
| Reduced motion | all of the above | 80ms opacity only |

---


## 6. Imagery and texture

| Is | Is not |
|---|---|
| Paper and pixels, the ami's habitat (footprints, pothos canopy, pointer field, banig weave) | Stock photography, 3D blobs, abstract AI swirls |
| Real UI on solid cards | Texture behind body text, inputs, the widget or the halo |
| One pixel creature | A second mascot, an image-model redraw |

### 6.0 Textured sections (v0.3)

- Use: `<Surface texture="footprints" intensity="subtle|standard|bold" tone="canvas|paper|green|ink">` from `./components/ui`. CSS `src/brand/surfaces.css` (generated). Meanings, contrast and do/don't: **`docs/brand/textures.md`**.
- Light hero: **`footprints` + a `canopy-corner` branch**, or an ink hero.
- One texture per section; alternate loud and quiet; at most one `bold` per page.
- **Light mode taste rule:** prefer `footprints`, `canopy*`, `pointer`, `how`, `footer`. `lamellae`, `skin`, `weave` and the `dither-*` fields read as grey noise on light grounds: use them only as narrow bands (96–200px) or in `tone="ink"` / dark. The `hero` ghost-ami plate reads as a grey checkerboard on light: use `canopy-corner` + `footprints` for a light hero, or put the hero in ink.
- `tone="ink"` makes a dark island in either theme (tokens re-scope inside it).
- Headings, `text`, `text-2` straight on texture; captions (`text-3`), links and body copy over two lines go on a content card.

### 6.1 Texture set (`public/brand/textures/`, `public/brand/plates/`)

| | |
|---|---|
| Code | `src/brand/textures.ts`: `TEXTURES`, `PLATES`, `textureStyle`, `plateStyle`, `injectTextureStyles()` (called once in `main.tsx`; classes `.ami-tex-<id>`, `.ami-tex--light/--dark`, `.ami-tex-layer`) |
| Files | SVG per texture, light (ink) and dark (mist), colors baked to tokens |
| Preview, regenerate | `scripts/brand/preview.html`; `node scripts/brand/generate.mjs .` |

v1 texture IDs (still supported; prefer the v0.3 `Surface` set in §6.0):

| ID | What it is | Where |
|---|---|---|
| `grid-cell` | Pixel-cell grid, one tile = the 22×27 sprite canvas at 8px/cell | Welcome tour, empty states, title cards. Says "pixel world" quietly. |
| `dither-lo` | Flat 2/16 Bayer dither, 4px cells | Wells and side panels, instead of a grey fill |
| `dither-mid` | Flat 4/16 Bayer dither | Hero blocks, video lower thirds |
| `dither-fade` | Stepped dither band 0 → 8/16, 288px tall | **The no-gradient fade**: section bottoms, footers, video ground |
| `grain` | Paper grain, ~6% noise | Large flat marketing / slide / video surfaces only. Never in the dashboard or the widget. |
| `scales` | Pixel hex lattice with a few green-wash scales | Brand moments: about page, social, splash |
| `crosshair` | 2px dots every 24px, crosshair every 96px | Pointing explainers, welcome scenes, the demo video (says "the right spot on the page") |
| `watermark-solid` | Flat ami silhouette | Huge, cropped by an edge, behind empty space |
| `watermark-dither` | Dithered ami silhouette | Title cards, splash, empty states |

Plates (1920×1080, with a `titleSafe` rect in `PLATES`): `point` (full-color Ami at 16× pointing at a target chip with the sun halo: video opener, README hero), `watermark` (chapter/section card), `headmark` (end card / app-icon reveal).

**Scanline-free:** no CRT scanlines, no VHS noise, no chromatic aberration. The pixel style is "clean sprite", not "retro arcade".

Usage rules:
- **One texture per surface.** Never stack, never tint.
- Never behind body text denser than a caption, never behind inputs, tables, the install snippet or the pointed-at control.
- Integer `background-size` multiples only; pixel textures keep `image-rendering: pixelated` (the helpers set it).
- In the app: sign-in, the welcome tour and empty states use `standard` or `subtle`; working screens (agent studio, knowledge, deployments, executions, usage, settings) stay flat or `subtle`; the widget is never textured.
- Sun yellow appears only inside `plate-point`, because there it *is* the target halo.

```tsx
<Surface texture="pointer" intensity="subtle" className="rounded-panel">…</Surface>
<Surface texture="dither-fade" mode="dark">…</Surface> {/* forced dark, for video */}
```

### 6.2 Generated imagery

- Prompts: `docs/brand/image-prompts.md`.
- Flat, ink + paper (or night + mist), with green only on the ami and yellow only on a target ring.
- Real-feeling screens of real web apps (a booking form, an account page, a help center) beat abstract concepts. Show the Filipino context through **content** (an LGU permit page, a barangay clearance request, a clinic booking form), not through stock "diverse team smiling at a computer".
- The mascot is never re-drawn by an image model. Composite the real sprite (`sprites.ts`) on top.
- No people with glowing screens, no brains, no circuit boards, no holograms, no robots.

### 6.3 Screenshots of the product

- Real browser captures at 1× or 2× DPR: the dashboard, or a business's site with the widget open. `shadow-overlay` under them on marketing.
- Crop to the moment: ami + halo + widget panel (or the dashboard section being explained) in frame.

---

## 7. Iconography

| Rule | Detail |
|---|---|
| Source | `Icon`, `ICON_PROPS`, `ICON_SIZE`, `DOC_ICON`, `docIcon(name)`, `STATUS_ICON` from `src/brand/icons.ts`; never an icon package in a component |
| Set | pixelarticons (MIT, 24 grid) for generic actions + hand-drawn maps for Ami's own concepts (agent, target, source, knowledge base, document types, statuses...) |
| One per concept | No concept borrows another's icon. In-flight keys: `switchAgent`, `chevronDown`, `back`, `search`, `info`, `drop` |
| Grid | 24 × 24 units, 2-unit strokes, notched corners, 2×2 diagonal steps, `crispEdges`, `currentColor` |
| Sizes | 24 in the UI; 48 (`ICON_SIZE.x2`) for empty states and docs. Multiples of 24 only |
| Treatment | Only where it adds meaning (action, status, file type, source). None beside headings, none on every nav row, never in a tinted circle or tile. Color with text tokens, `gap-2` to the label |
| Processing | 8 squares lit in turn (`ami-icon-spin`, `steps()`), static under reduced motion |
| Banned | Sparkles, wand, stars, robot, brain, cpu as decoration, zap, rocket, cursor or hand pointers, cloud, upload, any smooth line-icon package |

Full map and drawing rules: **`docs/brand/icons.md`**; contact sheet `docs/brand/icons-sheet.png`.

---

## 8. Components

- **The component is the spec.** Read its Props interface in `src/components/ui/`; this table says what each is for. *(in-flight)* = being added now.

### 8.1 Frame and content

| Component | Use |
|---|---|
| `AppShell` | Dashboard frame: sidebar nav (Overview, Agents, Model providers, Knowledge, Website deployments, Executions, Usage, Workspace settings) with the workspace switcher and account in its footer + content, 32px gutter |
| `NavLink` *(in-flight)* | Nav row. Active = `AmiDot` after the label + `bg-surface`; no side stripe, no icon per row |
| `Wordmark` *(in-flight)* | Head mark + "Ami" lockup (§10.1) |
| `PageHeader` *(in-flight)* | `text-h1` title ≤ 6 words + one primary action |
| `Surface` | Textured section (`texture`, `intensity`, `tone`) |
| `Panel` | Solid content card (`eyebrow`, `title`, `actions`, `elevation`, `tone="well"`) |
| `Tabs` *(in-flight)* | Label weight, 2px `text` underline when active, arrow keys |

### 8.2 Controls

| Component | Use |
|---|---|
| `Button` | `primary` (solid `inverse`), `secondary` (2px `text` border), `ghost` (underlined); `sm` 44 / `md` 48 / `lg` 52; optional `icon`, `keycap` |
| `IconButton` | 48 (44 dense); `accent` = ami fill, the single main action only; `label` required |
| `Keycap` | A key named in help text (`Enter`, `Esc`); `tone` default / inverse / chrome. There is no global shortcut on the web |
| `TextField` | h44, radius 8, visible label, helper or error caption; `multiline` (instructions, text sources) |
| `Toggle`, `Checkbox` | Native input + label, `accent-color: var(--ami-focus)` (allowed website actions, agent access) |
| `SegmentedControl` | 2–4 exclusive options (theme, source type, approval mode) |
| `Select` | Longer lists (agent, model, connection, category); `Icon.chevronDown` |
| `Tooltip` *(in-flight)* | Supplementary only; never the only label |

### 8.3 Status and feedback

| Component | Use |
|---|---|
| `StatusChip` | Processing (`surface-2`, `Icon.processing`) · Ready (`accent-wash`) · Failed + reason (`danger-wash`). Knowledge versions also show Private / Published |
| `CitationChip` | `Icon.source` 24, 1.5px `accent-text` border: `Pricing guide · p. 4`. Every grounded answer has one |
| `AmiDot`, `Tag` | Live dot, small tags (role, category, "Active for business") |
| `Kw` | Keyword chip: `bg-accent-wash text-accent-text` pill. Max 3 per block (also for code names like `data-user-id`) |
| `Steps` *(in-flight)* | Numbered 1 → 2 → 3 visual; replaces explanatory paragraphs |
| `Notice` | Inline info or warning in the flow, `Icon.info` ("Publish only what every website visitor may see.") |
| `ErrorNotice` | Failure + fix + "Try again", Ami `failed` (confused) at 3×, no halo |
| `EmptyState` | Ami 6× pointing at the primary action, which wears the halo |
| `Dialog` *(in-flight)* | Confirm destructive actions; traps focus, Esc closes, returns focus |
| `Toast` + `useToast` *(in-flight)* | Brief confirmation, `role="status"`, never focused |

### 8.4 Domain

| Component | Use |
|---|---|
| `AgentCard`, `NewAgentCard` | Name in `text-title`, one line, tags; new = dashed `border-strong` |
| `StepSquares` | Pixel progress squares, one per welcome-tour slide; not a bar or dots |
| `ChatBubble` | `from="ami"` (inverse, tail toward the mascot) or `"user"`: agent studio's Design with Ami chat |
| `TargetHalo` | Wraps the one target (e.g. the next Get started step on Overview); `onDark` on chrome or ink frames |
| `Wordmark` | Head mark + "Ami" on sign-in, the welcome tour and the sidebar |

### 8.5 Desktop-era components (do not use)

- Still in `src/components/ui/` from the desktop app; no web screen uses them, and several still default to desktop copy ("on this Mac", "Offline", speech): `SessionBar`, `Composer` (Hold to talk, Screen Help), `useHoldToTalk`, `HOTKEY` / `formatKeys`, `VoicePicker`, `Slider` (speaking speed), `OnboardingStep` + `MockToggle` (OS permissions), `OfflineBadge`, `ProofLine`, `Stat` (reads `MEASURED`), `AnswerCard` (Offline chip and latency in its header), `DropZone` / `ImportProgress`, `KnowledgeBaseRow`. Don't build new screens on them; update or replace them first.

### 8.6 Widget (on the business's website)

- Built from `widget/src/` (`pilot-widget.ts`, `pilot-styles.ts`, `pointer.ts`), served as `ami.js`, mounted in a shadow root. Flat and self-contained: Ami's token values inlined, never the host's CSS or fonts. Follows light and dark.
- **Launcher:** 56px tile bottom-right with the sprite. **Panel:** above it, `min(400px, 100vw − 32px)`, radius and `shadow-overlay`; header, conversation log (`aria-live="polite"`), status line, composer.
- **Start:** a consent card ("Your guide to this website") says plainly what is used: published knowledge and a redacted view of the current page, sent to the business's configured AI provider. The visitor picks "Guide me — I perform the steps" or "Do it for me — I approve changes", ticks the consent, then "Start assistant".
- **Answer:** text plus "Answer sources" from published knowledge (or a quote of the page). No source → say so.
- **Pointer:** Ami 3× beside the control and one sun ring around it, on the host page, following it on scroll; never covers it. `aria-hidden`: the answer names the control in words.
- **Approval card** ("Approval needed", accent left border): what will change, the new value, "Exact action details"; "Approve action" (primary) / "Reject action".
- **Final step card** ("Your final step", ink left border): critical controls (delete, send, pay, invite, cancel) are handed back; Ami points at the control and the visitor presses it.
- Never handles passwords, card numbers, government IDs or one-time codes. Works only on the deployment's allowed origins.

---

## 9. Layout recipes

| Spine (every composition) | |
|---|---|
| 1. Ask | The question or headline (≤ 6 words) |
| 2. Ami | The sprite, facing the next thing |
| 3. Target | The one element with the sun halo (no target → the primary action) |
| 4. Source | Source chip, or the caption that says where it comes from |

Snippets for every recipe: `.claude/skills/ami-brand/references/recipes.md`. The ami never sits in a corner facing out and never floats with nothing to point at.

### 9.1 Dashboard screen

| Part | Rule |
|---|---|
| Frame | `AppShell` in a desktop browser (~1280 wide, min ~900), sidebar nav, workspace switcher + account in the footer |
| Header | `PageHeader`: `text-h1` ≤ 6 words, optional one-line `hint`, one primary |
| Body | `Surface` (flat or `subtle` on working screens) → `Panel` cards, `max-w-copy` columns |
| Read-only members | Same screens, edit controls hidden or disabled; never a different layout |

### 9.2 Sign-in, sign-up and the welcome tour

**Auth** (`/sign-in`, `/sign-up`, `/verify-email`, `/forgot-password`, `/reset-password`): 12 cols, form 7 + visual 5 on `footprints`; `Wordmark`, `text-h1` title, one primary; the visual column shows Ami 5× pointing into the form. Below `md:` the visual column drops. Errors are an inline `ErrorNotice` ("That email and password don't match." + what to do).

**Welcome tour** (first run, six slides, `src/web/screens/welcome/slides.ts`): `Surface texture="pointer" intensity="subtle"`, `StepSquares`, theme `SegmentedControl`.

```
┌──────────────────────────────────────────────────────────┐
│ [Wordmark]   ▪▪▫▫▫▫ (StepSquares)        Light Dark System│  32 gutter
│                                                          │
│  EYEBROW                  ┌── scene (7 cols) ─────────┐ │
│  The last click            │ mock site · ami 8× ──▶    │ │
│  is yours. (display, ≤6w)  │ [Send] (sun halo, handed  │ │
│  One line of body.         │  back to the visitor)     │ │
│  [ Next ]                  └───────────────────────────┘ │
└──────────────────────────────────────────────────────────┘
```

| Slide | Eyebrow | Scene |
|---|---|---|
| 1 | Welcome | A mock business site with Ami waving; "Show me how" |
| 2 | Answers | A visitor asks; Ami answers and points at the button |
| 3 | Actions | Ami fills and clicks; the final "Send" wears the halo and is the visitor's to press |
| 4 | Knowledge | Documents and help pages → published, cited |
| 5 | Setup | Four steps: connect a model → give the agent a purpose → add knowledge → install the widget; "Create my workspace" |
| 6 | Last step | Name the workspace (form 6 + visual 6); Ami celebrates when it is created |

- Text 5 cols, scene 7 cols; H1 takes focus on every slide change; `stepIn(el, dir)`. One primary per slide. Ami 8× (5× in narrow scenes).

### 9.3 Overview

| Part | Rule |
|---|---|
| Header | `PageHeader` with eyebrow "Your workspace" |
| Get started | `Surface footprints subtle` → `Panel` "Get started": the four setup steps as numbered rows (mono `01`–`04`, `Icon.ready` when done, `AmiDot` on the next one), mono "n of 4 configured". Ami 3× pointing at "Continue setup", the one halo |
| Activity | "Recent work": recent executions as calm rows, "All executions" |

### 9.4 Agents and agent studio

| Part | Rule |
|---|---|
| List | `PageHeader` "Your agents"; one `Panel` row per agent with `Tag`s and status; empty → `Surface footprints subtle` + `EmptyState` "Tell Ami what your visitors need." → "Design an agent with Ami" |
| Studio frame | Full height, 5 cols: **Design with Ami** (2 cols, `surface-2`) + agent configuration (3 cols, `max-w-2xl`) |
| Design with Ami | `ChatBubble`s; Ami 3× waving on the empty state, head mark beside each reply; example requests as plain buttons; "Drafting your agent…" with Ami thinking 2×; quick-change pills; caption "Each request is a metered model call." No model connection → `Notice` + "Connect a model provider" |
| Configuration | `Panel` sections 24px apart: Brief (name, description, instructions, communication style) · On your website (allowed actions: fill ordinary fields, click page controls, move between pages; "When visitors approve": "Every action" / "Only changes") · Models (connection, model, limits) · Session limits. Fields Ami just changed get a brief highlight. Nothing is saved until Save |

### 9.5 Model providers

| Part | Rule |
|---|---|
| Header | "Model providers", hint "Choose who powers your agents. Keys never reach visitors." |
| Empty | "Choose your first provider": OpenAI or Anthropic, "Connect provider" |
| Form | Provider, name, the business's API key; the key is validated, stored server-side and never read back (only a hint is shown) |
| Rows | One `Panel` per connection: Active chip or Revoked tag, provider, "Business API key", mono key hint; test connection, list models, revoke (confirm) |
| Failure | `ErrorNotice` "The provider didn't accept this connection." + the provider's reason |

### 9.6 Knowledge and the knowledge inspector

| Part | Rule |
|---|---|
| Page | `PageHeader` "Business knowledge"; choose a base, then its sources as rows (`docIcon`, title, kind · category, status chip); empty → "A place for what your business knows." / "Start with one useful source." |
| Add a source | `Dialog` "Add a source": `SegmentedControl` Upload document / Website URL / Write text; category (Domain, Interface, Procedural). Caption: "It stays private until you publish it." |
| Inspector | `Panel` eyebrow "Source", title = source; `Notice` "Publish only what every website visitor may see. New versions stay private."; **Versions** list: "Version n", status (Queued, Reading, Ready, Failed + reason, Cancelled), "Active for business" tag, Private / Published chip, mono caption (date · passages · file · size); actions Download original · Publish vN (confirm "Publish for all website visitors?") · Unpublish · Replace content · Remove source |
| Access and testing | Panel "Choose who can use it": agents as `Checkbox`es; retrieval test with results as source chips |
| Reading | Ami reading on the row while a version is processed; polls on its own; never a progress shimmer |

### 9.7 Website deployments and install

| Part | Rule |
|---|---|
| List | `PageHeader` "Website deployments"; empty → `EmptyState` → "New deployment" (or "Create an agent first") |
| New | `Dialog` "New deployment": name, agent, allowed origins (exact, 1–10); body "Visitors only get knowledge you have published." |
| Tabs | `Tabs`: Users and limits · App map · Install |
| Install | Numbered steps: 1 "Copy your installation snippet" (mono code block + "Copy snippet") → 2 paste it on the site → 3 open an allowed origin. The snippet is the one place for raw code on a dashboard screen |
| App map | Learned screens and controls with risk tiers: Routine · Needs approval · You press it |

### 9.7a Executions

| Part | Rule |
|---|---|
| List | `PageHeader` "Execution history", hint "Each request, from the first question to the verified result."; filter `Select`; empty → `EmptyState` "Your first conversation starts here." → "Install on your website" |
| Details | `Panel` eyebrow "Execution details", status title, "Close details"; "Visitor asked" + summary; mono caption (model calls · input tokens · started); **Approval requests** ("Visitor approval · approved" or "Approved by policy (routine step)"); **Steps** (mono number, name, risk chip, "handed back", "Verified"); **Execution events** as a timeline (mono time + event); **Retrieved sources** as chips. Live ones update on their own |

### 9.7b Usage and workspace settings

| Screen | Rule |
|---|---|
| Usage | Real counts from the workspace's records (model calls, tokens); cost only as an estimate when prices are configured; empty → "No model activity yet." |
| Workspace settings | Eyebrow "Workspace"; name and ownership details in a `dl`; owners rename; one save action |

### 9.7c Widget panel and on-page pointer

```
 visitor's page                                  ┌ widget panel (≤ 400) ─────┐
                                                 │ Ami                       │
      [ami 3×] ──▶ [ Book appointment ]          │ Q: Paano mag-book?        │
                     (sun ring)                  │ Click Book appointment,   │
                                                 │ then pick a date.         │
                                                 │ [Clinic FAQ · Booking]    │
                                                 │ ┃ Approval needed  …      │
                                                 │ [Approve action] Reject   │
                                                 └───────────────────────────┘
                                                                     [launcher]
```

| State | Ami | Ring | Panel |
|---|---|---|---|
| Answer | Pointing 3× beside the named control | On that control | Answer → "Answer sources" |
| Approval | Pointing at the field or control | On it | Approval card: what changes, new value, "Exact action details", "Approve action" / "Reject action" |
| Final step | Pointing at the critical control | On it | "Your final step": the visitor presses it; Ami never does |
| Not found / no source | Hidden | None | Says so plainly; never invents a source |

Action first, reason second, source last. The ring is never the only signal: the answer names the control.

### 9.8 Dialog, toast, notice

| Need | Component |
|---|---|
| Destructive confirm | `Dialog`: title ≤ 6 words, one-line body, primary names the action |
| Quick confirmation | `const t = useToast()` → `t.show(…)` + `<Toast {...t.props} />` |
| Inline info / warning | `Notice` |
| Failure with a fix | `ErrorNotice` (confused Ami, "Try again", no halo) |

### 9.9 Empty, error, loading by screen

- Loading is Ami's moment (`thinking` or `processing` pose + its line). Never a shimmer, skeleton or spinner block.

| Screen | Loading | Empty | Error |
|---|---|---|---|
| Any dashboard screen | `Loading`: `thinking` 3× + one line (only if > 300ms) | — | `ErrorNotice` "{Thing} could not be loaded." + Try again |
| Agents | `thinking` 3× | `EmptyState` "Tell Ami what your visitors need." → "Design an agent with Ami" | `ErrorNotice` |
| Agent studio | `thinking` 2× + "Drafting your agent…" | Ami waving + example requests | `ErrorNotice` "The agent wasn't saved."; no connection → `Notice` |
| Model providers | `thinking` 3× | "Choose your first provider" | `ErrorNotice` with the provider's reason |
| Knowledge | Reading chip on the version; Ami reading | "A place for what your business knows." → "Create knowledge base"; "Start with one useful source." | Version Failed + reason; Retry |
| Deployments | `thinking` 3× | `EmptyState` → "New deployment" | `ErrorNotice` |
| Executions | "Opening this execution…" | "Your first conversation starts here." → "Install on your website" | `ErrorNotice` |
| Usage | `thinking` 3× | "No model activity yet." | `ErrorNotice` |
| Widget | Status line ("Working on your request", "Checking the result") | Consent card | "Could not complete this request"; no source → says so |

### 9.10 Empty and error states

| | Empty | Error |
|---|---|---|
| Place | Left-aligned, top third of the pane | Inline block, never full-screen |
| Ami | `EmptyState`: 6×, pointing at the primary action | `ErrorNotice`: `failed` (confused) 3× |
| Halo | On the primary action | **None anywhere on screen** |
| Copy | What's missing (H2) → one line why → primary → caption | What happened → what to do → "Try again". Never "Oops" |

### 9.11 Marketing hero (1440), video, slides

| Surface | Recipe |
|---|---|
| Hero | `Surface texture="footprints"` + `canopy-corner` branch (or an ink hero). Left 7 cols: `text-hero` ≤ 6 words, subline ≤ 2 lines, primary ("Create my workspace" or sign up), the trust line "Answers come from what you publish." as a caption. Right 5 cols: real capture of a business's site, halo on one control, ami 12× beside it, the widget panel overlapping the bottom edge by 48px |
| Below hero | One worked example per feature, text + screenshot rows alternating. `Kw` chips and `Steps`, no paragraphs, no card grids |
| Transitions | `dither-fade` band, never a gradient |
| Video title (1920×1080) | `night` + dark texture or `plateStyle("point", "dark")`; ami 16× left third facing right; title Bricolage 800 120–144px ≤ 2 lines; "Gets mo na." Silkscreen 32px in `ami-tint`. `docs/brand/video.md` |
| Slides | 16:9, one idea, title ≤ 6 words, real screenshots, real numbers only, one ami pointing at the key element |

---


## 10. Mascot: Ami (pixel sprite)

| | |
|---|---|
| Name | **Ami**: "ami" + "gets it". Same name as the product. On the web it lives in the dashboard (setup) and on the business's site (the widget launcher and pointer) |
| Form | 2D pixel sprite, 22 × 27 cells, standing, pointing up-right |
| Code | `src/brand/mascot/`: `<AmiSprite pose scale flip label palette />`, `<AmiHeadMark size tile="ink\|paper" />`, `buildPose`, `buildHeadMark`, `handTip`, `pointPoseFor`, `POSE_CYCLES`, `validateSprites()` |
| Poses | Chosen by moment: `MOMENT_POSE[moment]` (§10 Poses); never typed by hand |

### Palette

| Key | Hex | Token | Meaning |
|---|---|---|---|
| `.` | transparent | | Empty |
| `K` | `#0E0F0C` | `--ami-sprite-outline` | Ink outline |
| `G` | `#39D86F` | `--ami-sprite-body` | Body |
| `L` | `#9BF2B6` | `--ami-sprite-highlight` | Highlight |
| `B` | `#D6F8E0` | `--ami-sprite-belly` | Belly |
| `W` | `#FFFFFF` | `--ami-sprite-eye` | Eye white |
| `P` | `#FF9DB0` | `--ami-sprite-cheek` | Cheek |
| `D` | `#0E5E2E` | `--ami-sprite-mouth` | Open mouth (speaking) |

- On dark grounds the ink outline merges with `night`; the body still reads at 9.9:1. At 1–3× on dark, seat the sprite on a `surface-2` well.
- Never recolor the body (the `palette` prop is for special plates, not themes).

### Poses and moments (v0.3)

- 31 poses (wave, listening, reading, success, confused, sleeping, offline, cling, clingSide, pointRight, pointDownRight, walk, celebrate, plus blink frames).
- Surfaces never pick a pose by hand: `MOMENT_POSE[moment]` (`src/brand/mascot/moments.ts`); `T.moments[moment]` is the word beside it; `pointPoseFor()` picks the pointing direction.
- Offline, confused and listening carry small props: 3× or larger.
- Frames, timing and scale notes: **`docs/brand/mascot-poses.md`**.

### Sprite map (pointing, faces right)

- Source: `src/brand/mascot/sprites.ts`. Rows 14 and 24 changed in v0.3 (outline closed; `validateSprites()` checks it).

```
......KKKK..KKKK......
.....KWWWWKKWWWWK.....
.....KWKKWKKWKKWK.....
.....KWKKWKKWKKWK.....
....KGWWWWGGWWWWGK....
...KGGGGGGGGGGGGGGK...
...KGLGGGGGGGGGGPGK...
...KGGKGGGGGGGGKGGK...
...KGGGKKKKKKKKGGGK...
....KGGGGGGGGGGGGK..KK
.....KKGGGGGGGGKK..KGK
......KGGGGGGGGK..KGK.
......KGBBBBGGGK.KGK..
......KGBBBBGGGGKGK...
.....KGGBBBBGGGGKK....
....KGKGBBBBGGGK......
...KGK.KGBBBBGGK......
..KGGK.KGBBBBGGK......
..KKK..KGBBBBGGK......
.......KGGBBBGGK......
.KK....KGGGGGGGK......
KGK...KGGGGGGGGGK.....
KGK..KGGGGGGGGGGK.....
KGGKKGGGGGGGGGGK......
.KKKKKKGGKKKKGGK......
......KGGGK.KGGGK.....
......KKKKK.KKKKK.....
```

### Pose overrides (replace rows by 0-based index)

- **Thinking** (eyes up-left, flat mouth): row 2 → `.....KKKWWKKKKWWK.....`, row 3 → `.....KWWWWKKWWWWK.....`, row 7 → `...KGGGGGGGGGGGGGGK...`, row 8 → `...KGGGGKKKKKGGGGGK...`
- **Speaking** (open mouth): row 8 → `...KGGGKDDDDDDKGGGK...`, row 9 → `....KGGGKKKKKKGGGK..KK`
- **Facing left:** reverse every row string.
- **Head mark / app icon:** rows 0–10, on an `ink` tile (dark icon) or `paper` tile with a `line` border (light), radius 22 at 96px. Logo files and rules: §10.1.
### States

- States are moments: `MOMENT_POSE` maps idle → `sleeping`, listening → `listening`, thinking → `thinking`, processing → `reading`, screenHelp → `pointing`, speaking → `speaking`, ready → `success`, failed → `confused`, offline → `offline`, empty → `cling`, moving → `walk1`, endCard → `celebrate`. The moment keys keep their desktop-era names in code; on the web `screenHelp` means "pointing at a control" and `listening` / `offline` have no web moment. Loops: `speakLoop`, `thinkingLoop`, `idleLoop`, `frameLoop(setPose, POSE_CYCLES.*)`. Timing: `docs/brand/mascot-poses.md`.

### Rendering rules

- Integer scales only: 2× (small inline, e.g. "Drafting…" in agent studio), 3× (inline in UI, `Loading`, the widget pointer on a visitor's page), 5× (sign-in visual, narrow welcome scenes), 6× (cards, empty states), 8× (welcome tour), 12–16× (hero, video). Never fractional, never CSS `scale(1.5)`.
- `image-rendering: pixelated` (`pixelated` utility); canvas `imageSmoothingEnabled = false`. The widget draws the sprite cell by cell to a canvas at its integer scale.
- Don't: recolor outside the green family, add a gradient/shine/shadow to it, cover the target, animate while the user types, show more than one Ami per screen, rotate it (flip only), or redraw it with an image model.

### 10.1 Logo, lockup and app icon

| Asset | File | Rule |
|---|---|---|
| Head mark | `public/brand/logo/headmark.svg` | Sprite rows 0–10, pointing-arm stub removed, cropped to the head (16 × 11 cells) |
| Lockup | `public/brand/logo/wordmark-light.svg`, `wordmark-dark.svg`; `Wordmark` in the app | Head mark + "Ami" in Bricolage 800, cap height ≈ head height, 4-cell gap |
| Tiles | `headmark-ink-tile.svg` (dark), `headmark-paper-tile.svg` (light, `line` border) | Radius 22 at 96 (23%), mark at a whole scale ≈ 62% of the tile |
| Favicon | `public/brand/favicon.svg` | Ink tile, 24-cell grid |
| App icon | `docs/brand/app-icon-1024.png` | Ink tile, 824 centered in a transparent 1024 canvas (store listings, social, touch icons) |
| Generator | `node --experimental-strip-types scripts/brand/app-icon.mjs` | Reads `sprites.ts`; never redraw the mark by hand |

| Rule | Value |
|---|---|
| Clearspace | 4 head-mark cells on every side (1 cell = head mark width / 16) |
| Minimum size | Head mark 24px wide; below that use the favicon tile |
| Grounds | Light: `headmark.svg` or the paper tile. Dark: the ink tile or `wordmark-dark.svg` |
| Never | Recolor, outline, rotate, stretch, add shadow or glow, put on a busy texture, add the arm back |

**Hand-off:** `index.html` carries `<title>Ami</title>` and `<link rel="icon" href="/brand/favicon.svg" type="image/svg+xml">`. The widget launcher shows the sprite, not the logo.

---


## 11. Voice and copy

| | |
|---|---|
| Strings | `src/brand/lexicon.ts`: `T` (UI chrome, English), `say.en` / `say.tl` (Ami's lines), `linesFor(language)`, `sourceLabel`, `statusLabel`. Never hardcode visible text (the web screens still carry inline strings; move them into `T` as they are touched) |
| Vocabulary | **`docs/brand/lexicon.md`**: assistant/copilot → website helper or agent, library → knowledge base, response → answer, citation → source, Retry → Try again, Send → Ask |
| Category | "A helper inside your website." |
| Audience | Business owners and admins who set Ami up (the dashboard), and their website visitors (the widget), many of them new to doing this online |
| Tone | A patient officemate who already knows the system. Friendly, short, specific |
| Tagline | "Gets mo na." ("Now you get it.") Product line: "Teach Ami how your business works. Let it help your visitors." |
| Answer order | Action → reason → source. "I-click mo ang **Book appointment**. Doon pipiliin ang petsa. (Clinic FAQ · Booking)" |
| Case, marks | Sentence case. No emoji. No "!" in the dashboard or the widget |
| Trust line | **"Answers come from what you publish."** One wording only. Never claim that data stays on a device, that nothing is sent anywhere, or that models run locally: model calls go to the business's own provider |
| Unsure | "I don't know. It's not in what this business has published." Never invent a source |
| Keywords | Beside · Pointing · Grounded · Honest · Patient · Pinoy · Pixel-plain (`T.keywords` still says "On this Mac"; update it) |

### 11.1 Show, don't tell

| Element | Limit | Longer becomes |
|---|---|---|
| Headline | ≤ 6 words | Cut; let the visual carry the rest |
| Body, app | ≤ 1 line (~60 ch) | `Kw` chips (max 3 per block), `Steps` 1→2→3, a diagram, or motion |
| Body, marketing | ≤ 2 lines | Same |
| Explainer / pitch UI | No paragraphs | A worked example: question → ami → halo → source |

Visitors are often new to doing this online, and business owners decide in seconds whether setup is worth it. Test: hide the text; does the picture still say what happens?

### 11.2 Taglish, done right

> **Language:** dashboard chrome is English. An agent's answers follow its instructions and communication style, so a business can have Ami answer visitors in Taglish or Filipino. Taglish is only for Ami's own lines, never for dashboard chrome.

- English nouns for software things (button, form, field, page, settings), Filipino for the glue and the warmth.

| Situation | English | Taglish |
|---|---|---|
| Pointing answer | Click **Book appointment** at the top right. | I-click mo ang **Book appointment** sa taas, kanan. |
| Grounded answer | Bring a valid ID and your cedula. The clearance is ready the same day. | Magdala ka ng valid ID at cedula. Same day makukuha ang clearance. |
| Thinking status | Reading this page... | Binabasa ko ang page na ito... |
| No source | I don't know. It's not in what this business has published. | Hindi ko alam. Wala ito sa na-publish ng business na ito. |
| Approval | I'll fill in your name. Approve? | Ilalagay ko ang pangalan mo. Okay lang? |
| Final step | Your turn: press **Submit** when it looks right. | Ikaw na: i-press mo ang **Submit** kapag tama na. |
| Close / tagline | Now you get it. | Gets mo na. |

Avoid: deep formal Filipino ("Pindutin ang pindutang Itago"), forced slang ("lodi", "petmalu"), and mixing within a single word except standard forms (`i-click`, `i-save`, `in-add`).

### 11.3 Numbers and data

| Data | Helper | Shape |
|---|---|---|
| Real values | The workspace's own records (executions, usage, versions) | Missing → render nothing |
| Counts | `fmtNumber` (`src/web/ui.tsx`), `plural` (`src/web/screens/knowledge-shared.tsx`) | `1,204 passages`, `3 model calls` |
| Tokens | `fmtNumber` | `12,480 input tokens` |
| Cost | `fmtUsd` | Estimated, and only when prices are configured |
| Sizes | `fmtBytes` (`src/web/ui.tsx`) | `3.6 MB` |
| Dates | `fmtDate` (`src/web/ui.tsx`) | Short, sentence case |
| Sources | Source title + page or heading | `Pricing guide · p. 4` |

All in `font-mono nums`. No "10x", no "up to", no made-up figure, no placeholder dash, no latency claims.

### 11.4 Words we don't use

- "AI-powered", "magic", "supercharge", "unleash", "seamless", "revolutionize", "your AI assistant", "Oops!", "Something went wrong", "Let's dive in". Full list: `docs/brand/lexicon.md` §4.

---

## 12. Surface adaptations

| | Dashboard | Widget |
|---|---|---|
| Who | Business owners, admins (edit) and members (read-only) | The business's website visitors |
| Where | Desktop browser, ~1280 wide, min ~900 | Any page on the deployment's allowed origins, any width |
| Styles | `src/brand` tokens and Tailwind | Ami's token values inlined in a shadow root; never the host's CSS or fonts |
| Reading the page | n/a | A redacted view of the current page; never passwords, card numbers, government IDs or one-time codes |
| Data | The business's Supabase workspace; provider keys stay server-side | Published knowledge only; model calls go to the business's provider |
| Theme | Light / Dark / System | Light and dark from the visitor's setting |

---

## 13. Accessibility, focus and keyboard

| Check | Rule |
|---|---|
| Contrast | Text ≥ 4.5:1 (3:1 at 24px+); measured in §2.4 |
| Green text | `ami-deep` on light, `ami-tint` on dark; never `ami` as text |
| Semantics | Real `<button>`, `<a href>`, `<input>` + `<label>`; icon-only buttons have `aria-label`; targets ≥ 44px |
| Focus | Visible on every control (base CSS + `focus-visible:` in primitives) |
| Halo | Never the only signal: the answer names the element ("the **Book appointment** button"); the widget pointer and ring are `aria-hidden` |
| Live text | Widget log and dashboard status lines are `aria-live="polite"` / `role="status"` |
| Motion | Reduced motion honored everywhere, the widget pointer included (§5.5) |

| Situation | Keyboard and focus behavior |
|---|---|
| Dialog | Traps focus, Esc closes, focus returns to the opener |
| Welcome tour | Focus moves to the slide H1 on every slide change |
| Details panels | Execution details and the knowledge inspector take focus when opened; "Close details" / "Close source" |
| Widget | Opening it focuses the question field; Esc closes it and returns focus to the launcher |
| Toast | `role="status"`, never focused |
| Tabs, SegmentedControl | Arrow keys move, Tab leaves |

---

## 14. Anti-slop: DO / DON'T

| DON'T (generic AI slop) | DO (Ami) |
|---|---|
| Centered hero with a gradient blob or mesh background | Left-aligned hero on `footprints` + a `canopy-corner` branch (or ink), ami pointing at a real screenshot with one sun halo |
| Paragraphs explaining the product | Show, don't tell: ≤ 6-word headline, one line, then `Kw` chips, `Steps`, a diagram or motion |
| 3-card feature grid with icons in colored circles | One worked example: the question, the ami, the target, the cited answer |
| Glass cards, backdrop blur, frosted panels | Flat `surface` + 1px `border` + `shadow-card` at most |
| Purple/blue "AI" palette, neon glows, glowing borders | Ink, paper, one green, one yellow ring |
| Sparkles, wand, robot, brain, stars icons for "AI" | The ami is the only AI signifier. Pixel icons from `Icon` for actions |
| Smooth line-icon packages | Pixel icons on the mascot's grid (`src/brand/icons.ts`, `docs/brand/icons.md`) |
| Icons in tinted circles or tiles, an icon on every row or heading | Icons only where they add meaning, bare, colored with a text token |
| Emoji in UI or headings | Words, and the pixel badge "Gets mo na." |
| Gradient text, gradient buttons | Solid ink type; primary button is solid `inverse` |
| Pill badges everywhere ("New", "Beta", "AI") | Chips only for real state: Ready, Processing, Failed, Private / Published, sources, `Kw` keywords |
| Title Case Marketing Headlines | Sentence case, plain words, Taglish where it fits |
| Typewriter streaming, bouncing dots, skeleton shimmer | Whole sentences; `thinking` / `processing` pose or a plain status line while waiting |
| Fake stats, fake logos, testimonials, placeholder dashes | Real numbers from the workspace in mono; missing = nothing |
| "Do it for me" that just does it | Ami asks first; the visitor approves each change and presses every critical control |
| "Your data never leaves…", "runs locally", "100% private" | The one trust line: "Answers come from what you publish." |
| Mascot as a sticker in the corner, waving at nothing, multiple mascots | One ami, pose from `MOMENT_POSE`, facing and pointing at the next thing |
| Smooth-scaled blurry pixel art, fractional scales | Integer scales, `pixelated` |
| Everything centered and symmetric | Left-aligned text column + asymmetric visual |
| Infinite pulsing / glowing "live" indicators | Static live dot; halo pulses twice, then holds |
| CRT scanlines, glitch, VHS "retro" filters | Clean sprite pixels; dither only as a fade |
| Dark mode = pure black + neon | `night` `#121410`, mist text, same single green |
| "AI-powered assistant to supercharge your workflow" | "Teach Ami how your business works. Let it help your visitors." / "Gets mo na." |

**Self-check before shipping any screen:** (1) one target, one halo? (2) green under ~3%? (3) ami faces the next thing? (4) any gradient, glow, blur, emoji, sparkle, purple? (5) every number real, from the workspace? (6) headline ≤ 6 words, body ≤ 1 line? (7) correct in `data-theme="light"` and `"dark"`? (8) no claim that anything runs or stays on a device?
