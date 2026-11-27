---
name: Ami
description: A helper inside your website. Businesses teach it what they know; visitors ask, and a pixel ami points at the right control and says "Gets mo na."
colors:
  paper: "#FFFFFF"
  canvas: "#F6F7F4"
  line: "#E6E8E3"
  line-strong: "#C9CCC4"
  ink: "#0E0F0C"
  ink-2: "#4A4D46"
  ink-3: "#6C7067"
  ami: "#39D86F"
  ami-deep: "#0F7A3D"
  ami-wash: "#EAFBEF"
  sun: "#FFC83D"
  alert: "#B3321D"
  alert-wash: "#FDECEA"
  night: "#121410"
  night-1: "#191B16"
  night-2: "#21241E"
  night-line: "#2E3229"
  night-line-strong: "#474C41"
  mist: "#F1F3EC"
  mist-2: "#B8BDB0"
  mist-3: "#8D9285"
  ami-tint: "#6FE598"
  ami-night: "#15301E"
  alert-tint: "#FF8F78"
  alert-night: "#3A1B14"
  ink-raised: "#1E201B"
  keycap-dark: "#2A2C27"
typography:
  hero:
    fontFamily: "Bricolage Grotesque Variable, Bricolage Grotesque, system-ui, sans-serif"
    fontSize: "84px"
    fontWeight: 800
    lineHeight: "82px"
    letterSpacing: "-0.035em"
  display:
    fontFamily: "Bricolage Grotesque Variable, Bricolage Grotesque, system-ui, sans-serif"
    fontSize: "64px"
    fontWeight: 800
    lineHeight: "64px"
    letterSpacing: "-0.035em"
  headline:
    fontFamily: "Bricolage Grotesque Variable, Bricolage Grotesque, system-ui, sans-serif"
    fontSize: "36px"
    fontWeight: 700
    lineHeight: "40px"
    letterSpacing: "-0.02em"
  h2:
    fontFamily: "Bricolage Grotesque Variable, Bricolage Grotesque, system-ui, sans-serif"
    fontSize: "24px"
    fontWeight: 700
    lineHeight: "30px"
  title:
    fontFamily: "Bricolage Grotesque Variable, Bricolage Grotesque, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 700
    lineHeight: "26px"
  row:
    fontFamily: "Geist Variable, Geist, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 600
    lineHeight: "20px"
  body:
    fontFamily: "Geist Variable, Geist, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: "24px"
  answer:
    fontFamily: "Geist Variable, Geist, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Geist Variable, Geist, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 500
    lineHeight: "20px"
  eyebrow:
    fontFamily: "Geist Variable, Geist, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 600
    lineHeight: "16px"
    letterSpacing: "0.08em"
  caption:
    fontFamily: "Geist Variable, Geist, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: "16px"
  keys:
    fontFamily: "Geist Mono Variable, Geist Mono, ui-monospace, monospace"
    fontSize: "13px"
    fontWeight: 500
    lineHeight: "16px"
    fontFeature: "tnum"
  pixel:
    fontFamily: "Silkscreen, ui-monospace, monospace"
    fontSize: "22px"
    fontWeight: 400
    lineHeight: "24px"
rounded:
  input: "8px"
  keycap: "7px"
  window: "10px"
  button: "14px"
  bubble: "18px"
  panel: "20px"
  icon: "22px"
  pill: "999px"
spacing:
  "1": "4px"
  "2": "8px"
  "3": "12px"
  "4": "16px"
  "5": "24px"
  "6": "32px"
  "7": "48px"
  "8": "64px"
  target-min: "44px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    typography: "{typography.label}"
    rounded: "{rounded.button}"
    padding: "0 20px"
    height: "48px"
  button-primary-dark:
    backgroundColor: "{colors.mist}"
    textColor: "{colors.ink}"
    rounded: "{rounded.button}"
    padding: "0 20px"
    height: "48px"
  button-secondary:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.button}"
    padding: "0 20px"
    height: "48px"
  button-accent-icon:
    backgroundColor: "{colors.ami}"
    textColor: "{colors.ink}"
    rounded: "{rounded.button}"
    size: "48px"
  input:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.input}"
    height: "44px"
    padding: "0 12px"
  chip-ready:
    backgroundColor: "{colors.ami-wash}"
    textColor: "{colors.ami-deep}"
    rounded: "{rounded.pill}"
    padding: "4px 10px"
  chip-failed:
    backgroundColor: "{colors.alert-wash}"
    textColor: "{colors.alert}"
    rounded: "{rounded.pill}"
    padding: "4px 10px"
  chip-citation:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ami-deep}"
    rounded: "{rounded.pill}"
    padding: "4px 10px"
  answer-card:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.answer}"
    rounded: "{rounded.panel}"
    padding: "20px"
    width: "380px"
  chat-bubble-ami:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.bubble}"
    padding: "12px 16px"
  keycap:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.keys}"
    rounded: "{rounded.keycap}"
    padding: "2px 8px"
