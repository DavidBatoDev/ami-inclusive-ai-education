// Data layer for the Ami web app (Supabase).
// Reads go straight to tables (row-level security scopes them to the caller's workspaces).
// Anything that needs secrets or a model runs in an Edge Function: providers, agents-assist, knowledge.
import { supabase } from "../lib/supabase";

export type Role = "owner" | "admin" | "member";
export type Provider = "openai" | "anthropic";
export type ToolName = "read_page" | "point_at" | "form_input" | "left_click" | "navigate";
export type ApprovalMode = "every_action" | "consequential_only";
export type Responsibility = "planning" | "response" | "retrieval" | "vision" | "workflow" | "recovery" | "verification";
export const RESPONSIBILITIES: Responsibility[] = ["planning", "response", "retrieval", "vision", "workflow", "recovery", "verification"];

export interface Organization { id: string; name: string; slug: string; created_at: string; role: Role }
export interface ProviderConnection {
  id: string; org_id: string; provider: Provider; funding_source: "byok" | "platform"; label: string; key_hint: string | null;
  discovered_models: string[]; catalog_checked_at: string | null; created_at: string; revoked_at: string | null;
}
export interface ModelInfo { id: string; capabilities: string[] }

/** The default everywhere a model is picked: OpenAI GPT-6 Luna (API id `gpt-6-luna`). */
export const DEFAULT_PROVIDER: Provider = "openai";
export const DEFAULT_MODEL = "gpt-6-luna";
export const DEFAULT_MODEL_LABEL = "GPT-6 Luna";

/**
 * Choose the preselected model from what a connection offers: GPT-6 Luna (or its dated snapshot)
 * when available, otherwise the first id. Returns "" for an empty list.
 */
export function pickDefaultModel(ids: readonly string[]): string {
  return ids.find((id) => id === DEFAULT_MODEL) ?? ids.find((id) => id.startsWith(`${DEFAULT_MODEL}-`)) ?? ids[0] ?? "";
}

/** Put the default model first so lists and pickers lead with it. */
export function sortDefaultFirst<T extends { id: string }>(models: readonly T[]): T[] {
  const rank = (id: string) => (id === DEFAULT_MODEL ? 0 : id.startsWith(`${DEFAULT_MODEL}-`) ? 1 : 2);
  return [...models].sort((a, b) => rank(a.id) - rank(b.id));
}
export interface ModelRoute { connection_id: string; model: string; parameters?: { temperature?: number; max_output_tokens?: number }; fallbacks?: { connection_id: string; model: string }[] }
export interface Agent {
  id: string; org_id: string; name: string; description: string; instructions: string; communication_style: string;
  execution_limits: { max_model_calls: number; max_input_tokens: number; max_steps: number };
  permission_policy: { require_approval_for_actions: true; allowed_tools: ToolName[]; approval_mode: ApprovalMode };
  model_routes: Partial<Record<Responsibility, ModelRoute>>;
  created_at: string; updated_at: string;
}
export type AgentDraft = Pick<Agent, "name" | "description" | "instructions" | "communication_style" | "execution_limits" | "permission_policy" | "model_routes">;
export interface AgentSuggestion {
  summary: string; name: string; description: string; instructions: string; communication_style: string;
  action_tools: ToolName[]; approval_mode: ApprovalMode; starter_questions: string[];
}
export interface KnowledgeBase { id: string; org_id: string; name: string; description: string; created_at: string }
export type SourceKind = "file" | "text" | "url";
export type Category = "domain" | "interface" | "procedural";
export interface KnowledgeVersion {
  id: string; source_id: string; number: number; status: "queued" | "running" | "succeeded" | "failed" | "cancelled";
  filename: string | null; media_type: string | null; byte_size: number; source_url: string | null; max_pages: number | null;
  chunk_count: number; error: string | null; storage_path: string | null; created_at: string; completed_at: string | null;
  /** Stamped by each server-side reading step; a stale one means the reading stopped and can resume. */
  heartbeat_at?: string | null;
}
export interface KnowledgeSource {
  id: string; org_id: string; base_id: string; title: string; kind: SourceKind; category: Category | null; application: string | null;
  page_url: string | null; active_version_id: string | null; published_version_id: string | null; created_at: string; updated_at: string;
  versions?: KnowledgeVersion[];
}
export interface Citation { document_id: string; version_id: string; chunk_id: string; title: string; url: string | null; location: string; quote: string; category: Category; score: number }
export interface Deployment {
  id: string; org_id: string; agent_id: string; public_id: string; name: string; allowed_origins: string[];
  require_signed_users: boolean; daily_user_run_limit: number; learn_app_map: boolean; created_at: string; revoked_at: string | null;
}
export type ExecutionStatus = "queued" | "planning" | "waiting_approval" | "awaiting_surface" | "verifying" | "waiting_user" | "guiding"
  | "succeeded" | "failed" | "cancelled" | "needs_assistance" | "declined" | "handed_back";
