# Product

## Platform

- Web dashboard for businesses (desktop browser), React 19 + Vite + Tailwind 4.
- Backend: Supabase (Postgres with row-level security and pgvector, Auth, Storage, Vault, Edge Functions).
- Models: the business's own OpenAI or Anthropic key. Embeddings: Supabase `gte-small`.
- An embeddable widget (`ami.js`) that runs on the business's own website.

## Users

| User | Need |
|---|---|
| **Business owner / admin** | Put a trustworthy helper on their website without engineering work: connect a model, describe the job, publish what they know, paste a script |
| **Workspace member** | See the setup, knowledge and conversations (read-only) |
| **Website visitor** | "How do I…?" answered on the page they're on, with the right button pointed at, and help doing the routine steps |

Context: services across the Philippines are moving online fast (the E-Governance Act, RA 12254, requires agencies and LGUs to digitize), while many users are not confident online. A helper on the site itself — that points and explains, and leaves consequential clicks to the person — fits that gap.

## Product purpose

- **What:** an AI helper inside a business's own web app. It answers from published business knowledge with citations, points at controls, and can fill forms, click and navigate with approval.
- **Line:** *Teach Ami how your business works. Let it help your visitors.* — tagline **Gets mo na.**
- **Success:** a business goes from sign-up to a working helper on its site in about ten minutes (connect a model → give the agent a purpose → add knowledge → install the widget).

## Capabilities

| Area | Behavior |
|---|---|
| Accounts | Email + password, email verification, password reset. Workspaces with owner / admin / member roles; owners rename |
| Model providers | OpenAI or Anthropic, paid with the business's own API key (validated, stored in Vault, rotate key) or with Ami credits (Ami's key, priced models only). Test connection, list models with capabilities, revoke |
| Ami credits | Operator grants credits per workspace; each call reserves its worst case and settles the actual cost; balance (available, reserved, spent) on the Usage page |
| Agents | Name, description, instructions (≤16,000 chars), communication style, allowed website actions (read and point always; fill, click, navigate optional), approval mode (every action / only changes), model routes (planning is used at runtime), session limits |
| Agent studio | An AI drafts or revises the agent from a plain-language request (one metered model call per request); nothing is saved until Save |
| Knowledge | Bases (rename, delete with a clear confirmation); sources from files (PDF, DOCX, PPTX, MD, TXT ≤25 MB, many at once with a per-file queue), websites (same-site crawl ≤30 pages, robots.txt) or text; immutable versions; publish/unpublish the active version; view a version's extracted text by page, slide or section; attach up to 5 bases per agent in the agent studio (optional), including adding files there; retrieval test (hybrid semantic + full-text, fused by rank) |
| Website deployments | Name, agent, allowed origins (exact, 1–10); install snippet; daily runs per visitor; learned app map of screens and controls with risk tiers; revoke |
| Widget runtime | One model call per planning turn; answers cite published passages or quote the page; actions need approval (or policy approval for routine steps in "only changes" mode); critical controls are handed back; results are verified against a fresh page observation; never handles passwords, cards, government IDs or one-time codes |
| Executions | Every visitor task with status, steps, approvals, events and citations |
| Usage | Every model call recorded (tokens, cache, estimated cost when prices are configured) |

## Constraints

- The helper points and acts only on the business's own site (allowed origins), never elsewhere.
- Irreversible actions (delete, send, pay, invite, cancel, publish…) are always pressed by the visitor.
- Visitors see only **published** knowledge; the dashboard retrieval test searches all active content.
- Members are read-only. Provider keys never reach a browser.