---

# Design System: Ami

| Summary for agents | |
|---|---|
| Source of truth | **`docs/ami-design-system.md` (v0.5)**: contrast, motion, textures, component-first recipes, mascot, logo, voice, anti-slop |
| Product | `PRODUCT.md`: multi-tenant web platform on Supabase; web dashboard for businesses + embeddable widget for their visitors |
| Code | `src/brand/` (tokens, theme, surfaces, motion, lexicon, icons, mascot), `src/components/ui/` (primitives), `src/web/` (dashboard screens), `widget/src/` (widget) |
| Detail docs | `docs/brand/textures.md`, `lexicon.md`, `icons.md`, `mascot-poses.md`, `video.md`, `image-prompts.md` |
| Agents | The `ami-brand` skill handles "use brand"; snippets in its `references/recipes.md` |

## Overview

- **Creative North Star: "The helper at your elbow."**

- **What it is:** a helper inside a business's website. Owners and admins set it up in the web dashboard (connect their own OpenAI or Anthropic key, design an agent, publish knowledge, install the widget); visitors ask it questions on the site. Textured sections from the ami's world, solid content cards, one small green pixel ami, one yellow ring around the thing to click. A plain white page is slop.
- **Where personality lives:** the sprite (crisp, integer-scaled, a little cheeky) and the voice (a patient officemate, plain English). Everything else is calm web UI: a desktop-browser dashboard for business owners, and a quiet widget for visitors who may be new to doing this online.
- **Dark theme:** ink ground `#121410`, never pure black or navy; same rules.
- **Eye path:** ask → Ami → target → source. The ami faces into the layout toward the next thing.
- **Show, don't tell:** headline ≤ 6 words, body ≤ 1 line; the rest becomes keyword chips, steps, a diagram or motion.

**Key Characteristics:**
- Textured sections (`<Surface>`, `docs/brand/textures.md`) with solid content cards; light theme on paper/canvas, ink-based dark theme driven by `data-theme` and the OS setting.
- One vocabulary (`T` / `say` in `src/brand/lexicon.ts`), one icon per concept (`Icon` in `src/brand/icons.ts`), one pose per moment (`MOMENT_POSE`), one component per job (`src/components/ui`).
- One green (fills) with a deep/tint partner for text; sun yellow reserved for a single target halo.
- Bricolage Grotesque display, Geist UI, Geist Mono for code, IDs and real numbers, Silkscreen as a pixel seasoning.
- Flat surfaces, 1px borders, two soft shadow levels. No gradients, glows, glass, purple or emoji.
- Pixel mascot scaled by integers with `image-rendering: pixelated`. It points first; it fills, clicks or navigates only with the visitor's approval, and critical controls (delete, send, pay, invite, cancel) are always the visitor's to press. The last click is yours.

## Colors

- Paper and ink with a single green creature and a single yellow ring.