export interface Execution {
  id: string; org_id: string; deployment_id: string; session_id: string; message: string; status: ExecutionStatus; summary: string | null;
  citations: Citation[]; model_calls: number; input_tokens: number; created_at: string; updated_at: string;
}
export interface ExecutionStep { id: string; name: string; kind: string; status: string; risk_class: string; guard_label: string | null; input: Record<string, unknown>; verified: boolean; created_at: string }
export interface ExecutionApproval { id: string; step_id: string; description: string; status: string; decided_by: string | null; expires_at: string; decided_at: string | null }
export interface ExecutionEvent { id: string; type: string; message: string; created_at: string }
export interface AppScreen { id: string; route_pattern: string; title: string | null; visit_count: number; last_seen: string; controls: { id: string; role: string; label: string; risk_class: string }[] }
export interface UsageRecord {
  id: string; provider: string; model: string; operation: string; funding_source: string; status: string;
  input_tokens: number; output_tokens: number; cache_read_tokens: number; cache_write_tokens: number; cost_micro_usd: number; cost_is_estimate: boolean; created_at: string;
}

export const TERMINAL: ExecutionStatus[] = ["succeeded", "failed", "cancelled", "needs_assistance", "declined", "handed_back"];
export const FUNCTIONS_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1`;

function db() {
  if (!supabase) throw new Error("Supabase is not configured");
  return supabase;
}
function must<T>(r: { data: T | null; error: { message: string; code?: string } | null }): T {
  if (r.error) throw new Error(r.error.code === "23505" ? "That already exists." : r.error.message);
  return r.data as T;
}
async function fn<T>(name: string, payload: Record<string, unknown>): Promise<T> {
  const { data, error } = await db().functions.invoke(name, { body: payload });
  if (error) {
    // Edge Function errors carry { error } in the response body.
    const ctx = (error as { context?: Response }).context;
    const detail = ctx ? await ctx.json().then((j) => j.error ?? j.detail).catch(() => null) : null;
    throw new Error(detail ?? error.message);
  }
  return data as T;
}

// ---- account & workspaces -----------------------------------------------------------------------
export const auth = () => db().auth;
export async function listOrganizations(): Promise<Organization[]> {
  const { data: { user } } = await db().auth.getUser();
  if (!user) return [];
  const rows = must(await db().from("organization_members").select("role, organizations(id, name, slug, created_at)").eq("user_id", user.id));
  return (rows as unknown as { role: Role; organizations: Omit<Organization, "role"> }[])
    .filter((r) => r.organizations).map((r) => ({ ...r.organizations, role: r.role }))
    .sort((a, b) => a.created_at.localeCompare(b.created_at));
}
export async function createOrganization(name: string, slug: string): Promise<Organization> {
  const org = must(await db().rpc("create_organization", { org_name: name, org_slug: slug })) as unknown as Omit<Organization, "role">;
  return { ...org, role: "owner" };
}
export const renameOrganization = async (id: string, name: string) => must(await db().from("organizations").update({ name }).eq("id", id).select().single());

// ---- providers ------------------------------------------------------------------------------------
const PC_COLS = "id, org_id, provider, funding_source, label, key_hint, discovered_models, catalog_checked_at, created_at, revoked_at";
export const listConnections = async (org: string) =>
  must(await db().from("provider_connections").select(PC_COLS).eq("org_id", org).order("created_at")) as ProviderConnection[];
export type Funding = "byok" | "platform";
export const createConnection = (org: string, provider: Provider, label: string, funding: Funding = "byok", api_key?: string) =>
  fn<ProviderConnection>("providers", { action: "create", org_id: org, provider, label, funding_source: funding, ...(funding === "byok" ? { api_key } : {}) });
export const updateConnection = (org: string, id: string, label: string, api_key?: string) =>
  fn<ProviderConnection>("providers", { action: "update", org_id: org, connection_id: id, label, ...(api_key ? { api_key } : {}) });
export const revokeConnection = (org: string, id: string) => fn("providers", { action: "revoke", org_id: org, connection_id: id });
export const testConnection = (org: string, id: string) => fn<{ ok: boolean; message: string }>("providers", { action: "test", org_id: org, connection_id: id });
export const connectionModels = (org: string, id: string) =>
  fn<{ connection_id: string; provider: Provider; models: ModelInfo[] }>("providers", { action: "models", org_id: org, connection_id: id });

// ---- agents ---------------------------------------------------------------------------------------
export const listAgents = async (org: string) => must(await db().from("agents").select("*").eq("org_id", org).order("created_at")) as Agent[];
export const createAgent = async (org: string, d: AgentDraft) => must(await db().from("agents").insert({ ...d, org_id: org }).select().single()) as Agent;
export const updateAgent = async (id: string, d: AgentDraft) => must(await db().from("agents").update(d).eq("id", id).select().single()) as Agent;
export async function deleteAgent(id: string) {
  const { count } = await db().from("deployments").select("id", { count: "exact", head: true }).eq("agent_id", id);
  if (count) throw new Error("This agent has website deployments. Revoke them first.");
  must(await db().from("agents").delete().eq("id", id));
}
export const assistAgent = (org: string, connection_id: string, model: string, message: string, current: Partial<AgentDraft> | null) =>
  fn<AgentSuggestion>("agents-assist", { org_id: org, connection_id, model, message, current });
export const agentBases = async (agent: string) =>
  (must(await db().from("agent_knowledge_bindings").select("base_id").eq("agent_id", agent)) as { base_id: string }[]).map((r) => r.base_id);
export async function setAgentBases(org: string, agent: string, baseIds: string[]) {
  must(await db().from("agent_knowledge_bindings").delete().eq("agent_id", agent));
  if (baseIds.length) must(await db().from("agent_knowledge_bindings").insert(baseIds.map((base_id) => ({ org_id: org, agent_id: agent, base_id }))));
}

// ---- knowledge ------------------------------------------------------------------------------------
export const listBases = async (org: string) => must(await db().from("knowledge_bases").select("*").eq("org_id", org).order("created_at")) as KnowledgeBase[];
export const createBase = async (org: string, name: string, description: string) =>
  must(await db().from("knowledge_bases").insert({ org_id: org, name, description }).select().single()) as KnowledgeBase;
export async function deleteBase(org: string, id: string) {
  const sources = await listSources(id);
  for (const s of sources) await fn("knowledge", { action: "delete_source", org_id: org, source_id: s.id });
  // DELETE /rest/v1/knowledge_bases; agent bindings cascade. RLS hides a refusal, so check a row went.
  const gone = must(await db().from("knowledge_bases").delete().eq("org_id", org).eq("id", id).select("id")) as { id: string }[];
  if (!gone.length) throw new Error("Only workspace owners and admins can delete knowledge bases.");
}
export const listSources = async (base: string) =>
  must(await db().from("knowledge_sources").select("*, versions:knowledge_versions!knowledge_versions_org_id_source_id_fkey(*)").eq("base_id", base).order("created_at")) as KnowledgeSource[];
export const getSource = async (id: string) =>
  must(await db().from("knowledge_sources").select("*, versions:knowledge_versions!knowledge_versions_org_id_source_id_fkey(*)").eq("id", id).single()) as KnowledgeSource;
export interface SourceInput { kind: SourceKind; title: string; category?: Category | null; application?: string; page_url?: string; text?: string; url?: string; max_pages?: number; file?: File }
/** Add a source; files upload to Storage, then ingestion starts. Same call shape for a new version. */
export async function addSource(org: string, base: string, input: SourceInput, existingSourceId?: string) {
  const payload = {
    org_id: org, base_id: base, kind: input.kind, title: input.title, category: input.category ?? null, application: input.application, page_url: input.page_url,
    text: input.text, url: input.url, max_pages: input.max_pages, filename: input.file?.name, media_type: input.file?.type,
  };
  const r = await fn<{ source: KnowledgeSource; version: KnowledgeVersion; upload_path?: string }>("knowledge",
    existingSourceId ? { ...payload, action: "new_version", source_id: existingSourceId } : { ...payload, action: "create_source" });
  if (input.kind === "file" && input.file && r.upload_path) {
    const up = await db().storage.from("knowledge").upload(r.upload_path, input.file, { upsert: true, contentType: input.file.type || undefined });
    if (up.error) throw new Error(`Upload failed: ${up.error.message}`);
    await fn("knowledge", { action: "ingest", org_id: org, version_id: r.version.id });
  }
  return r;
}
export const retryVersion = (org: string, versionId: string) => fn("knowledge", { action: "ingest", org_id: org, version_id: versionId });
export const cancelIngestion = (org: string, sourceId: string) => fn("knowledge", { action: "cancel", org_id: org, source_id: sourceId });
export const deleteSource = (org: string, sourceId: string) => fn("knowledge", { action: "delete_source", org_id: org, source_id: sourceId });
export const setPublication = async (sourceId: string, versionId: string, published: boolean) =>
  must(await db().rpc("set_source_publication", { source: sourceId, version: versionId, published }));
export async function downloadVersion(path: string) {
  const { data, error } = await db().storage.from("knowledge").createSignedUrl(path, 60);
  if (error) throw new Error(error.message);
  return data.signedUrl;
}
/** A version's extracted text: passages in order under "## <location>" headers (capped at 200,000 characters). */
export const viewVersion = (org: string, versionId: string) =>
  fn<{ text: string; chunk_count: number; truncated: boolean }>("knowledge", { action: "view", org_id: org, version_id: versionId });
export const updateBase = async (id: string, name: string, description: string) =>
  must(await db().from("knowledge_bases").update({ name, description }).eq("id", id).select().single()) as KnowledgeBase;
/** Number of sources per base, for pickers. */
export async function baseSourceCounts(org: string): Promise<Record<string, number>> {
  const rows = must(await db().from("knowledge_sources").select("base_id").eq("org_id", org)) as { base_id: string }[];
  const out: Record<string, number> = {};
  for (const r of rows) out[r.base_id] = (out[r.base_id] ?? 0) + 1;
  return out;
}
/** Agent → bound base ids, for the whole workspace. */
export async function bindingsByAgent(org: string): Promise<Record<string, string[]>> {
  const rows = must(await db().from("agent_knowledge_bindings").select("agent_id, base_id").eq("org_id", org)) as { agent_id: string; base_id: string }[];
  const out: Record<string, string[]> = {};
  for (const r of rows) (out[r.agent_id] ??= []).push(r.base_id);
  return out;
}
export const searchKnowledge = (org: string, agent_id: string, query: string, filters: { category?: Category | null; application?: string; page_url?: string } = {}) =>
  fn<{ citations: Citation[] }>("knowledge", { action: "search", org_id: org, agent_id, query, ...filters });

// ---- deployments & executions ----------------------------------------------------------------------
export const listDeployments = async (org: string) => must(await db().from("deployments").select("*").eq("org_id", org).order("created_at", { ascending: false })) as Deployment[];
export const createDeployment = async (org: string, name: string, agent_id: string, allowed_origins: string[]) =>
  must(await db().from("deployments").insert({ org_id: org, name, agent_id, allowed_origins }).select().single()) as Deployment;
export const updateDeployment = async (id: string, patch: Partial<Pick<Deployment, "require_signed_users" | "daily_user_run_limit" | "learn_app_map">>) =>
  must(await db().from("deployments").update(patch).eq("id", id).select().single()) as Deployment;
export const revokeDeployment = async (id: string) => must(await db().from("deployments").update({ revoked_at: new Date().toISOString() }).eq("id", id));
export async function listAppMap(deploymentId: string): Promise<AppScreen[]> {
  return must(await db().from("app_screens").select("id, route_pattern, title, visit_count, last_seen, controls:app_controls!app_controls_screen_id_fkey(id, role, label, risk_class)")
    .eq("deployment_id", deploymentId).order("visit_count", { ascending: false })) as AppScreen[];
}
export const forgetScreen = async (id: string) => must(await db().from("app_screens").delete().eq("id", id));
export const listExecutions = async (org: string) =>
  must(await db().from("executions").select("id, org_id, deployment_id, session_id, message, status, summary, citations, model_calls, input_tokens, created_at, updated_at")
    .eq("org_id", org).order("created_at", { ascending: false }).limit(100)) as Execution[];
export async function getExecution(id: string) {
  const [e, steps, approvals, events] = await Promise.all([
    db().from("executions").select("*").eq("id", id).single(),
    db().from("execution_steps").select("*").eq("execution_id", id).order("created_at"),
    db().from("execution_approvals").select("*").eq("execution_id", id).order("created_at"),
    db().from("execution_events").select("*").eq("execution_id", id).order("created_at"),
  ]);
  return { execution: must(e) as Execution, steps: must(steps) as ExecutionStep[], approvals: must(approvals) as ExecutionApproval[], events: must(events) as ExecutionEvent[] };
}

// ---- usage ------------------------------------------------------------------------------------------
export const listUsage = async (org: string) =>
  must(await db().from("usage_records").select("*").eq("org_id", org).order("created_at", { ascending: false }).limit(100)) as UsageRecord[];

// ---- Ami credits (micro-USD) -------------------------------------------------------------------------
export interface Credits { granted: number; spent: number; reserved: number; available: number }
export interface CreditGrant { id: string; org_id: string; amount_micro_usd: number; reason: string; created_at: string }
export async function getCredits(org: string): Promise<Credits> {
  const row = must(await db().from("usage_budgets").select("granted_micro_usd, spent_micro_usd, reserved_micro_usd").eq("org_id", org).maybeSingle()) as
    { granted_micro_usd: number; spent_micro_usd: number; reserved_micro_usd: number } | null;
  const granted = Number(row?.granted_micro_usd ?? 0), spent = Number(row?.spent_micro_usd ?? 0), reserved = Number(row?.reserved_micro_usd ?? 0);
  return { granted, spent, reserved, available: Math.max(granted - spent - reserved, 0) };
}
export const listCreditGrants = async (org: string) =>
  must(await db().from("credit_grants").select("*").eq("org_id", org).order("created_at", { ascending: false })) as CreditGrant[];
/** How a connection is paid for, in product words. */
export const fundingLabel = (f: string) => (f === "platform" ? "Ami credits" : "Your key");

/** The script tag a business pastes before </body>. */
export const installSnippet = (publicId: string) =>
  `<script src="${window.location.origin}/widget/ami.js" data-agent="${publicId}" data-ami-api="${FUNCTIONS_URL}/widget" defer></script>`;
