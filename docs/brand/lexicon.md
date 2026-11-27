# Ami lexicon

One word per thing. This file is the controlled vocabulary for the dashboard, the widget, the welcome tour, marketing, slides, the pitch and the demo video. When a word here disagrees with older copy, this file wins and the older copy gets fixed.

- Code: `src/brand/lexicon.ts` (`T` for UI chrome, `say.en` / `say.tl` for Ami's own lines, plus `sourceLabel`); dashboard formatters `fmtDate`, `fmtNumber`, `fmtUsd`, `fmtBytes` in `src/web/ui.tsx`. Import strings; don't retype them. `MEASURED`, `PLACE`, `latencyLine` and the "on this Mac" strings in `lexicon.ts` are left over from the desktop app: don't use them.
- Icons: `src/brand/icons.ts`, explained in `docs/brand/icons.md`.
- Agent short version: `.claude/skills/ami-brand/references/lexicon.md`.
- Voice and Taglish rules: `docs/ami-design-system.md` §11, `.claude/skills/ami-brand/references/voice.md`.

---

## 1. Brand keywords

**Positioning line:** A helper inside your website. Answers come from what you publish.
**Tagline:** Gets mo na. ("Now you get it.")
**Product line:** Teach Ami how your business works. Let it help your visitors.
**Trust line:** Answers come from what you publish.
**North star:** The helper at your elbow.

### What Ami is

| Keyword | Meaning | In UI | In copy | In motion |
|---|---|---|---|---|
| **Beside** | Help sits next to the work, never on top of it. The visitor's page is the hero. | Ami lands beside the control; the ring surrounds it; the widget panel never covers it. | "the **Book appointment** button at the top right": always names the place. | Flight that stops short of the target. |
| **Pointing** | Ami shows the way and explains. With approval it can fill, click or move pages; the last click on anything critical is the visitor's. | One sun halo on one element. Approval card before each change; "Your final step" card for critical controls. | Action first: "Click **Book appointment**." Before acting: "I'll fill in your name. Approve?" | Ami → halo → words → source, in that order. |
| **Grounded** (replaces "On this Mac") | Answers come from what the business publishes, with sources. | Source chips under every grounded answer; Private / Published on every knowledge version. | "Answers come from what you publish." | No fake liveliness while it reads. |
| **Honest** | Only real numbers, only real sources, "I don't know" when it doesn't. Says plainly what is shared and with whom. | Mono counts from the workspace; consent card in the widget names what is sent to the business's AI provider. | "I don't know. It's not in what this business has published." | Halo pulses twice, then holds. |
| **Patient** | A calm officemate for owners setting it up and visitors new to doing this online. | 44px targets, plain labels, one primary button per screen. | Short sentences, no jargon, no blame. | Quick, calm UI (140–360ms). Nothing bounces except the ami. |
| **Pinoy** | Made for Filipino businesses and LGUs moving services online; Taglish is first-class in Ami's own lines. | An agent can answer visitors in English, Filipino or Taglish through its instructions. | English nouns for software, Filipino glue: "I-click mo ang **Submit**." | n/a |
| **Pixel-plain** | Paper, ink, one green creature, one yellow ring. | Integer-scaled sprite, flat surfaces, dither instead of gradients. | Silkscreen badge "Gets mo na." once, beside the ami. | Stepped sprite frames, pixel-snapped flight. |

### What Ami is not

| Not | Why |
|---|---|
| **Magic** | It reads published knowledge and a redacted view of the page, and calls the business's own model provider. Say how, not "magic". |
| **Autonomous** | It never acts without the visitor's approval (or the business's "Only changes" policy for routine steps), and never presses delete, send, pay, invite or cancel. No "agentic" or "autopilot" language. |
| **Local / offline** | Nothing runs on the device beyond the browser page. Data lives in the business's Supabase workspace; model calls go to the business's provider. Never claim data stays on a device or never leaves. |
| **Stealthy** | The widget and pointer are visible to the visitor. No "invisible", "undetectable", "hidden". |
| **Cute at the user's expense** | No "Oops!", no mascot jokes about mistakes, no waving ami next to an error. |

---

## 2. Canonical terms

Casing is exact. "UI" means words the user reads; "internal" means code, specs, tickets and team talk. Taglish examples apply only to Ami's own lines to visitors; dashboard chrome stays English.