### Primary
- **Ami Green** (#39D86F): the mascot's body, the live dot, accent icon-button fills. Fill only; it is 1.87:1 on paper, so it is never text on light.
- **Deep Ami** (#0F7A3D): green text on light (links, citations, focus border). 5.42:1 on paper. Never on dark (3.42:1).
- **Ami Tint** (#6FE598): green text on dark. 11.77:1 on night.
- **Ami Wash / Ami Night** (#EAFBEF / #15301E): Ready chips, tints and focus wash, light and dark.

### Secondary
- **Target Sun** (#FFC83D): the target halo, on exactly one element at a time. Never decorative, never text.

### Neutral
- **Paper** (#FFFFFF), **Canvas** (#F6F7F4): light surfaces and wells.
- **Line / Line Strong** (#E6E8E3 / #C9CCC4): dividers and input borders.
- **Ink** (#0E0F0C), **Ink 2** (#4A4D46), **Ink 3** (#6C7067): text levels. Ink also fills the primary button, Ami's chat bubble and ink islands.
- **Night** (#121410), **Night 1** (#191B16), **Night 2** (#21241E): dark ground, raised surface, wells.
- **Mist** (#F1F3EC), **Mist 2** (#B8BDB0), **Mist 3** (#8D9285): text levels on dark. Lowest dark pairing is Mist 3 on Night 2 at 4.93:1.
- **Alert / Alert Tint** (#B3321D / #FF8F78) on **Alert Wash / Alert Night** (#FDECEA / #3A1B14): errors only.

### Named Rules
**The One Green Rule.** Green covers at most about 3% of any screen: the mascot, one live dot, one accent button. Green text uses Deep Ami on light, Ami Tint on dark.

**The One Ring Rule.** Sun yellow appears on exactly one element, the target Ami points at, or not at all.

**The Caption Floor Rule.** Ink 3 is the lightest text allowed: 5.06:1 on Paper, 4.70:1 on Canvas. Nothing lighter carries text.

**The Dither, Not Gradient Rule.** No gradients anywhere. Where a fade is needed, use the `dither-fade` texture (`src/brand/textures.ts`, files in `public/brand/textures/`).

## Typography

- **Display:** Bricolage Grotesque (bundled, variable)
- **Body:** Geist (bundled, variable)
- **Mono / pixel:** Geist Mono for code, IDs and real numbers; Silkscreen for the pixel badge only
- **Character:** a warm, slightly quirky grotesque over a precise, neutral UI sans. The pixel face only beside the mascot, like a name tag.

### Hierarchy
- **Hero** (800, 84px, 82px, -0.035em): marketing hero and video title card.
- **Display** (800, 64px, 64px, -0.035em): welcome tour slide titles, slides. Never on dashboard screens.
- **Headline / H1** (700, 36px, 40px, -0.02em): page titles; the biggest headline in the app.
- **H2** (700, 24px, 30px): section and empty-state titles.
- **Title** (700, 20px, 26px): card titles (agents, templates).
- **Row** (Geist 600, 15px, 20px): list-row names.
- **Body / Answer** (400, 16px, 24px / 1.55): settings text and Ami's answers; answers max 60–72ch.
- **Label** (500, 14px, 20px): buttons, tabs, chips.
- **Eyebrow** (600, 13px, 0.08em, uppercase): section labels in Ink 2.
- **Caption** (400, 12px, 16px): sources and timestamps.
- **Keys** (Geist Mono 500, 13px, tabular): the install snippet, IDs, step numbers, real counts and timestamps.

### Named Rules
**The Seasoning Rule.** Silkscreen appears at most once per screen, at most four words, always next to the mascot or another pixel element.

**The Sentence Case Rule.** Every heading and button is sentence case and left-aligned. Centered type only on the video title card.

## Layout

| | |
|---|---|
| Scale | 4px base: 4, 8, 12, 16, 24, 32, 48, 64 |
| Rhythm | 8–16 inside a component, 24 between components, 48 between sections; gutters 32 (app), 64 (marketing) |
| Dashboard | Desktop browser: design at ~1280 wide, min ~900; `AppShell` (fixed sidebar, content scrolls) + `PageHeader`. No `lg:`/`xl:` in dashboard screens (one desktop width range, so breakpoints only add untested layouts); sign-in and the welcome tour may use `md:` only to drop their visual column |
| Grids | Text column + visual column, 12 cols, 24px gaps (auth 7 + 5, welcome tour 5 + 7, agent studio 2 + 3 of 5, marketing hero 7 + 5) |
| Widget | On the business's site: panel `min(400px, 100vw − 32px)` above a 56px launcher, bottom-right; Ami 3× and the sun ring beside the pointed-at control, never on it |
| Layers | `z-base` < `z-raised` < `z-sticky` < `z-scrim` < `z-dialog` < `z-toast` < `z-overlay` |
| Targets | ≥ 44px |

Recipes: `docs/ami-design-system.md` §9.

**The Eye Path Rule.** Every composition reads ask → Ami → target → source. The ami faces into the layout toward the target or the primary action, which then wears the halo.

## Elevation & Depth

- Mostly flat: depth from 1px borders and two soft ambient shadows.
- Dark theme keeps the border on every elevated surface and uses deeper black shadows.

### Shadow Vocabulary
- **Card** (`0 1px 2px rgba(14,15,12,.06), 0 4px 12px rgba(14,15,12,.06)`; dark `0 1px 2px rgba(0,0,0,.4), 0 4px 12px rgba(0,0,0,.28)`): agent cards, wells that lift.
- **Overlay** (`0 2px 4px rgba(14,15,12,.06), 0 16px 40px rgba(14,15,12,.12)`; dark `... rgba(0,0,0,.5)`): floating panels, the widget panel, popovers.
- **Keycap** (`inset 0 -2px 0 #E6E8E3`): keycaps only.
- **Halo** (`0 0 0 3px #FFC83D, 0 0 0 4px #0E0F0C`; dark `0 0 0 3px #121410, 0 0 0 6px #FFC83D`; on ink chrome `0 0 0 6px #fff, 0 0 0 10px #FFC83D`): the single target.

### Named Rules
**The Two Levels Rule.** Level 1 for cards, level 2 for floating panels. Nothing higher, no glows, no blur, no glass.

## Shapes

| Shape | Radius |
|---|---|
| Input · keycap · button | 8 · 7 · 14 |
| Chat bubble | 18, 4px tail corner toward the mascot |
| Panel, card | 20 |
| Chip, `Kw` | pill |
| Icon tile (favicon, app icon) | 22 at 96 |

- Nested corners shrink by the padding. No icon tiles; icons sit bare.
- The only hard edge is the pixel: sprite, pixel icons, `StepSquares`, pixel trail, dither.

## Components

### Buttons
- **Shape:** gently rounded (14px), 48px tall (52px in heroes), 20px horizontal padding, 2px border matching the fill.
- **Primary:** solid Ink with Paper text; on dark it inverts to Mist with Ink text. Can hold a keycap.
- **Secondary:** surface fill, text-colored 2px border.
- **Ghost:** underlined text, 4px offset.
- **Accent icon:** 48px Ami Green square with an Ink icon; only for the single main action.
- **Hover / Focus:** 140ms ease-out; focus is a 2px `focus` outline with 2px offset.

### Chips
- **Status:** Processing (Canvas / Ink 2, pixel processing icon), Ready (Ami Wash / Deep Ami), Failed (Alert Wash / Alert, with the reason). Knowledge versions also show Private / Published. There is no Offline chip on the web.
- **Keyword (`Kw`):** Ami Wash / Deep Ami pill, max 3 per block; replaces explanatory sentences.
- **Citation:** pill with a 1.5px green-text border and the pixel source icon, e.g. `Pricing guide · p. 4`. Every grounded answer carries one, in the widget and in execution details.

### Cards / Containers
- **Corner Style:** 20px.
- **Background:** `surface`; wells use `surface-2`.
- **Shadow Strategy:** Card level at most; the widget panel and dialogs use Overlay.
- **Border:** 1px `border`, always on dark.
- **Internal Padding:** 20px.

### Inputs / Fields
- **Style:** 44px tall, 8px radius, 1.5px `border-strong`, visible label above, caption helper below.
- **Focus:** border turns `focus` plus a 3px `focus-wash` outline.
- **Error / Disabled:** Alert text below the field; disabled uses Canvas / Line / Ink 3 (dark: Night 2 / Night Line / Mist 3).

### Navigation
- `NavLink` in `AppShell`: the active item is `surface` with a `AmiDot` after the label. No side stripe, no icon on every row. Sections: Overview, Agents, Model providers, Knowledge, Website deployments, Executions, Usage, Workspace settings; the workspace switcher and account sit in the sidebar footer. Tabs are Label weight with a 2px Ink underline when active.

### Signature: Ami sprite and target halo
- 22 × 27 cell pixel ami (`src/brand/mascot/`), integer scales (2× small inline, 3× inline and the widget pointer, 5× sign-in visual, 6× empty states, 8× welcome tour, 12–16× hero and video).
- 31 poses, chosen by moment with `MOMENT_POSE` (failed = confused, processing = reading, idle = sleeping).
- Flies beside the target (`flyTo`, `placeBeside`) in a 520ms shallow arc with a small landing hop; the halo draws and pulses twice; the answer rises in. On a visitor's page the widget pointer (`widget/src/pointer.ts`) does the same beside the control and follows it on scroll. Reduced motion: teleport, static halo.

### Signature: Logo
- Head mark = sprite rows 0–10 (arm stub removed); lockup = head mark + "Ami" in Bricolage 800. Clearspace 4 head-mark cells; head mark min 24px. Files: `public/brand/logo/`, `public/brand/favicon.svg`, `docs/brand/app-icon-1024.png`.

### Signature: Widget
On the business's own site, in a shadow root with Ami's tokens inlined (never the host's CSS or fonts): a 56px launcher with the sprite, a flat panel with the answer and its sources, Ami 3× pointing at the control with one sun ring. An approval card ("Approve action" / "Reject action") before any fill, click or navigation; a "Your final step" card hands critical controls back to the visitor.

## Do's and Don'ts

### Do:
- **Do** give every page section a `<Surface>` texture chosen by meaning; in light mode prefer footprints, canopy, pointer, how and footer; keep weave, skin, lamellae and dither to narrow bands or ink tone (`docs/brand/textures.md`).
- **Do** take every visible string from `T` / `say` (`src/brand/lexicon.ts`) and every icon from `Icon` (`src/brand/icons.ts`); pick mascot poses with `MOMENT_POSE`.
- **Do** use semantic tokens (`bg-surface`, `text-text-2`, `text-accent-text`) so both themes work without `dark:`.
- **Do** put the sun halo on exactly one element and have the ami face it from 12px away.
- **Do** left-align copy and pair it with an asymmetric visual: a real screenshot, the ami, and one halo.
- **Do** show only real numbers from the workspace's own records (executions, usage, passages), in Geist Mono; cost only as an estimate when prices are configured; a missing number renders nothing.
- **Do** show, don't tell: headline ≤ 6 words, body ≤ 1 line in the app (2 in marketing); longer becomes `Kw` chips, `Steps`, a diagram or motion.
- **Do** build screens from `AppShell`, `PageHeader` and the primitives in `src/components/ui`; loading is Ami's thinking or processing moment, never a shimmer.
- **Do** use the pixel icons from `Icon` (24 grid, 2-unit strokes, 24 / 48px), bare and only where they add meaning; see `docs/brand/icons.md`.
- **Don't** use smooth line-icon packages, icon tiles or tinted icon circles, or an icon on every row or heading.
- **Do** use one texture per surface; working screens flat or `subtle`; never texture the widget or behind answer text. Light hero = `footprints` + `canopy-corner`.
- **Do** write action → reason → source, in sentence case, in plain English.

### Don't:
- **Don't** ship a plain white page: untextured sections read as generic AI slop.
- **Don't** use banned synonyms (assistant, library, response, reply, citation, Retry, Send and the rest of the list) in visible text; see `docs/brand/lexicon.md`. The trust line is always "Answers come from what you publish."
- **Don't** claim that anything runs or stays on a device, that data never leaves, or that models run locally: data lives in the business's Supabase workspace and model calls go to the business's own provider key.
- **Don't** let Ami press a critical control (delete, send, pay, invite, cancel) or act without the visitor's approval; those are handed back.
- **Don't** use gradients, glows, glassmorphism, backdrop blur, purple or blue.
- **Don't** build centered gradient heroes or three-card feature grids with icons in circles.
- **Don't** use sparkles, wands, robots, brains or stars as "AI" iconography; the ami is the only AI signifier.
- **Don't** use emoji, Title Case, "AI-powered", "magic", "supercharge" or "Oops!".
- **Don't** use Ami Green as text or Deep Ami on dark.
- **Don't** scale, rotate, recolor, blur or redraw the sprite; integer scales and flips only, one ami per screen, still while the user types.
- **Don't** use arbitrary values (`text-[…]`, `rounded-[…]`, `w-[…]`, `z-[…]`) or `text-display` on app screens.
- **Don't** add CRT scanlines, glitch or VHS filters; the pixel world is clean.
