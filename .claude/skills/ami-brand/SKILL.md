---
name: ami-brand
description: Ami's brand kit and rules. Use whenever someone says "use brand", "on brand", "brand it", "Ami style", "make it look like Ami", or does any Ami UI, dashboard screen, component, embeddable widget, on-page pointer, sign-in, welcome tour, empty/error state, marketing page, slide, image prompt, icon, mascot, logo, motion, or demo-video work. Loads the tokens, components, mascot, textures, layout recipes, copy voice and anti-slop checks so output looks intentional, not generic AI.
---

# Ami brand

## v1 clean (Dec 2026): these override anything below that conflicts

The owner asked for a clean, compact, professional dashboard (like getcko-app). In the dashboard, auth and welcome tour:

- **Type:** Geist (UI + headings) and Geist Mono (ids, keys, code only). No Caprasimo, Atkinson, DM Mono or Silkscreen. Body 14px; `text-h1` is 24px.
- **No textures or dots.** `Surface` ignores `texture`/`intensity`; don't add pattern backgrounds.
- **Icons:** clean line icons from `Icon.*` (src/brand/icons.ts), 16–18px, inside buttons, rows and nav only.
- **Illustrations instead of icons** for meaning: `Illustration` / `IlloTile` (src/brand/illustrations.tsx) on page headers (`PageHeader illustration=`), empty states, dialog headers (`Dialog illustration=`) and choices (`OptionCard`).
- **Mascot:** the flat `AmiMascot` (white body, fine outline, no gradients or blur). The GIFs in public/brand/gifs are retired from the app.
- **Loading:** `Splash` for app boot; `Loading variant=` / `PageSkeleton` skeletons for content. The "loading = Ami's moment, never a skeleton" rule is retired.
- **Modals:** `Dialog` (sizes sm/md/lg/xl/drawer, animated, × close, footer). Forms inside use `DialogFooter`. Destructive `Confirm` is red.
- **Forms are never a plain card of stacked inputs:** use steppers, split layouts with live previews, chips/OptionCards for choices, suggestion chips and counters.
- **Every create flow is AI-assisted (agents-assist) or template-assisted**, and chains to the next step (provider → agent → knowledge → deployment) via `?new` deep links.
- **Halos:** `target-halo` is a soft accent ring now; use it only in teaching moments (auth guide, welcome scenes), never on dashboard buttons.
- **Motion:** `ami-page-in`, `ami-stagger`, `ami-lift`, `ami-expand`, `ami-fade-in` (src/brand/motion.css); everything respects reduced motion.
- **Compact controls:** buttons md 36px / sm 32px / lg 44px; inputs 36px.

## Build a screen (do these in order)

1. `<AppShell>` (sidebar nav, desktop browser ~1280 wide, min ~900) → `<PageHeader>` (title ≤ 6 words, one primary action). Widget work lives in `widget/src/` instead (shadow root, no Tailwind).
2. Each section is a `<Surface>`; content sits on `Panel` cards. Working screens: flat or `subtle`.
3. Use the primitive from `./components/ui` before writing any markup (table below).
4. Every visible word is a `T.*` key (`./brand/lexicon`); missing? add a key, never inline text.
5. Mascot pose = `MOMENT_POSE[moment]`, integer scale, one per screen, facing the target.
6. Icons = `Icon.*` only, 24px, bare, only where they add meaning.
7. Exactly one halo (`target-halo`) on the thing the ami faces, or none.
8. Show, don't tell: headline ≤ 6 words, body ≤ 1 line; more becomes `Kw` chips, `Steps`, a diagram or motion.
9. Recipe for this screen: `references/recipes.md`. Then run the self-check (§6).

**Product:** a multi-tenant web platform built on Supabase. Businesses sign up, create a workspace, connect their own OpenAI or Anthropic key, design an agent (Ami drafts its settings), add knowledge (documents, websites, text → versions → publish) and install a widget on their website. Visitors ask; Ami answers from published knowledge with sources, points at the right control, and can fill, click or navigate with the visitor's approval; critical actions are handed back. Tagline **"Gets mo na."** Trust line **"Answers come from what you publish."** Audience: business owners and admins setting it up (dashboard) and their website visitors (widget), e.g. LGUs and Filipino businesses moving services online. North star: **the helper at your elbow.**

