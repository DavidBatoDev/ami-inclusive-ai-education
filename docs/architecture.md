# Ami architecture

Implementation contract for the web platform. Product: [PRODUCT.md](../PRODUCT.md). Design: [ami-design-system.md](ami-design-system.md).

## Layers

```mermaid
flowchart LR
  B[Business dashboard<br/>src/web] -->|supabase-js, RLS| DB[(Postgres + pgvector)]
  B -->|functions.invoke| EF[Edge Functions]
  B -->|upload| ST[Storage: knowledge]
  W[Widget ami.js<br/>on the business site] -->|public protocol| WF[widget function]
  EF --> DB
  WF --> DB
  EF --> V[Vault: provider keys]
  WF --> V
  EF --> LLM[OpenAI / Anthropic]
  WF --> LLM
  EF --> EMB[gte-small embeddings]
  WF --> EMB
```

- **Dashboard → tables:** reads and simple writes go straight to Postgres as the signed-in user. Row-level security scopes every row to workspaces the user belongs to (`private.is_member / is_admin / is_owner`).
- **Dashboard → Edge Functions:** anything needing a secret, a model or embeddings. Functions verify the caller's JWT and role, then use the service role.
- **Widget → `widget` function:** the public plane. No Supabase session; the function enforces the origin allowlist and the visitor session token itself.

## Data model (`supabase/migrations/0005–0007`)

| Domain | Tables |
|---|---|
| Workspaces | `organizations`, `organization_members` (owner/admin/member), `audit_records`; RPC `create_organization` makes the caller owner |
| Providers | `provider_connections` (key in Vault via `credential_secret_id`, hidden from browsers by column grants) |
| Agents | `agents` (limits, permission policy, model routes as JSON; a trigger rejects routes to revoked or foreign connections) |
| Knowledge | `knowledge_bases`, `knowledge_sources` (active + published version), `knowledge_versions` (immutable), `knowledge_chunks` (`vector(384)`, generated `tsvector`), `agent_knowledge_bindings`; RPCs `set_source_publication`, `match_knowledge` |
| Website | `deployments`, `deployment_secrets`, `visitor_sessions`, `visitor_daily_usage`, `executions`, `execution_steps`, `execution_approvals`, `execution_events`, `app_screens`, `app_controls` |
| Usage | `usage_records`, `usage_budgets`, `credit_grants` |

Ids are prefixed strings (`org_…`, `agt_…`, `kv_…`). Composite `(org_id, id)` foreign keys stop cross-workspace references. Storage bucket `knowledge` is private; paths are `<org>/<source>/<version>/<file>`.

## Ami credits

A provider connection has a `funding_source`: `byok` (the business's key, in Vault) or `platform` (Ami credits: Ami's key from `AMI_OPENAI_API_KEY` / `AMI_ANTHROPIC_API_KEY`, no stored credential). Only models priced in `MODEL_CATALOG` can run on Ami credits. Operators add credits with `grant_ami_credits` (service role only), which writes `credit_grants` and raises `usage_budgets.granted_micro_usd`. Before each call the gateway (`_shared/llm.ts`) reserves the worst case with `reserve_credits` (402 if the balance is short); afterwards `settle_credits` releases the reservation and charges the actual cost. A rejected request is released at no charge; a network failure after sending is charged the reservation as an estimate. The `CHECK spent + reserved <= granted` always holds.

## Edge Functions (`supabase/functions/`)

| Function | Actions |
|---|---|
| `providers` | `create` (validates the key by listing models), `update`, `revoke`, `test`, `models` |
| `agents-assist` | Draft/revise an agent with one `propose_agent` tool call |
| `knowledge` | `create_source`, `new_version`, `ingest`, `cancel`, `delete_source`, `search` |
| `widget` | `GET /ami.js`; `POST /api/public/v1/deployments/:public_id/…` sessions, tasks, poll, cancel, observe, approvals, command claim/result, handoff |

Shared: `_shared/http.ts` (CORS, auth, roles), `_shared/vault.ts`, `_shared/llm.ts` (OpenAI Responses API / Anthropic Messages API, one tool call, usage rows), `_shared/knowledge.ts` (extraction, chunking, crawl, embeddings).

## Knowledge pipeline

Extract (PDF per page, DOCX by headings, Markdown by headings, website crawl: same origin and path prefix, depth ≤3, ≤30 pages, robots.txt, private addresses blocked) → split into passages ≤1,400 characters on line then word boundaries → embed with `gte-small` → store chunks → mark the version succeeded and make it active (publication is never inherited). A failed version leaves the previous active version in place.

Retrieval (`match_knowledge`): candidates scoped to the agent's bases and active versions (visitors: published only), optional category/application/page filters; top 64 by cosine distance (< 0.75) and top 64 by full-text rank, fused with 1/(60 + rank).

## Widget runtime

Session: allowed origin, optional signed identity, rate limits (10 sessions / 10 min, 20 tasks per session, 10 live tasks per workspace, daily runs per visitor). Token stored as a SHA-256 hash.

Planning turn: retrieve published passages → one model call with the planner prompt and tools (`read_page`, `point_at`, `form_input`, `left_click`, `navigate`, `confirm_outcome`, `finish`, limited to the agent's allowed tools) → validate:

- Targets must be on the observed page; sensitive fields are refused.
- Risk = the higher of deterministic rules (labels, roles, forms) and the model's declared intent. Critical → handoff (visitor presses it).
- Actions create a step and an approval bound to an action digest (5-minute expiry); "only changes" mode auto-approves safe steps by policy.
- Claim re-checks approval, consent and the agent's policy digest; results are verified against a fresh observation (safe miss → note, consequential miss → uncertain, never repeated).
- `finish` citations must come from this turn's passages and page quotes must appear in pages seen.

## Environment

Browser: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`. Functions: built-ins plus optional `MODEL_CATALOG`, `WIDGET_PEPPER`; for Ami credits `AMI_OPENAI_API_KEY`, `AMI_ANTHROPIC_API_KEY` and priced `MODEL_CATALOG` entries.