### 2.1 Names and things

| Concept | Canonical term | Definition | Where it appears | Banned synonyms | English example | Taglish example |
|---|---|---|---|---|---|---|
| Product | **Ami** | The platform and the helper. Spelled Ami (decided Oct 9). From "ami" + "gets ko". | Everywhere. | AMI, Get Cko, "the app" in marketing | Ami answers from what you publish. | Sumasagot si Ami mula sa na-publish mo. |
| Mascot | **Ami** | The pixel sprite. Same name as the product, never a separate character name. | Widget launcher and pointer, empty states, welcome tour, video. | the ami (in UI), mascot (in UI), buddy, little guy, Cko, lizard, bot | Ami points at the **Submit** button. | Itinuturo ni Ami ang **Submit** button. |
| Category descriptor | **website helper** | What kind of thing Ami is, when a noun is needed: "a helper inside your website". | Marketing, README, pitch. | AI assistant, your AI assistant, copilot, chatbot, bot, AI companion, desktop helper | A helper inside your website. | n/a (marketing stays English) |
| Workspace | **workspace** | A business's space: agents, knowledge, model connections, deployments, members (owner, admin, member). | Welcome tour, sidebar switcher, Workspace settings. | organization, org, tenant, account, team space | Name your workspace. | n/a |
| Agent | **agent** | A configured helper: name, description, instructions, communication style, allowed website actions, approval mode, models, session limits. | Agents, agent studio, deployments. | assistant, helper, copilot, bot, persona, profile, preset (in UI) | Design an agent with Ami. | n/a |
| Agent studio | **Design with Ami** | The pane where Ami drafts or revises an agent from a plain-language request. One metered model call per request; nothing saves until Save. | Agent studio. | wizard, generator, AI builder, magic setup | Describe the job. Ami drafts it; you review every field. | n/a |
| Model provider | **model provider** / **connection** | The business's own OpenAI or Anthropic key, validated and stored server-side. | Model providers, agent studio. | LLM, engine, AI backend, API integration | Connect a model provider. | n/a |
| Knowledge base | **knowledge base** | A named collection of sources an agent can use. | Knowledge, agent access. | library, docs, files, folder, collection, corpus, KB (in UI), vault, memory | Create a knowledge base for your clinic FAQ. | n/a |
| Source | **source** | One document, website or written text in a knowledge base. Has versions. | Knowledge rows, inspector, "Add a source". | file (as the concept), doc, attachment, resource | Add a source. | n/a |
| Version | **version** | One immutable reading of a source. The active version is what the business tests; the published version is what visitors get. | Knowledge inspector. | revision, draft, snapshot | Publish v2. | n/a |
| Publish | **publish** / **Published** / **Private** | Make the active version available to website visitors, or keep it private. | Knowledge inspector. | go live, deploy (for knowledge), make public, share | Publish for all website visitors? | n/a |
| Passage | **passage** | A piece of a version, embedded for retrieval. | Version meta only ("61 passages"). | chunk, snippet, segment, embedding, vector, node | 61 passages | n/a |
| Source chip | **source** | The source and page or heading an answer came from: `Pricing guide · p. 4`. | Widget "Answer sources", execution details, retrieval test. | citation (in UI), reference, footnote, ref, evidence | Source: Pricing guide · p. 4 | (Pricing guide, p. 4) |
| Answer | **answer** | What Ami says back. Action, then reason, then source. | Widget. | response, reply, output, result, completion, generation | Ami's answer cites your FAQ. | May source ang sagot ni Ami mula sa FAQ ninyo. |
| Question | **question** | What the visitor asks. | Widget field, "Visitor asked" in executions. | prompt, query, input, command | Visitor asked | Ang tanong mo |
| Deployment | **deployment** | An agent installed on a website: name, agent, allowed origins, limits, install snippet. | Website deployments. | embed, integration, plugin, installation (as the noun) | New deployment | n/a |
| Install snippet | **installation snippet** | The script tag the business pastes on its site. | Install tab. | embed code, tracking code, widget code | Copy your installation snippet. | n/a |
| Allowed origins | **allowed origins** | The exact sites (1–10) where the widget works. | New deployment. | whitelist, domains list | Add your site's origin. | n/a |
| Visitor | **visitor** | A person using the widget on the business's site. | Dashboard copy, executions. | end user, lead, customer (for the widget user) | Visitors only get knowledge you have published. | n/a |
| Execution | **execution** | One visitor request, from question to verified result, with steps, approvals, events and sources. | Executions. | run, job, trace, session (in UI) | Execution history | n/a |
| Target | **target** (internal) | The one element Ami points at; it wears the sun halo. In UI, name the element itself ("the **Submit** button"). | Specs, code (`target-halo`). | hotspot, highlight, selection, element (in UI), spot | Click **Submit** at the bottom. | I-click mo ang **Submit** sa baba. |
| Point (verb) | **point** | What Ami does at a target. | Copy, pitch, aria-labels. | highlight, guide, show, select, tap | Ami points; you press. | Si Ami ang tuturo, ikaw ang pipindot. |
| Halo | **halo** (internal) | The sun-yellow ring on the target. | Specs and code only. | glow, outline, spotlight | n/a | n/a |
| Widget | **widget** (internal) | Ami on the business's site: launcher, panel, pointer. Visitors never need the word; owners see "install the widget". | Code, specs, setup steps. | popup, HUD, chatbot, bubble, plugin | Install the widget on your site. | n/a |
| Approval | **approval** / **Approve action** / **Reject action** | The visitor's yes or no before Ami fills, clicks or moves pages. | Widget approval card, executions. | permission, confirm, allow | Approval needed | Okay lang? |
| Hand back | **Your final step** | A critical control (delete, send, pay, invite, cancel) Ami points at but leaves for the visitor to press. | Widget card, executions ("handed back"). | blocked, restricted, not allowed | Your turn: press **Submit** when it looks right. | Ikaw na: i-press mo ang **Submit** kapag tama na. |
| Instructions | **instructions** | The agent's plain-language rules. | Agent studio. | system prompt, prompt, persona, rules (alone) | Tell Ami how to help. | n/a |

