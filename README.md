# Ami

> **New to the team?** Start with the [onboarding guide](docs/onboarding/README.md). It walks you through setup, running Ami, Claude Code and your first pull request, step by step.

**Teach Ami how your business works. Let it help your visitors.** *Gets mo na.*

![Ami inside Ledgerly, the demo invoicing app: a visitor asked "How do I create an invoice?" and Ami points at the New invoice button with a short step card](docs/brand/ami-guiding-ledgerly.png)

Ami is a multi-tenant web platform that adds an AI helper to a business's own website or web app. A business connects its own OpenAI or Anthropic key, designs an agent, publishes what it knows, and pastes one script tag into its site. Visitors ask in their own words; Ami answers from the business's published knowledge with citations, points at the exact control on the page, and, with the visitor's approval, can fill fields, click and move between pages. Anything that sends, pays, deletes, invites or cancels is always handed back for the visitor to press.

Ami runs on **Supabase**: Postgres with row-level security, Auth, Storage, Vault and Edge Functions.

## Links

| What | Link |
|---|---|
| Ami dashboard (live) | [ami-blue-phi.vercel.app](https://ami-blue-phi.vercel.app) · [Sign up](https://ami-blue-phi.vercel.app/sign-up) · [Sign in](https://ami-blue-phi.vercel.app/sign-in) |
| Demo SaaS with Ami installed (Codebit for micro:bit) | [microbit-ami.vercel.app](https://microbit-ami.vercel.app) |
| Widget script | `https://ami-blue-phi.vercel.app/widget/ami.js` |
| Widget API (Supabase Edge Function) | `https://ohyjmfttqwqnmdzmrtvc.supabase.co/functions/v1/widget` |
| Architecture diagrams | [Architecture](#architecture) · [draw.io source](docs/architecture/ami-architecture.drawio) · [docs/architecture.md](docs/architecture.md) |
| Product and design | [PRODUCT.md](PRODUCT.md) · [DESIGN.md](DESIGN.md) · [Design system](docs/ami-design-system.md) |
| Onboarding | [docs/onboarding](docs/onboarding/README.md) |

## How it works

1. **Sign up and create a workspace.** Email + password (Supabase Auth), a six-slide welcome tour, then name the workspace. Workspaces have owners, admins and members (members are read-only).
2. **Connect a model provider.** Paste an OpenAI or Anthropic API key. It is checked with the provider, stored in Supabase Vault and only ever read by Edge Functions.
3. **Design an agent.** In the agent studio an AI drafts the name, description, instructions, communication style, allowed website actions and approval mode from a plain-language description; you edit and save. Pick its planning model and session limits.
4. **Add knowledge (optional).** Upload several documents at once (PDF, DOCX, PPTX, Markdown, text; up to 25 MB each, three uploading at a time), crawl a help site, or write text. Each source keeps immutable versions; a version is read, split into passages and embedded, and its extracted text can be viewed. Publish a version to make it visible to website visitors. Attach up to five knowledge bases to an agent in the agent studio, or drop files there to create the agent's own base. Without knowledge, Ami answers from its instructions and the website it is installed on.
5. **Install on your website.** Create a deployment with the allowed origins and paste the snippet before `</body>`:
   ```html
   <script src="https://<your-ami-dashboard>/widget/ami.js"
           data-agent="<public id>" data-ami-api="https://<project>.supabase.co/functions/v1/widget" defer></script>
   ```
6. **Watch it work.** Every visitor task is an execution with steps, approvals, events and citations; model usage is recorded per call.

## Architecture

![Ami system architecture: the web dashboard on Vercel, the widget on the business's website, and the Supabase project (Auth, Edge Functions, Postgres with pgvector, Vault, Storage, embeddings) calling OpenAI and Anthropic](docs/architecture/ami-architecture-1-system.drawio.png)

<details>
<summary><b>What happens when a visitor asks</b>: session, observe, plan, approve, act, verify, hand back</summary>

![Sequence of a visitor task: the widget starts a session, observes the page, the widget function retrieves published knowledge and asks the model for one step, the visitor approves, the widget acts and the function verifies the result](docs/architecture/ami-architecture-2-visitor-task-flow.drawio.png)

</details>

<details>
<summary><b>Data model</b>: every table, grouped by domain, with its foreign keys</summary>

![Postgres data model: workspaces, providers and usage, agents and knowledge, and the website runtime tables with their relationships](docs/architecture/ami-architecture-3-data-model.drawio.png)

</details>

The images open directly in [draw.io](https://app.diagrams.net) because each PNG embeds its diagram. The source is [docs/architecture/ami-architecture.drawio](docs/architecture/ami-architecture.drawio) (three pages); see [docs/architecture/README.md](docs/architecture/README.md) to change it.

| Part | Where | What |
|---|---|---|
| Web dashboard | `src/web/` (React 19, Vite, Tailwind 4) | Auth, welcome tour, Overview, Agents + studio, Model providers, Knowledge, Website deployments, Executions, Usage, Workspace settings |
| Brand kit | `src/brand/`, `src/components/ui/` | Tokens, Ami mascot, icons, motion, UI primitives |
| Database | `supabase/migrations/` | Workspaces, members, providers, agents, knowledge (pgvector), deployments, executions, usage — all row-level security |
| Edge Functions | `supabase/functions/` | `providers`, `agents-assist`, `knowledge` (ingestion + retrieval test), `widget` (public protocol + planner) |
| Website widget | `widget/` | Embeddable script (`ami.js`), built into `supabase/functions/widget/` |
| Demo site | `demo/index.html` | A sample barangay services page to try the widget on |

Details: [docs/architecture.md](docs/architecture.md). Product: [PRODUCT.md](PRODUCT.md). Design: [DESIGN.md](DESIGN.md).

## Run it locally

Requirements: Node.js 22.12+ (Vite 8, Vitest 5 and concurrently 10 refuse older versions).

```sh
npm install
npm --prefix demo-saas install   # demo SaaS deps (once)
cp .env.example .env    # fill in the two values below
npm run dev             # dashboard :3917 + demo SaaS :5500
```

`.env`:

```
VITE_SUPABASE_URL=https://<project>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon key>          # public; row-level security protects the data
```

| Script | Does |
|---|---|
| `npm run dev` | Dashboard (port 3917) and demo SaaS (port 5500) together |
| `npm run dev:ami` | Dashboard only |
| `npm run dev:saas` | Demo SaaS only |
| `npm run build` | Typecheck and build the dashboard to `dist/` |
| `npm run build:widget` | Build the widget and copy it to `public/widget/ami.js` (served with the dashboard) |
| `npm test` | Vitest (the web app has no tests yet) |

## Demo SaaS (Codebit for micro:bit)

`demo-saas/` is Codebit, a block and code editor for the BBC micro:bit modelled on the MakeCode for micro:bit editor (Vite + React 19 + TypeScript, Blockly and Monaco). It is a realistic host page for the Ami widget, with plenty of real controls to point at: a toolbox with drag-and-drop blocks, Blocks/JavaScript/Python views, a running micro:bit simulator (two boards for radio programs), tutorials, and project dialogs. It has real URL routes (`/` home, `/editor` for the current project, `/editor#pub:...` share links) and keeps every project in localStorage, so agent actions are easy to verify. Details: [demo-saas/README.md](demo-saas/README.md).

```sh
npm --prefix demo-saas install
npm run dev                                # or npm run dev:saas; http://localhost:5500
```

Ami is installed the same way a customer would do it: the widget `<script>` snippet is pasted at the end of `demo-saas/index.html`. To point Codebit at your own deployment, replace that snippet with the one from **Install on your website** in your Ami dashboard. Access control lives on Ami's side (the deployment's allowed origins and rate limits), not in the host page.

Settings > Reset clears the local projects and settings (every `mb.*` key).

## Supabase setup

1. Apply `supabase/migrations/0005…0011` in order (0003 and 0004 are history of the project's first schema). Step-by-step: [onboarding Module 2](docs/onboarding/02-supabase-vercel-mcp.md).
2. Deploy the Edge Functions in `supabase/functions/` (`providers`, `agents-assist`, `knowledge`, `widget`). They use the built-in `SUPABASE_URL`, `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY`. Optional secrets:
   - `MODEL_CATALOG`: JSON list of `{provider, id, capabilities, input_per_mtok_usd, output_per_mtok_usd, …}` to override capabilities and price usage. Without prices, costs show as not priced.
   - `WIDGET_PEPPER`: secret used to derive visitor keys (defaults to a value derived from the service role key).

   Ami credits (connections that run on Ami's own provider key instead of the business's) also need:
   - `AMI_OPENAI_API_KEY` and/or `AMI_ANTHROPIC_API_KEY`: Ami's provider keys. Without one, Ami credits are unavailable for that provider.
   - `MODEL_CATALOG` with `input_per_mtok_usd`, `output_per_mtok_usd` (and ideally `context_window`, cache prices) for every model offered on Ami credits. Only priced models can be used with Ami credits.

   Grant credits to a workspace (amounts in micro-USD; `5000000` = $5), from the SQL editor or any service-role connection:

   ```sql
   select public.grant_ami_credits('<org id>', 5000000, 'trial');
   ```

   Each call on Ami credits reserves its worst-case cost first (full context window plus maximum output), then settles the actual cost. A workspace with too little balance gets "This workspace is out of Ami credits."
3. Auth: enable email confirmation for production (Authentication → Sign In / Providers → Email).

## Status

- Built: everything above, with safety rules in the widget runtime (origin allowlist, hashed session tokens, deterministic risk tiers, digest-bound approvals that expire in 5 minutes, critical actions handed back, verification against fresh page observations, citations only from published knowledge).
- Not yet: site secrets for signed-in visitors (so "Accept signed-in users only" stays off), reindex, clearing the whole app map, editing per-model fallbacks, invites and team management, automated tests for the web app.
- Embeddings use Supabase's built-in `gte-small` (384 dimensions); no key is needed for them.
