# Recipes: build Ami screens from the components

Spec: `docs/ami-design-system.md` §7–§9. **The component is the source of truth.** Snippets show composition only; for styling, read the component. Real screens to copy from: `src/web/screens/*` (routes in `src/web/app.tsx`); the widget is `widget/src/`. Components marked *(in-flight)* are being added in parallel: read the Props interface in `src/components/ui/` before use and follow it where it differs from a snippet here.

| Always | Never |
|---|---|
| `import { … } from "../../components/ui"`, `T` from `../../brand/lexicon`, `Icon` from `../../brand/icons` | Hand-rolled buttons, chips, cards, dialogs |
| `MOMENT_POSE[moment]` for the sprite | A pose name typed by hand |
| Tokens: `max-w-copy`, `max-w-answer`, `z-*`, `rounded-panel` | `w-[…]`, `max-w-[…]`, `rounded-[…]`, `text-[…]`, `z-[…]` |
| One halo, the ami facing it | Two halos, a halo on an error |
| Desktop-era components stay unused: `SessionBar`, `Composer`, `VoicePicker`, `Slider`, `OnboardingStep`, `MockToggle`, `OfflineBadge`, `ProofLine`, `Stat`, `AnswerCard`, `DropZone`, `ImportProgress`, `KnowledgeBaseRow`, `MEASURED`, `PLACE` | "on this Mac", "Offline", shortcuts, OS permissions, model downloads, voice |

## 1. Viewports

| Surface | Design at | Min | Notes |
|---|---|---|---|
| Dashboard | ~1280 wide, desktop browser | ~900 wide | No `lg:`/`xl:` breakpoints: one desktop width range, so breakpoints only add untested layouts. Sidebar fixed; content scrolls |
| Sign-in, welcome tour | Same | — | 12-col split; `md:` only, to drop the visual column. `text-display` allowed on the welcome tour only |
| Agent studio | Full viewport height | ~900 wide | 5 cols: Design with Ami 2 + configuration 3 |
| Widget | Panel `min(400px, 100vw − 32px)`, max 700 tall | Any site | Bottom-right above a 56px launcher; pointer on the host page |
| Marketing | 1440 | 360 | 64px gutter; breakpoints allowed |
| Video | 1920×1080, 1080×1920 | — | `docs/brand/video.md` |

## 2. Dashboard screen

| Part | Component | Rule |
|---|---|---|
| Frame | `AppShell` | Sidebar nav left, content right, 32px gutter; workspace switcher + account in `footer` |
| Nav item | `NavLink` | Active = `AmiDot` after the label + `bg-surface`. No side stripe, no icon on every row |
| Brand | `Wordmark` | Head mark + "Ami", top of nav |
| Title row | `PageHeader` | `text-h1`, ≤ 6 words, optional one-line `hint`, one primary action |
| Sections | `Surface` + `Panel` | Working screens `texture="none"` or `intensity="subtle"` |
| Members | Same layout | Read-only: hide or disable edit controls (`canEdit` from `useApp()`) |

```tsx
// src/web/app.tsx builds the nav from SECTIONS:
// Overview · Agents · Model providers · Knowledge · Website deployments · Executions · Usage · Workspace settings
<AppShell nav={nav} active={section} onNavigate={(id) => go(id === "overview" ? "/dashboard" : `/dashboard/${id}`)} footer={<SidebarFooter />}>
  <PageHeader title="Website deployments" action={<Button icon={Icon.add}>New deployment</Button>} />
  <Surface texture="none" className="rounded-panel">
    <Panel title="…">…</Panel>
  </Surface>
</AppShell>
```

## 3. Sign-in and the welcome tour

**Auth** (`src/web/screens/auth.tsx`): `/sign-in`, `/sign-up`, `/verify-email`, `/forgot-password`, `/reset-password`.

| Part | Rule |
|---|---|
| Layout | `grid md:grid-cols-12`: form 7 cols (`Wordmark`, `text-h1`, fields, one primary) + visual 5 cols on `footprints`, Ami 5× pointing into the form; visual hidden below `md:` |
| Errors | Inline `ErrorNotice`: what happened → what to do ("That email and password don't match." / "Try again, or reset your password.") |

**Welcome tour** (`src/web/screens/welcome.tsx`, content in `welcome/slides.ts`): first run, six slides, then the workspace is created.