### 2.2 Modes and approvals

| Concept | Canonical term | Definition | Where it appears | Banned synonyms | English example | Taglish example |
|---|---|---|---|---|---|---|
| Visitor mode, guiding | **Guide me — I perform the steps** | Ami answers and points; the visitor does everything. | Widget consent card. | read-only mode, passive mode | Guide me — I perform the steps | n/a |
| Visitor mode, acting | **Do it for me — I approve changes** | Ami may fill, click and move pages after the visitor approves; critical controls stay the visitor's. | Widget consent card. | autopilot, auto mode, agent mode | Do it for me — I approve changes | n/a |
| Approval mode | **Every action** / **Only changes** | The business's setting: approve each step, or let routine steps run and approve saving and submitting. | Agent studio "When visitors approve". | strict / lax, manual / auto | Only changes | n/a |
| Risk tier | **Routine** / **Needs approval** / **You press it** | How a learned control is treated. | Deployment app map, execution steps ("Visitor presses it"). | low / medium / high risk, safe / unsafe | You press it | n/a |

### 2.3 Status, trust and numbers

| Concept | Canonical term | Definition | Where it appears | Banned synonyms | English example | Taglish example |
|---|---|---|---|---|---|---|
| Working | **Processing** (versions: **Reading**, **Queued**) | A source version is being read and embedded. | Status chips. | Loading, Indexing, Importing, Syncing, Analyzing | Reading | Reading |
| Done | **Ready** | Usable now. | Status chip. | Done, Complete, Indexed, Success, Synced | Ready | Ready |
| Error | **Failed** + reason | Did not work; always followed by the reason. `Failed: scanned PDF`. | Status chip. | Error, Oops, Something went wrong, Problem, Broken | Failed: scanned PDF | Failed: scanned PDF |
| Visibility | **Private** / **Published** | Whether visitors can get a version. | Knowledge inspector. | Draft / Live, Hidden / Public | Published | Published |
| Thinking | (the thinking pose) + a status line | Ami is reading the page or knowledge. | Widget status, agent studio. | Generating, bouncing dots | Reading this page... | Binabasa ko ang page na ito... |
| No source found | **I don't know** | The honest answer when nothing published matches. | Answer text. | "I'm not sure, but...", any invented source | I don't know. It's not in what this business has published. | Hindi ko alam. Wala ito sa na-publish ng business na ito. |
| Trust line | **Answers come from what you publish.** | The one sentence about where answers come from. One wording only. True because visitors only get published knowledge. | Welcome tour, deployments, marketing. | Nothing leaves this Mac, 100% private, secure by design, runs locally, on-device, your data never leaves, any other privacy wording | Answers come from what you publish. | Galing sa na-publish mo ang mga sagot. |
| Numbers | **real counts** | Model calls, tokens, passages, executions from the workspace's records, mono, via the formatters. Cost only as an estimate when prices are configured. Missing renders nothing. | Usage, executions, knowledge meta, Overview. | instant, lightning-fast, real-time, up to, any latency claim | 3 model calls · 12,480 input tokens | same |

