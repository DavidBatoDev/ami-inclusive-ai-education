// Model provider connections.
// POST { action, org_id, ... } — actions: create | update | revoke | test | models.
// Keys go straight into Vault; responses never include a key or its Vault id.
import { admin, body, caller, HttpError, json, requireRole, serve } from "../_shared/http.ts";
import { capabilitiesOf, connectionKey, listModels, listPlatformModels, type Provider } from "../_shared/llm.ts";
import { deleteSecret, storeSecret, updateSecret } from "../_shared/vault.ts";

const PUBLIC_COLS = "id, org_id, provider, funding_source, label, key_hint, discovered_models, catalog_checked_at, created_at, revoked_at";
const hint = (key: string) => (key.length > 8 ? `…${key.slice(-4)}` : "…");

serve(async (req) => {
  const { db, userId } = await caller(req);
  const b = await body<Record<string, any>>(req);
  const orgId = String(b.org_id ?? "");
  if (!orgId) throw new HttpError(400, "org_id is required");
  const sb = admin();

  const connection = async () => {
    const { data } = await sb.from("provider_connections").select("*").eq("org_id", orgId).eq("id", b.connection_id).maybeSingle();
    if (!data) throw new HttpError(404, "Connection not found");
    return data;
  };
  const audit = (action: string, resource: string) => sb.from("audit_records").insert({ org_id: orgId, actor_id: userId, action, resource_id: resource });

  switch (b.action) {
    case "create": {
      await requireRole(db, userId, orgId, ["owner", "admin"]);
      const provider = b.provider as Provider;
      if (!["openai", "anthropic"].includes(provider)) throw new HttpError(400, "Provider must be OpenAI or Anthropic");
      const label = String(b.label ?? "").trim();
      if (!label || label.length > 100) throw new HttpError(400, "Give the connection a name (up to 100 characters)");
      const funding = b.funding_source === undefined ? "byok" : String(b.funding_source);
      if (funding !== "byok" && funding !== "platform") throw new HttpError(400, "Choose your API key or Ami credits");
      if (funding === "platform") {
        if (b.api_key) throw new HttpError(400, "Ami credits connections don't take an API key");
        const models = await listPlatformModels(provider);
        const { data: row, error } = await sb
          .from("provider_connections")
          .insert({ org_id: orgId, provider, label, funding_source: "platform", key_hint: null, credential_secret_id: null, discovered_models: models, catalog_checked_at: new Date().toISOString() })
          .select(PUBLIC_COLS)
          .single();
        if (error) throw new HttpError(400, error.message);
        await audit("provider.create", row.id);
        return json(row, 201);
      }
      const key = String(b.api_key ?? "").trim();
      if (key.length < 10) throw new HttpError(400, "Paste the provider's API key");
      const models = await listModels(provider, key); // validates the key before we store it
      const { data: row, error } = await sb
        .from("provider_connections")
        .insert({ org_id: orgId, provider, label, funding_source: "byok", key_hint: hint(key), discovered_models: models, catalog_checked_at: new Date().toISOString() })
        .select("id")
        .single();
      if (error) throw new HttpError(400, error.message);
      const secretId = await storeSecret(`provider:${orgId}:${row.id}`, key);
      await sb.from("provider_connections").update({ credential_secret_id: secretId }).eq("id", row.id);
      await audit("provider.create", row.id);
      const { data } = await sb.from("provider_connections").select(PUBLIC_COLS).eq("id", row.id).single();
      return json(data, 201);
    }
    case "update": {
      await requireRole(db, userId, orgId, ["owner", "admin"]);
      const c = await connection();
      if (c.revoked_at) throw new HttpError(409, "This connection is revoked");
      const patch: Record<string, unknown> = {};
      if (b.label !== undefined) {
        const label = String(b.label).trim();
        if (!label || label.length > 100) throw new HttpError(400, "Give the connection a name (up to 100 characters)");
        patch.label = label;
      }
      if (b.api_key && c.funding_source === "platform") throw new HttpError(400, "Ami credits connections use Ami's key; only the name can change");
      if (b.api_key) {
        const key = String(b.api_key).trim();
        patch.discovered_models = await listModels(c.provider, key);
        patch.catalog_checked_at = new Date().toISOString();
        patch.key_hint = hint(key);
        if (c.credential_secret_id) await updateSecret(c.credential_secret_id, key);
        else patch.credential_secret_id = await storeSecret(`provider:${orgId}:${c.id}`, key);
      }
      await sb.from("provider_connections").update(patch).eq("id", c.id);
      await audit("provider.update", c.id);
      const { data } = await sb.from("provider_connections").select(PUBLIC_COLS).eq("id", c.id).single();
      return json(data);
    }
    case "revoke": {
      await requireRole(db, userId, orgId, ["owner", "admin"]);
      const c = await connection();
      if (c.credential_secret_id) await deleteSecret(c.credential_secret_id);
      await sb.from("provider_connections").update({ revoked_at: new Date().toISOString(), credential_secret_id: null }).eq("id", c.id);
      await audit("provider.revoke", c.id);
      return json({ ok: true });
    }
    case "test": {
      await requireRole(db, userId, orgId, ["owner", "admin"]);
      const c = await connection();
      const { provider, key, funding } = await connectionKey(orgId, c.id);
      const models = funding === "platform" ? await listPlatformModels(provider) : await listModels(provider, key);
      await sb.from("provider_connections").update({ discovered_models: models, catalog_checked_at: new Date().toISOString() }).eq("id", c.id);
      const usable = models.filter((m) => capabilitiesOf(provider, m).includes("tool_calling")).length;
      return json({ ok: true, message: `Connected. ${usable} model${usable === 1 ? "" : "s"} can plan for an agent.`, model_count: models.length });
    }
    case "models": {
      await requireRole(db, userId, orgId, ["owner", "admin", "member"]);
      const c = await connection();
      const models = (c.discovered_models as string[]).map((id) => ({ id, capabilities: capabilitiesOf(c.provider, id) }))
        .filter((m) => m.capabilities.length > 0);
      return json({ connection_id: c.id, provider: c.provider, checked_at: c.catalog_checked_at, models });
    }
    default:
      throw new HttpError(400, "Unknown action");
  }
});