Sources: spec `docs/ami-design-system.md` (v0.5), summary `DESIGN.md`, product `PRODUCT.md`, screens `src/web/app.tsx` + `src/web/screens/*`, widget `widget/src/`. Paths below are relative to `src/` (no `@/` alias). *In-flight* = being added in parallel; read the file's exports before use.

## 1. Import, don't invent

| Need | Use |
|---|---|
| CSS, theme | `import "./brand/index.css"` once per entry; `initTheme()`, `useTheme()` from `./brand`. The widget inlines token values in `widget/src/pilot-styles.ts` |
| Shell and pages | `AppShell`, `NavLink`, `Wordmark`, `PageHeader`; screen helpers `Loading`, `useAsync`, `usePoll`, `Confirm`, `fmtDate`, `fmtNumber`, `fmtUsd`, `fmtBytes` from `src/web/ui.tsx` |
| Welcome tour | `StepSquares`, `SegmentedControl` (theme), `Surface texture="pointer"`; slides in `src/web/screens/welcome/slides.ts` |
| Knowledge | `Panel`, `StatusChip`, `Tag`, `CitationChip`, `Dialog`, `SegmentedControl`, `EmptyState` |
| Agents, agent studio | `Panel`, `ChatBubble`, `TextField`, `Select`, `SegmentedControl`, `Checkbox`, `Notice` |
| Deployments, executions | `Tabs`, `Dialog`, `Select`, `Kw`, `Notice`, `EmptyState` |
| Controls | `Button`, `IconButton`, `TextField`, `Toggle`, `Checkbox`, `Select`, `SegmentedControl`, `Tabs`; *(in-flight)* `Tooltip` |
| Status, feedback | `StatusChip`, `CitationChip`, `AmiDot`, `Tag`, `TargetHalo`, `ErrorNotice`, `Notice`, `Dialog`, `Toast` + `useToast` |
| Show, don't tell | `Kw` (keyword chip); *(in-flight)* `Steps` (1→2→3) |
| Layout | `Panel`, `Surface` (`texture`, `intensity`, `tone`) |
| Words | `T`, `say`, `linesFor`, `sourceLabel`, `statusLabel` from `./brand/lexicon` |
| Mascot | `AmiSprite`, `AmiHeadMark`, `MOMENT_POSE`, `pointPoseFor`, `handTip`, `POSE_CYCLES` from `./brand` |
| Icons | `Icon`, `ICON_PROPS`, `docIcon`, `STATUS_ICON` from `./brand/icons`; *(in-flight)* `switchAgent`, `chevronDown`, `back`, `search`, `info`, `drop` |
| **Desktop-era, don't use** | `SessionBar`, `Composer`, `useHoldToTalk`, `HOTKEY`, `Keycap` hotkeys, `VoicePicker`, `Slider` (speaking speed), `OnboardingStep`, `MockToggle`, `OfflineBadge`, `ProofLine`, `Stat`, `AnswerCard`, `DropZone`, `ImportProgress`, `KnowledgeBaseRow`, `MEASURED`, `PLACE`, `latencyLine` (still in code, still say "on this Mac" / "Offline") |
| Motion | `DUR`, `EASE`, `prefersReducedMotion`, `flyTo`, `haloIn`, `answerCardIn`, `speakLoop`, `thinkingLoop`; *(in-flight)* `pageIn`, `stepIn(el, dir)`, `staggerIn` |
| Textures | `injectTextureStyles` (called in `main.tsx`), `textureStyle`, `plateStyle` from `./brand` |
| Tokens *(in-flight)* | `z-base/raised/sticky/scrim/dialog/toast/overlay`, `max-w-copy`, `max-w-answer` |
| Logo | `public/brand/logo/*.svg`, `public/brand/favicon.svg`, `docs/brand/app-icon-1024.png` |

## 2. Rules