### 2.4 Setup and settings

| Concept | Canonical term | Definition | Where it appears | Banned synonyms | English example | Taglish example |
|---|---|---|---|---|---|---|
| Account | **Sign in** / **Create account** / verify email / reset password | Email and password auth. | Auth screens. | Log in, Register, Sign on | Create account | n/a |
| First run | **welcome tour** (internal) | Six slides, then "Name your workspace." | Welcome. | onboarding wizard, intro, walkthrough (in UI) | Show me how | n/a |
| Setup steps | Connect a model → Give your agent a purpose → Add knowledge → Install the widget | The four steps to go live. | Welcome slide 5, Overview "Get started". | onboarding checklist, setup wizard | Four steps to go live. | n/a |
| Workspace settings | **Workspace settings** | Name and ownership details. | Nav. | Preferences, Options, Config, Admin | Workspace settings | n/a |
| Roles | **owner**, **admin**, **member** | Members are read-only. | Sidebar footer, settings. | superuser, viewer, editor | member access | n/a |
| Theme | **Theme**: Light, Dark, System | Color theme. | Welcome tour. | Appearance, Mode, Skin | System | n/a |

### 2.5 Actions (button labels)

Verb first, sentence case, no trailing period. Icon-only buttons use the same words as their `aria-label`.

| Action | Canonical label | Where | Banned | Note |
|---|---|---|---|---|
| Sign in / up | **Sign in**, **Create account** | Auth | Log in, Register, Submit | |
| Start setup | **Show me how**, **Create my workspace**, **Continue setup** | Welcome tour, Overview | Get started!, Let's go | |
| Create agent | **Create agent** (header), **Design an agent with Ami** (empty state) | Agents | New AI, + Agent, Build an AI | Both open agent studio. |
| Draft | **Draft agent** / **Update** | Agent studio | Generate, Magic, Auto-fill | Each is one metered model call. |
| Connect a key | **Connect provider** | Model providers | Add API, Integrate | |
| Create knowledge base | **Create knowledge base** | Knowledge | Create library, Add KB | |
| Add a source | **Add a source** (dialog), **Add your first source** (empty state); options Upload document / Website URL / Write text | Knowledge | Import, Add files, Browse | "Upload" is allowed only for the file option: the file really is uploaded to the workspace. |
| Publish | **Publish v{n}**, **Unpublish** | Knowledge inspector | Go live, Deploy, Share | Confirm: "Publish for all website visitors?" |
| Remove | **Remove source** | Knowledge inspector | Delete source, Trash | "Remove" is for a source leaving a knowledge base. |
| New deployment | **New deployment** | Website deployments | Add website, Create embed | |
| Copy snippet | **Copy snippet** | Install tab | Copy code, Get embed | Toast: "Snippet copied". |
| Visitor approves | **Approve action** / **Reject action** | Widget | Allow, OK, Yes, Deny | |
| Visitor stops | **Cancel task** | Widget | Stop, Abort | |
| Close a panel | **Close details**, **Close source** | Executions, knowledge | Dismiss, X | |
| After an error | **Try again** | Error block | Retry, Reload, Refresh, Redo | Code and icon key stay `retry`. |
| Agent row | **Open in studio**, **Delete** (confirm "Delete agent") | Agents list | Edit agent, Configure, Clone | |

---

## 3. Decisions where the docs disagreed

