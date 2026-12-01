// Model gateway. Raw fetch, no SDKs:
// OpenAI Responses API and Anthropic Messages API, exactly one tool call per request.
// Every call is recorded in usage_records (reserved → completed/failed). Two funding sources:
// - byok ("Your API key"): usage is recorded, never blocked.
// - platform ("Ami credits"): Ami's own key (AMI_OPENAI_API_KEY / AMI_ANTHROPIC_API_KEY); only models
//   priced in MODEL_CATALOG; the worst case is reserved from usage_budgets before the call and the
//   actual cost settled after.
// Costs come only from MODEL_CATALOG prices; without them cost is 0 and marked as an estimate.
import { admin, HttpError } from "./http.ts";
import { readSecret } from "./vault.ts";

export type Provider = "openai" | "anthropic";
export interface Tool {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
}
export interface ModelCall {
  orgId: string;
  connectionId: string;
  model: string;
  operation: string;
  system: string;
  user: string;
  tools: Tool[];
  maxOutputTokens?: number;
  temperature?: number;
  agentId?: string | null;
  executionId?: string | null;
  requestId?: string;
}
export interface ModelResult {
  tool: { name: string; args: Record<string, unknown> } | null;
  text: string;
  usage: { input: number; output: number; cacheRead: number; cacheWrite: number };
}

interface CatalogEntry {
  provider: Provider;
  id: string;
  capabilities?: string[];
  context_window?: number;
  input_per_mtok_usd?: number;
  output_per_mtok_usd?: number;
  cache_read_per_mtok_usd?: number;
  cache_write_per_mtok_usd?: number;
}

/** Operator catalog (optional env MODEL_CATALOG, JSON array), to override capabilities and prices. */
function catalog(): CatalogEntry[] {
  try {
    return JSON.parse(Deno.env.get("MODEL_CATALOG") ?? "[]");
  } catch {
    return [];
  }
}

/** Capabilities: catalog first, otherwise inferred from the model family. */
export function capabilitiesOf(provider: Provider, model: string): string[] {
  const hit = catalog().find((c) => c.provider === provider && c.id === model);
  if (hit?.capabilities) return hit.capabilities;
  const m = model.toLowerCase();
  if (provider === "anthropic") return m.startsWith("claude") ? ["text", "tool_calling", "vision", "structured_output"] : [];
  if (/(embedding|tts|whisper|dall-e|image|audio|realtime|transcribe|moderation|search)/.test(m)) return [];
  if (/^(gpt-|o\d|chatgpt-)/.test(m)) return ["text", "tool_calling", "structured_output", ...(/(gpt-4o|gpt-4\.1|gpt-5|o\d)/.test(m) ? ["vision"] : [])];
  return [];
}

/** Ami's own provider key, used by 'platform' (Ami credits) connections. */
export function platformKey(provider: Provider): string {
  const key = Deno.env.get(provider === "openai" ? "AMI_OPENAI_API_KEY" : "AMI_ANTHROPIC_API_KEY");
  if (!key) throw new HttpError(503, "Ami credits aren't available yet for this provider.");
  return key;
}

export async function connectionKey(orgId: string, connectionId: string): Promise<{ provider: Provider; key: string; funding: string }> {
  const { data } = await admin()
    .from("provider_connections")
    .select("provider, credential_secret_id, funding_source, revoked_at")
    .eq("org_id", orgId)
    .eq("id", connectionId)
    .maybeSingle();
  if (!data || data.revoked_at) throw new HttpError(409, "That model connection is revoked or missing");
  if (data.funding_source === "platform") return { provider: data.provider, key: platformKey(data.provider), funding: "platform" };
  if (!data.credential_secret_id) throw new HttpError(409, "That model connection has no API key");
  return { provider: data.provider, key: await readSecret(data.credential_secret_id), funding: data.funding_source };
}

/** List model ids the key can use (no paid generation). */
export async function listModels(provider: Provider, key: string): Promise<string[]> {
  const res =
    provider === "openai"
      ? await fetch("https://api.openai.com/v1/models", { headers: { Authorization: `Bearer ${key}` } })
      : await fetch("https://api.anthropic.com/v1/models?limit=1000", { headers: { "x-api-key": key, "anthropic-version": "2023-06-01" } });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new HttpError(res.status === 401 ? 400 : 502, providerError(provider, j, res.status));
  return ((j.data ?? []) as { id: string }[]).map((m) => m.id).sort();
}

