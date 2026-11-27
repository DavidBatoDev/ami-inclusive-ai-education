# Lexicon (agent version)

Full version: `docs/brand/lexicon.md`. Strings in code: `src/brand/lexicon.ts` (`T` = English UI chrome; `say.en` / `say.tl` / `linesFor(lang)` = Ami's own lines; `sourceLabel(doc, page)`). `MEASURED`, `PLACE`, `latencyLine` and the "on this Mac" strings in it are desktop-era: don't use them. Icons: `src/brand/icons.ts` (`Icon.<key>`, `ICON_PROPS`, `docIcon(name)`), rationale `docs/brand/icons.md`.

**Import strings and icons. Don't retype or pick your own.**

## Keywords

Is: **beside, pointing, grounded, honest, patient, Pinoy, pixel-plain** ("On this Mac" is retired; `T.keywords` still has it). Is not: magic, autonomous, stealthy, cute at the user's expense.
Tagline "Gets mo na." Product line "Teach Ami how your business works. Let it help your visitors." Trust line "Answers come from what you publish."

## Use this → never this

| Use | Never |
|---|---|
| Ami (product and mascot) | the ami (in UI), mascot, bot, buddy |
| website helper (category), "a helper inside your website" | AI assistant, copilot, chatbot, bot, desktop helper |
| agent | assistant, helper, copilot, persona, profile, preset, mode |
| workspace (holds agents, knowledge, websites, members) | organization, org, account, tenant (in UI) |
| model provider, connection, "your API key" (OpenAI, Anthropic) | LLM, backend, engine, AI service |
| knowledge base | library, docs, folder, collection, KB |
| source (a document, website or text in a knowledge base), version | file (as the concept), doc, attachment, chunk |
| publish / Published / Private | go live, deploy (for knowledge), public |
| passage (meta only) | chunk, snippet, segment, embedding |
| source chip (`Pricing guide · p. 4`) | citation (in UI), reference, footnote |
| answer | response, reply, output, result, message |
| question | prompt, query, message, input |
| deployment, install snippet, allowed origins | embed code, integration, plugin |
| visitor | end user, customer (for the person using the widget), lead |
| execution, step, approval request | run, job, trace (in UI) |
| point (Ami points); approve / Approve action; hand back / "Your final step" | highlight, guide, autopilot, "I'll do it" |
| target / halo (internal); name the element in UI | hotspot, highlight, spotlight, glow |
| widget, launcher, panel, pointer (internal) | popup, HUD, chat bubble, bot |
| Processing (Reading for versions) / Ready / Failed: {reason} | Loading, Indexing, Done, Complete, Error, Oops |
| Reading this page... / Working on your request | Generating, bouncing dots |
| I don't know. It's not in what this business has published. | any invented source |
| Answers come from what you publish. | Nothing leaves this Mac, 100% private, runs locally, on-device, secure by design, any other privacy wording |
| Real counts in mono (`3 model calls`, `1,204 passages`); cost as an estimate | instant, real-time, latency or speed claims, any unmeasured number |
| Workspace settings; Theme: Light / Dark / System | Preferences, Options, Appearance |

## Buttons

Sign in · Create account · Show me how · Next · Create my workspace · Continue setup · Create agent · Design an agent with Ami · Open in studio · Draft agent · Update · Connect provider · Create knowledge base · Add your first source · Publish v{n} · Unpublish · Remove source · New deployment · Copy snippet · Install on your website · Close details · Approve action · Reject action · Cancel task · Try again · Delete.
Never: Send (alone, for a question), Submit, OK, Retry, Launch, Skip, Maybe later, Let's go.

## Rules

- **Show, don't tell:** headline ≤ 6 words; body ≤ 1 line in app (~60 ch), ≤ 2 in marketing. Longer becomes `Kw` chips (max 3 per block), `Steps`, a diagram or motion. No paragraphs in explainer or pitch UI.
- Sentence case. Title case only for proper names (Ami, OpenAI, Anthropic, Supabase).
- Answers: action → reason → source; name the element in words.
- No emoji; no "!".
- Taglish only for Ami's own lines to visitors, when the agent's instructions ask for it; dashboard chrome stays English.
- Ami says "I" in answers; UI talks about Ami in third person; the user is "you".
- Never claim anything runs or stays on a device: data is in the business's workspace and model calls go to its own provider.
- Banned: AI-powered, AI assistant, copilot, magic, smart, seamless, supercharge, unleash, revolutionize, game-changer, cutting-edge, effortless, intelligent, agentic, autopilot, Oops!, Something went wrong, Let's dive in, Welcome aboard.
- Icons: one pixel icon per concept from `Icon` (never a smooth line-icon package); never Sparkles, Wand, Stars, Bot, Brain, Cpu, Zap, Rocket, cursor or hand pointers. The mascot stands for Ami, pointing, thinking and speaking.