| Part | Component | Rule |
|---|---|---|
| Frame | `Surface texture="pointer" intensity="subtle"` | `Wordmark`, theme `SegmentedControl` (Light / Dark / System) |
| Progress | `StepSquares` | One pixel square per slide, not a bar or dots |
| Text | 5 cols | Eyebrow, `text-display` headline ≤ 6 words, one-line body, one primary |
| Scene | 7 cols | Mock business site (`welcome/site-scene.tsx` etc.), Ami 8× facing the one halo |
| Slides | `SLIDES` | Welcome → Answers → Actions ("The last click is yours.", halo on the visitor's Send) → Knowledge → Setup (four steps; "Create my workspace") → Last step (workspace name form, 6 + 6) |
| Focus | H1 `tabIndex={-1}` | Focus moves to the H1 on every slide; `stepIn(el, dir)` |

## 4. Agents and agent studio

| Part | Component | Rule |
|---|---|---|
| List | `PageHeader` "Your agents" + one `Panel` per agent | `Tag`s, status; empty → `Surface footprints subtle` + `EmptyState` "Tell Ami what your visitors need." → "Design an agent with Ami" |
| Studio frame | `grid grid-cols-5` | Left 2 cols `bg-surface-2`: Design with Ami. Right 3 cols: configuration in a `max-w-2xl` column |
| Design with Ami | `ChatBubble` + `AmiSprite` | Empty: Ami 3× waving + example requests. Replies: head mark + bubble. Waiting: Ami thinking 2× + "Drafting your agent…". Footer: model `Select`, request `TextField multiline`, caption "Each request is a metered model call." No connection → `Notice` + "Connect a model provider" |
| Configuration | `Panel eyebrow=…` × 4, `gap-6` | Brief · On your website · Models · Session limits. Fields Ami changed get a brief highlight; nothing saves until Save |
| Allowed actions | `Checkbox` per action | Fill ordinary fields · Click page controls · Move between pages of your app (reading and pointing are always on) |
| Approval mode | `SegmentedControl` | "When visitors approve": Every action / Only changes |

```tsx
<Panel eyebrow="On your website" elevation={0}>
  <fieldset>
    <legend className="text-row font-semibold text-text">What it may do on your website</legend>
    <p className="mt-1 text-caption text-text-3">Reading the page and pointing at controls are always on.</p>
    {ACTION_TOOLS.map(({ tool, label }) => (
      <Checkbox key={tool} label={label} checked={tools.has(tool)} onChange={(e) => toggleTool(tool, e.target.checked)} />
    ))}
  </fieldset>
  <SegmentedControl<ApprovalMode> label="When visitors approve" value={approvalMode} onChange={setApprovalMode}
    options={[{ value: "every_action", label: "Every action" }, { value: "consequential_only", label: "Only changes" }]} />
  <p className="text-caption text-text-3">Ami never presses delete, send, pay, invite or cancel. The visitor does.</p>
</Panel>
```

## 5. Knowledge and the knowledge inspector

| Part | Component | Rule |
|---|---|---|
| Page | `PageHeader` "Business knowledge" | Choose a base, then its sources as rows: `docIcon`, title, kind · category, status chip |
| Empty | `EmptyState` | "A place for what your business knows." → "Create knowledge base"; then "Start with one useful source." → "Add your first source" |
| Add a source | `Dialog` + `SegmentedControl` | Upload document / Website URL / Write text; category Domain / Interface / Procedural. Body: "It stays private until you publish it." |
| Inspector | `Panel eyebrow="Source"` | `Notice` "Publish only what every website visitor may see. New versions stay private." Versions list: "Version n", status (Queued, Reading, Ready, Failed + reason, Cancelled), "Active for business" `Tag`, Private / Published chip, mono caption (date · passages · file · size) |
| Inspector actions | `Button` sm | Download original · Publish vN (confirm "Publish for all website visitors?") · Unpublish · Replace content · Remove source (confirm) |
| Access and testing | `Panel` "Choose who can use it" | Agents as `Checkbox`es; retrieval test, results as `CitationChip`s |
| Reading | Ami reading + status chip | `usePoll` while a version is processed; no bar shimmer |

## 6. Widget panel and on-page pointer

Built in `widget/src/` (vanilla TS, shadow root), not from `src/components/ui`. Same brand rules; token values inlined in `pilot-styles.ts`.

| Part | Rule |
|---|---|
| Launcher | 56px tile bottom-right, sprite inside, `aria-label` names Ami |
| Consent card | Says what is used (published knowledge + a redacted view of the page, sent to the business's AI provider). Mode: "Guide me — I perform the steps" / "Do it for me — I approve changes". Consent checkbox, then "Start assistant" |
| Answer | Text, then "Answer sources" (published passages or a quote of the page). No source → say so plainly |
| Pointer | Ami 3× beside the named control, one sun ring around it (`pointer.ts`); flips sides when there is no room; follows on scroll; `aria-hidden` |
| Approval card | "Approval needed": what changes, new value, "Exact action details"; "Approve action" (primary) / "Reject action" |
| Final step card | "Your final step": critical control (delete, send, pay, invite, cancel) handed back; Ami points, the visitor presses |
| Status line | "Working on your request", "Waiting for your approval", "Checking the result", "Left the final step to you" |
| Never | Passwords, card numbers, government IDs, one-time codes; pages outside the allowed origins |

## 7. Model providers and workspace settings

| Screen | Components |
|---|---|
| Model providers | `PageHeader` hint "Choose who powers your agents. Keys never reach visitors."; empty "Choose your first provider" (OpenAI / Anthropic); one `Panel` per connection: Active `StatusChip` or Revoked `Tag`, provider and "Business API key" `Tag`s, mono key hint; test connection, models, revoke (`Confirm`) |
| Workspace settings | `PageHeader` "Workspace settings"; `Panel eyebrow="Workspace"`: name `TextField`, ownership details in a `dl`; one save action |

`Surface texture="none"` or `subtle`, `Panel` per section, `max-w-copy` column.

## 8. Deployments, install snippet and executions

| Part | Component | Rule |
|---|---|---|
| Deployments list | `PageHeader` "Website deployments" | Empty → `EmptyState` → "New deployment" (or "Create an agent first") |
| New deployment | `Dialog` | Name, agent `Select`, allowed origins (exact, 1–10). Body "Visitors only get knowledge you have published." |
| Deployment | `Tabs` | Users and limits · App map · Install |
| Install | Numbered steps | 1 "Copy your installation snippet": mono code block + "Copy snippet" (toast "Snippet copied") → paste on the site → open an allowed origin |
| App map | Rows | Learned screens and controls with risk tiers: Routine · Needs approval · You press it |
| Executions list | `PageHeader` "Execution history" + filter `Select` | Empty → "Your first conversation starts here." → "Install on your website" |
| Execution details | `Panel eyebrow="Execution details"` | Status title, "Close details"; "Visitor asked" + summary; mono caption (model calls · input tokens · started); Approval requests; Steps (mono number, risk chip, "handed back", "Verified"); Execution events timeline (mono time, 1 + 3 cols); Retrieved sources as chips; live ones poll |
| Usage | `PageHeader` "Usage" | Real counts in a `dl` (mono); cost only as an estimate when prices are configured; empty "No model activity yet." |

```tsx
<ol className="flex flex-col">
  {events.map((ev) => (
    <li key={ev.id} className="grid grid-cols-4 gap-3 border-b border-border py-2 last:border-b-0">
      <time dateTime={ev.created_at} className="font-mono text-caption nums text-text-3">{timeOnly(ev.created_at)}</time>
      <p className="col-span-3 text-label font-semibold text-text">{EVENT[ev.type]}</p>
    </li>
  ))}
</ol>
```

## 9. Dialog, toast, notice

| Need | Component | Rule |
|---|---|---|
| Confirm a destructive action | `Dialog` (or `Confirm` from `src/web/ui.tsx`) | Title ≤ 6 words, one line body, primary names the action ("Revoke", "Remove source"), `z-dialog` over `z-scrim` |
| Quick confirmation | `const t = useToast()` → `t.show("Snippet copied")` + `<Toast {...t.props} />` | `role="status"`, no focus steal, `z-toast`, auto-hides |
| Inline info or warning | `Notice` | In the flow, never floating; `Icon.info` |
| Failure with a fix | `ErrorNotice` | `MOMENT_POSE.failed`, "Try again", no halo |

## 10. Empty, error, loading per screen

Loading is always Ami's moment (`Loading` from `src/web/ui.tsx`: `thinking` 3× + one line). Never a shimmer, skeleton or spinner block.

| Screen | Loading | Empty | Error |
|---|---|---|---|
| Overview | `Loading` | Get started steps, Ami pointing at "Continue setup" (the halo) | `ErrorNotice` "Workspace summary is unavailable." |
| Agents | `Loading` | "Tell Ami what your visitors need." → "Design an agent with Ami" | `ErrorNotice` |
| Agent studio | Ami thinking 2× + "Drafting your agent…" | Ami waving + example requests | `ErrorNotice` "The agent wasn't saved." |
| Model providers | `Loading` | "Choose your first provider" | `ErrorNotice` with the provider's reason |
| Knowledge | Reading chip + Ami reading | "A place for what your business knows." / "Start with one useful source." | Version Failed + reason; `ErrorNotice` |
| Deployments | `Loading` | `EmptyState` → "New deployment" | `ErrorNotice` "Deployments could not be loaded." |
| Executions | `Loading`; "Opening this execution…" | "Your first conversation starts here." | `ErrorNotice` |
| Usage | `Loading` | "No model activity yet." | `ErrorNotice` |
| Widget | Status line | Consent card | "Could not complete this request"; no source → says so |

## 11. Z-index scale

`z-base` < `z-raised` (cards on hover) < `z-sticky` (sidebar, headers) < `z-scrim` < `z-dialog` < `z-toast` < `z-overlay` (Ami and the halo above page content in scenes). Never `z-[…]` or raw numbers in the dashboard; the widget manages its own stacking inside its shadow root.

## 12. Data formatting

| Data | Helper | Shape |
|---|---|---|
| Counts | `fmtNumber` (`src/web/ui.tsx`), `plural` (`knowledge-shared.tsx`) | `1,204 passages` |
| Tokens | `fmtNumber` | `12,480 input tokens` |
| Cost | `fmtUsd` | Estimated, only when prices are configured |
| Sizes | `fmtBytes` | `3.6 MB` |
| Dates | `fmtDate` | Short, sentence case |
| Sources | Source title + page or heading | `Pricing guide · p. 4` |

All numbers `font-mono nums`. Never format by hand. No latency or speed claims.

## 13. Focus and keyboard

| Situation | Behavior |
|---|---|
| Dialog | Traps focus; Esc closes; focus returns to the opener |
| Welcome tour | On slide change, focus moves to the H1 (`tabIndex={-1}`) |
| Details panels | Execution details and the knowledge inspector take focus when opened |
| Widget | Opening focuses the question field; Esc closes and returns focus to the launcher; log is `aria-live="polite"` |
| Toast | `role="status"`, never focused |
| Tabs, SegmentedControl | Arrow keys move, Tab leaves |

## 14. Page transitions

| Change | Motion |
|---|---|
| Route mount | `pageIn(el)`: rise 8px + fade, 220ms |
| Welcome tour slide | `stepIn(el, dir)`, `dir` = 1 forward, -1 back |
| Nav switch | Crossfade only, no slide |
| Lists | `staggerIn`, max 4 items |
| Reduced motion | 80ms opacity only |

## 15. Logo

| Item | Rule |
|---|---|
| Head mark | Sprite rows 0–10, arm stub removed, `public/brand/logo/headmark.svg` |
| Lockup | Head mark + "Ami" (Bricolage 800), caps = head height, gap 4 cells: `wordmark-light.svg` / `wordmark-dark.svg`, `Wordmark` in the app |
| Clearspace | 4 head-mark cells on every side |
| Min size | Head mark 24px wide |
| Tiles | `headmark-ink-tile.svg` (dark), `headmark-paper-tile.svg` (light), radius 22 at 96 |
| Favicon, app icon | `public/brand/favicon.svg` (in `index.html`); `docs/brand/app-icon-1024.png`, ink tile 824 in 1024 |
| Never | Recolor, outline, rotate, stretch, add effects, set on a busy texture |

## 16. Marketing, video, slides

| Surface | Recipe |
|---|---|
| Hero (1440) | `Surface texture="footprints"` + a `canopy-corner` branch (or an ink hero). Left 7 cols: `text-hero` ≤ 6 words, 1–2 line subline, primary, caption "Answers come from what you publish." Right 5 cols: real capture of a business's site, one halo on a control, ami 12× beside it, the widget panel overlapping the bottom edge |
| Features | One worked example per feature (text + real screenshot, alternating). `Kw` chips and `Steps` instead of paragraphs. No card grids |
| Transitions | `dither-fade` band, never a gradient |
| Video title | `plateStyle("point", "dark")`, ami 16× left third, title ≤ 2 lines, "Gets mo na." pixel badge. `docs/brand/video.md` |
| Slides | 16:9, one idea, title ≤ 6 words, real screenshots, real numbers only, one ami pointing at the key element |