1. **Semantic tokens only** in components (`bg-surface`, `text-text-2`, `text-accent-text`, `bg-inverse`). No hex, no `dark:` for color, no default Tailwind colors.
2. **One green** (`bg-accent`, fill only, ≤ ~3% of screen); green text is `text-accent-text`.
3. **One sun halo** on the target, never decorative.
4. **Banned:** gradients, glows, blur, glass, purple/blue, emoji, Title Case, Inter/Roboto/Arial, icon packages in components.
5. **Type:** `text-h1` is the biggest dashboard headline; `text-display`/`text-hero` only on the welcome tour and marketing. No `text-[…]`, `rounded-[…]`, `w-[…]`, `max-w-[…]`.
6. **Dashboard viewport:** desktop browser, design at ~1280 wide, min ~900. No `lg:`/`xl:` breakpoints in dashboard screens (still right: one desktop width range). Sign-in and the welcome tour may use `md:` only to drop the visual column. The widget panel is `min(400px, 100vw − 32px)`.
7. **Mascot:** `MOMENT_POSE`, integer scale (2 small inline · 3 inline and widget pointer · 5 sign-in · 6 empty · 8 welcome tour · 12–16 hero), one per screen, beside the target via `placeBeside` (never on it). Never redrawn.
8. **The last click is yours.** Ami points first; it fills, clicks or navigates only with the visitor's approval; delete, send, pay, invite, cancel are always handed back for the visitor to press.
9. **Honest numbers:** only real values from the workspace (executions, usage, passages), mono; cost only as an estimate when prices are configured. Missing renders nothing. No latency or speed claims.
10. **Show, don't tell:** headline ≤ 6 words; body ≤ 1 line (~60 ch) in app, ≤ 2 lines in marketing; no paragraphs in explanatory or pitch UI. A business owner must get it at first glance.
11. **Lexicon:** every word from `T`/`say`. "Answers come from what you publish." is the only trust line; never claim data stays on a device or models run locally. Banned synonyms: `references/lexicon.md`.
12. **Icons:** one pixel icon per concept, none beside headings, none in tiles.
13. **Sections wear a texture** (light: footprints, canopy*, pointer, how, footer). Working screens flat or `subtle`; the widget never.
14. **Accessible:** ≥ 44px targets, real `<button>`/`<label>`, `aria-label` on icon buttons, visible focus, keyboard map in `references/recipes.md`.
15. **Loading = Ami's moment** (`thinking`/`processing` pose + line), never a shimmer or skeleton.

## 3. Compose

Eye path on every screen, slide or frame: **ask → Ami → target → source.** Left-aligned text column + asymmetric visual. Spacing: 8–16 inside, 24 between components, 48 between sections, 32 app gutter, 64 marketing gutter. Recipes: **`references/recipes.md`**.

## 4. Motion

UI 140–360ms `EASE.out`; only the ami overshoots. Pages `pageIn`, welcome tour `stepIn(el, dir)`, nav switch = crossfade only. Order: ami → halo → words → sources. Reduced motion: teleport, static halo, 80ms fades. **`references/motion.md`**.

## 5. Voice

Action → reason → source. Short, plain, warm, sentence case; Taglish only for Ami's own lines (when the business's agent answers in Taglish), never dashboard chrome. **`references/voice.md`**, anti-slop **`references/anti-slop.md`**.

## 6. Self-check (do it, then say you did)

- [ ] Built from `AppShell`/`PageHeader`/primitives; nothing redefines colors, fonts, shadows or the sprite.
- [ ] Every string from `T`/`say`; banned-word grep clean; headline ≤ 6 words, body ≤ 1 line.
- [ ] Every icon from `Icon`; no icon package; no decorative icons.
- [ ] Every section a `<Surface>`; no plain white page; no grey noise in light mode.
- [ ] Pose from `MOMENT_POSE`; integer scale; one ami; faces the one halo.
- [ ] No arbitrary values (`text-[`, `rounded-[`, `w-[`), no `lg:`/`xl:` in dashboard screens, works from ~900 to ~1280+ wide.
- [ ] Loading, empty and error states exist (table in `references/recipes.md`).
- [ ] Keyboard: focus visible, dialogs trap and return focus, widget Esc returns focus to the launcher.
- [ ] Light **and** dark checked (widget too).
- [ ] Numbers are real workspace values or absent; no device, offline or local-model claims anywhere.
- [ ] Any action Ami takes asks first; critical controls are handed back.
- [ ] Could this screen belong to any other AI startup? If yes, apply a recipe until it couldn't.