| Conflict | Sources | Decision |
|---|---|---|
| "desktop helper" vs web product | v0.4 lexicon vs `PRODUCT.md` (web platform) | **website helper** ("a helper inside your website") from v0.5. "desktop helper" is retired. |
| Privacy line | v0.4 "Nothing leaves this Mac." vs the web product, where data lives in the business's Supabase workspace and model calls go to its provider | **Answers come from what you publish.** (v0.5). Any device or "never leaves" claim would be untrue, so it is banned. |
| "It points, never clicks" vs widget actions | v0.4 principle vs the widget's fill / click / navigate with approval | **The last click is yours.** Ami acts only with approval; critical controls are handed back. |
| Brand keyword "On this Mac" | v0.4 `T.keywords` | **Grounded**. `T.keywords` in code still says "On this Mac" and needs the same change. |
| "Upload" | v0.4 ban ("nothing is uploaded") vs the web, where files are uploaded to the workspace | Allowed only as the file option in "Add a source" ("Upload document"); the action is still **Add a source**. |
| "Start" vs "Start agent" | design system §8 / AgentCard vs voice.md | Retired with the desktop app; agents are designed, not started. |
| "Retry" vs "Try again" | design system §9.5 "retry button" vs ErrorBlock default | **Try again** on the button. The knowledge inspector still shows "Retry"; change it. |
| "library" | PRD R7 "large libraries" | **knowledge base**. "library" is banned even internally to avoid a second noun. |
| "citation" vs "source" | PRD R4/§8 "citation chip" vs answer copy | **source** in UI. `CitationChip` stays as a component name; "cite" is fine as a verb ("Ami can cite it"). |
| "assistant" | Earlier UI strings ("website assistant", "Start assistant", "Assistant model") vs this lexicon | **agent** or **Ami** in UI; "assistant" stays banned. The widget and agent studio still use it; fix as touched. |
| Mascot "Ami" vs "the ami" | design system §10 vs specs | **Ami** in all user-facing text. "the ami" or "the sprite" only in design and engineering docs about drawing it. |

---

## 4. Writing rules

1. **Sentence case** everywhere: buttons, headings, menu items, chips, slides, video titles. Exceptions are proper names only: Ami, OpenAI, Anthropic, Supabase.
2. **Verbs on buttons**, verb + object when the object isn't obvious: "Add a source", "Copy snippet". Never "OK", "Submit" (as a generic label), "Yes", "Let's go".
3. **Answers**: action → reason → source. Name the element in words ("the **Submit** button") so the halo is never the only signal.
4. **Numbers**: real only, from the workspace's records. Whole numbers for counts and tokens; `font-mono nums`. Pages: `p. 4`. Sizes: `3.6 MB`. Cost as an estimate, only when prices are configured. Never a number from marketing claims, never "up to", never a latency or speed claim.
5. **Trust**: "Answers come from what you publish." Never "local", "on-device", "offline", "on this Mac/PC", "never leaves" or "runs locally".
6. **Statuses** are one word: Processing (Reading, Queued), Ready, Failed, Cancelled; Private / Published. Failed always gets a reason.
7. **Errors**: what happened → what to do → Try again. Never blame the user, never "Oops!", never "Something went wrong".
8. **Banned words**: AI-powered, AI assistant, your AI assistant, copilot, magic, magical, smart (as a selling word), seamless, supercharge, unleash, revolutionize, game-changer, cutting-edge, effortless, intelligent, agentic, autopilot, Oops!, Something went wrong, Let's dive in, Welcome aboard.
9. **Punctuation**: no exclamation marks. No emoji. Ellipsis only on live status lines ("Drafting your agent…").
10. **Taglish**: only for Ami's own lines to visitors, when the agent's instructions ask for it. English nouns for software things (button, form, field, page, settings, document); standard verb forms `i-click`, `i-save`, `i-add`, `in-add`. No deep formal Filipino, no "lodi"/"petmalu".
11. **Show, don't tell**: headline ≤ 6 words; body ≤ 1 line (~60 ch) in the app, ≤ 2 lines in marketing. Anything longer becomes `Kw` keyword chips (max 3 per block), `Steps` (1→2→3), a diagram or motion. No paragraphs in explanatory or pitch UI: a business owner must get it at first glance.
12. **Numbers** come from the helpers: `fmtNumber`, `fmtUsd`, `fmtBytes`, `fmtDate`, `plural`, `sourceLabel`. Never format by hand.
13. **Pronouns**: Ami speaks as "I" in answers ("I can't find that on this page"). UI chrome talks about Ami in third person ("Ami drafts it; you review every field"). The user is "you"; never "we" for Ami.