/** Models usable with Ami credits: listed with Ami's key and priced in MODEL_CATALOG. */
export async function listPlatformModels(provider: Provider): Promise<string[]> {
  const models = await listModels(provider, platformKey(provider));
  return models.filter((m) => priced(provider, m));
}

function priced(provider: Provider, model: string): CatalogEntry | null {
  const c = catalog().find((e) => e.provider === provider && e.id === model);
  return c?.input_per_mtok_usd && c.output_per_mtok_usd ? c : null;
}

/** Worst-case cost of one call: a full context window of input plus the maximum output. */
function worstCaseMicroUsd(c: CatalogEntry, maxOutputTokens: number): number {
  const inPrice = Math.max(c.input_per_mtok_usd ?? 0, c.cache_write_per_mtok_usd ?? 0, c.cache_read_per_mtok_usd ?? 0);
  return Math.ceil((c.context_window ?? 128000) * inPrice + maxOutputTokens * (c.output_per_mtok_usd ?? 0));
}

function providerError(provider: Provider, j: Record<string, any>, status: number): string {
  const msg = j?.error?.message ?? j?.message ?? `HTTP ${status}`;
  if (status === 401) return `${provider === "openai" ? "OpenAI" : "Anthropic"} rejected the API key`;
  return `${provider === "openai" ? "OpenAI" : "Anthropic"}: ${String(msg).slice(0, 300)}`;
}

function costMicroUsd(provider: Provider, model: string, u: ModelResult["usage"]): { cost: number; estimate: boolean } {
  const c = catalog().find((e) => e.provider === provider && e.id === model);
  if (!c?.input_per_mtok_usd || !c.output_per_mtok_usd) return { cost: 0, estimate: true };
  const usd =
    (u.input * c.input_per_mtok_usd + u.output * c.output_per_mtok_usd +
      u.cacheRead * (c.cache_read_per_mtok_usd ?? c.input_per_mtok_usd) +
      u.cacheWrite * (c.cache_write_per_mtok_usd ?? c.input_per_mtok_usd)) / 1_000_000;
  return { cost: Math.round(usd * 1_000_000), estimate: true };
}

/** One model call that must answer with exactly one tool call. Records usage either way. */
export async function callModel(call: ModelCall): Promise<ModelResult> {
  const { provider, key, funding } = await connectionKey(call.orgId, call.connectionId);
  const db = admin();
  const requestId = call.requestId ?? crypto.randomUUID();
  const platform = funding === "platform";

  // Ami credits: reserve the worst case before anything is sent.
  let reserved = 0;
  if (platform) {
    const c = priced(provider, call.model);
    if (!c) throw new HttpError(400, "This model can't be used with Ami credits.");
    reserved = worstCaseMicroUsd(c, call.maxOutputTokens ?? 2048);
    const { data: ok, error } = await db.rpc("reserve_credits", { org: call.orgId, amount: reserved });
    if (error) throw new HttpError(500, "Couldn't check Ami credits");
    if (!ok) throw new HttpError(402, "This workspace is out of Ami credits.");
  }
  const settle = async (actual: number) => {
    if (platform) await db.rpc("settle_credits", { org: call.orgId, reserved, actual });
  };

  // The usage record is written while the provider call is in flight (credits were reserved above).
  // Promise.resolve runs the lazy query builder exactly once, however often it is awaited.
  const recording = Promise.resolve(db
    .from("usage_records")
    .insert({
      org_id: call.orgId, request_id: requestId, agent_id: call.agentId ?? null, execution_id: call.executionId ?? null,
      connection_id: call.connectionId, provider, model: call.model, operation: call.operation, funding_source: funding, status: "reserved",
      cost_micro_usd: reserved,
    })
    .select("id")
    .single());

  let result: ModelResult;
  let rec: { id: string } | null = null;
  try {
    const [r, inserted] = await Promise.all([provider === "openai" ? openai(key, call) : anthropic(key, call), recording]);
    result = r;
    rec = inserted.data;
  } catch (e) {
    rec = (await recording).data;
    // A provider error response (HttpError) means the call was rejected: release the reservation.
    // A network/unknown failure after sending may still have been billed: charge the reservation as an estimate.
    const billed = !(e instanceof HttpError) || (e as { billed?: boolean }).billed === true;
    const charge = platform && billed ? reserved : 0;
    await settle(charge);
    if (rec) await db.from("usage_records").update({ status: "failed", cost_micro_usd: charge, cost_is_estimate: true }).eq("id", rec.id);
    throw e;
  }
  const { cost, estimate } = costMicroUsd(provider, call.model, result.usage);
  await settle(cost);
  if (rec) {
    await db.from("usage_records").update({
      status: "completed", input_tokens: result.usage.input, output_tokens: result.usage.output,
      cache_read_tokens: result.usage.cacheRead, cache_write_tokens: result.usage.cacheWrite,
      cost_micro_usd: cost, cost_is_estimate: estimate,
    }).eq("id", rec.id);
  }
  return result;
}

async function openai(key: string, call: ModelCall): Promise<ModelResult> {
  const res = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: call.model,
      instructions: call.system,
      input: [{ role: "user", content: call.user }],
      tools: call.tools.map((t) => ({ type: "function", name: t.name, description: t.description, parameters: t.parameters, strict: false })),
      tool_choice: "required",
      parallel_tool_calls: false,
      store: false,
      max_output_tokens: call.maxOutputTokens ?? 2048,
      // Low reasoning effort keeps each planning turn fast (reasoning models only; others reject it).
      ...(/^(o\d|gpt-5|gpt-6)/.test(call.model) ? { reasoning: { effort: Deno.env.get("MODEL_REASONING_EFFORT") ?? "low" } } : {}),
      ...(call.temperature !== undefined ? { temperature: call.temperature } : {}),
      prompt_cache_key: `org-${(await hash(call.orgId)).slice(0, 16)}`,
    }),
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new HttpError(502, providerError("openai", j, res.status));
  const out = (j.output ?? []) as Record<string, any>[];
  const fc = out.find((o) => o.type === "function_call");
  const text = out.filter((o) => o.type === "message").flatMap((o) => o.content ?? []).map((c: any) => c.text ?? "").join("");
  let args: Record<string, unknown> = {};
  if (fc) {
    try {
      args = JSON.parse(fc.arguments || "{}");
    } catch {
      // The provider answered (and billed) but the output is unusable.
      throw Object.assign(new HttpError(502, "The model returned invalid tool arguments"), { billed: true });
    }
  }
  const u = j.usage ?? {};
  return {
    tool: fc ? { name: fc.name, args } : null,
    text,
    usage: { input: u.input_tokens ?? 0, output: u.output_tokens ?? 0, cacheRead: u.input_tokens_details?.cached_tokens ?? 0, cacheWrite: 0 },
  };
}

async function anthropic(key: string, call: ModelCall): Promise<ModelResult> {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "Content-Type": "application/json" },
    body: JSON.stringify({
      model: call.model,
      max_tokens: call.maxOutputTokens ?? 2048,
      system: [{ type: "text", text: call.system, cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content: call.user }],
      tools: call.tools.map((t) => ({ name: t.name, description: t.description, input_schema: t.parameters })),
      tool_choice: { type: "any", disable_parallel_tool_use: true },
      ...(call.temperature !== undefined ? { temperature: call.temperature } : {}),
    }),
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new HttpError(502, providerError("anthropic", j, res.status));
  const content = (j.content ?? []) as Record<string, any>[];
  const tu = content.find((c) => c.type === "tool_use");
  const u = j.usage ?? {};
  return {
    tool: tu ? { name: tu.name, args: tu.input ?? {} } : null,
    text: content.filter((c) => c.type === "text").map((c) => c.text).join(""),
    usage: { input: u.input_tokens ?? 0, output: u.output_tokens ?? 0, cacheRead: u.cache_read_input_tokens ?? 0, cacheWrite: u.cache_creation_input_tokens ?? 0 },
  };
}

async function hash(s: string) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
}
