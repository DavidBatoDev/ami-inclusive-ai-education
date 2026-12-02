// Knowledge sources, ingestion and retrieval test.
// POST { action, org_id, ... }
//   create_source { base_id, kind: file|text|url, title, category?, application?, page_url?, text?, url?, max_pages?, filename?, media_type? }
//     → { source, version, upload_path? }   (file: browser uploads to upload_path, then calls ingest)
//   new_version   { source_id, text? | url?, max_pages? | filename, media_type }  → same shape
//   ingest        { version_id }      start/retry extraction of a queued/failed version
//   cancel        { source_id }        cancel queued/running versions
//   delete_source { source_id }
//   view          { version_id }      → { text, chunk_count, truncated }  extracted text, chunks joined in order
//   search        { agent_id, query, category?, application?, page_url?, limit? }  (all active content)
//   embed_step    { version_id }      internal only (service-role bearer): next embedding step
import { admin, body, caller, HttpError, json, requireRole, serve } from "../_shared/http.ts";
import { chunk, crawl, embed, extractDocx, extractPdf, extractPptx, splitMarkdown, type Section } from "../_shared/knowledge.ts";

// deno-lint-ignore no-explicit-any
declare const EdgeRuntime: any;
const BUCKET = "knowledge";
const MAX_FILE = 25 * 1024 * 1024;
const VIEW_CAP = 200_000;
const KINDS = { md: "text/markdown", markdown: "text/markdown", txt: "text/plain", pdf: "application/pdf", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation" } as const;

serve(async (req) => {
  // Internal: the workspace's next embedding step, sent by this function to itself (see chain).
  const bearer = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
  if (sameSecret(bearer, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "")) {
    const step = await body<Record<string, unknown>>(req);
    if (step.action !== "embed_step") throw new HttpError(400, "Unknown action");
    EdgeRuntime.waitUntil(pumpStep(String(step.org_id ?? ""), String(step.token ?? "")));
    return json({ ok: true }, 202);
  }
  const { db, userId } = await caller(req);
  const b = await body<Record<string, any>>(req);
  const orgId = String(b.org_id ?? "");
  const sb = admin();
  const source = async (id: unknown) => {
    const { data } = await sb.from("knowledge_sources").select("*").eq("org_id", orgId).eq("id", id).maybeSingle();
    if (!data) throw new HttpError(404, "Source not found");
    return data;
  };

  /** Create the next version row for a source; for text, store the text as a markdown blob. */
  const newVersion = async (src: Record<string, any>) => {
    const { count } = await sb.from("knowledge_versions").select("id", { count: "exact", head: true }).eq("org_id", orgId).in("status", ["queued", "running"]);
    if ((count ?? 0) >= 100) throw new HttpError(429, "Too many documents are being read right now. Try again shortly.");
    const { data: last } = await sb.from("knowledge_versions").select("number").eq("source_id", src.id).order("number", { ascending: false }).limit(1).maybeSingle();
    const number = (last?.number ?? 0) + 1;
    const row: Record<string, unknown> = { org_id: orgId, source_id: src.id, number, status: "queued", created_by: userId };
    if (src.kind === "url") {
      const url = String(b.url ?? "");
      try { new URL(url); } catch { throw new HttpError(400, "Enter a full web address, like https://help.example.com"); }
      row.source_url = url;
      row.max_pages = Math.min(Math.max(Number(b.max_pages ?? 10), 1), 30);
    } else if (src.kind === "text") {
      const text = String(b.text ?? "");
      if (!text.trim() || text.length > 500_000) throw new HttpError(400, "Write some text (up to 500,000 characters)");
      row.filename = "text.md"; row.media_type = "text/markdown"; row.byte_size = new TextEncoder().encode(text).length;
    } else {
      const filename = String(b.filename ?? "").split(/[\\/]/).pop() ?? "";
      const ext = filename.split(".").pop()?.toLowerCase() ?? "";
      if (!(ext in KINDS)) throw new HttpError(400, "Upload a PDF, DOCX, PPTX, Markdown or text file");
      row.filename = filename; row.media_type = KINDS[ext as keyof typeof KINDS];
    }
    const { data: v, error } = await sb.from("knowledge_versions").insert(row).select("*").single();
    if (error) throw new HttpError(400, error.message);
    const path = `${orgId}/${src.id}/${v.id}/${v.filename ?? "snapshot.json"}`;
    await sb.from("knowledge_versions").update({ storage_path: path }).eq("id", v.id);
    v.storage_path = path;
    if (src.kind === "text") {
      await sb.storage.from(BUCKET).upload(path, new Blob([String(b.text)], { type: "text/markdown" }), { upsert: true });
      EdgeRuntime.waitUntil(ingest(v.id));
    } else if (src.kind === "url") EdgeRuntime.waitUntil(ingest(v.id));
    return { version: v, upload_path: src.kind === "file" ? path : undefined };
  };

  switch (b.action) {
    case "create_source": {
      await requireRole(db, userId, orgId, ["owner", "admin"]);
      const { count } = await sb.from("knowledge_sources").select("id", { count: "exact", head: true }).eq("org_id", orgId);
      if ((count ?? 0) >= 500) throw new HttpError(409, "This workspace has 500 sources, the limit");
      if (!["file", "text", "url"].includes(b.kind)) throw new HttpError(400, "Choose a document, website or text");
      const { data: src, error } = await sb.from("knowledge_sources").insert({
        org_id: orgId, base_id: b.base_id, kind: b.kind, title: String(b.title ?? "").trim() || String(b.filename ?? b.url ?? "Untitled").slice(0, 300),
        category: b.category || null, application: b.application || null, page_url: b.page_url || null,
      }).select("*").single();
      if (error) throw new HttpError(400, error.message);
      return json({ source: src, ...(await newVersion(src)) }, 201);
    }
    case "new_version": {
      await requireRole(db, userId, orgId, ["owner", "admin"]);
      const src = await source(b.source_id);
      return json({ source: src, ...(await newVersion(src)) }, 201);
    }
    case "ingest": {
      await requireRole(db, userId, orgId, ["owner", "admin"]);
      const { data: v } = await sb.from("knowledge_versions").select("id, status, source_id, chunk_count").eq("org_id", orgId).eq("id", b.version_id).maybeSingle();
      if (!v) throw new HttpError(404, "Version not found");
      if (v.status === "running") {
        // Passages stored: make sure the workspace pump is running (a no-op when it is).
        if ((v.chunk_count ?? 0) > 0) {
          EdgeRuntime.waitUntil(startPump(orgId));
          return json({ ok: true, resumed: true });
        }
        // Stopped before every passage was stored: read it again.
        if (await claimStale(v.id, PREPARE_STALE_MS)) {
          EdgeRuntime.waitUntil(ingest(v.id));
          return json({ ok: true, resumed: true });
        }
      }
      const { count } = await sb.from("knowledge_versions").select("id", { count: "exact", head: true }).eq("source_id", v.source_id).eq("status", "running");
      if (count) throw new HttpError(409, "This source is already being read");
      await sb.from("knowledge_versions").update({ status: "queued", error: null }).eq("id", v.id);
      EdgeRuntime.waitUntil(ingest(v.id));
      return json({ ok: true });
    }
    case "cancel": {
      await requireRole(db, userId, orgId, ["owner", "admin"]);
      await sb.from("knowledge_versions").update({ status: "cancelled", completed_at: new Date().toISOString() })
        .eq("org_id", orgId).eq("source_id", b.source_id).in("status", ["queued", "running"]);
      return json({ ok: true });
    }
    case "delete_source": {
      await requireRole(db, userId, orgId, ["owner", "admin"]);
      const src = await source(b.source_id);
      const { data: vs } = await sb.from("knowledge_versions").select("storage_path").eq("source_id", src.id);
      const paths = (vs ?? []).map((v) => v.storage_path).filter(Boolean);
      if (paths.length) await sb.storage.from(BUCKET).remove(paths);
      await sb.from("knowledge_sources").update({ active_version_id: null, published_version_id: null }).eq("id", src.id);
      await sb.from("knowledge_sources").delete().eq("id", src.id);
      return json({ ok: true });
    }
    case "view": {
      await requireRole(db, userId, orgId, ["owner", "admin", "member"]);
      const { data: v } = await sb.from("knowledge_versions").select("id, chunk_count").eq("org_id", orgId).eq("id", b.version_id).maybeSingle();
      if (!v) throw new HttpError(404, "Version not found");
      let text = "";
      let last = "";
      let truncated = false;
      for (let from = 0; !truncated; from += 1000) {
        const { data: rows, error } = await sb.from("knowledge_chunks").select("location, content").eq("version_id", v.id)
          .order("ordinal", { ascending: true }).range(from, from + 999);
        if (error) throw new HttpError(400, error.message);
        for (const r of rows ?? []) {
          const loc = String(r.location ?? "");
          const piece = (loc && loc !== last ? `${text ? "\n\n" : ""}## ${loc}\n\n` : text ? "\n\n" : "") + r.content;
          last = loc;
          if (text.length + piece.length > VIEW_CAP) { text += piece.slice(0, VIEW_CAP - text.length); truncated = true; break; }
          text += piece;
        }
        if ((rows ?? []).length < 1000) break;
      }
      return json({ text, chunk_count: v.chunk_count ?? 0, truncated });
    }
    case "search": {
      await requireRole(db, userId, orgId, ["owner", "admin", "member"]);
      const query = String(b.query ?? "").trim();
      if (!query) throw new HttpError(400, "Type a question to test");
      const vector = await embed(query);
      // Runs as the caller (RLS). Dashboard test: all active content, not only published.
      const { data, error } = await db.rpc("match_knowledge", {
        org: orgId, agent: b.agent_id, query_embedding: JSON.stringify(vector), query_text: query, published_only: false,
        filter_category: b.category || null, filter_application: b.application || null, filter_page_url: b.page_url || null,
        match_count: Math.min(Number(b.limit ?? 6), 12),
      });
      if (error) throw new HttpError(400, error.message);
      return json({ citations: (data ?? []).map(toCitation) });
    }
    default:
      throw new HttpError(400, "Unknown action");
  }
});

export function toCitation(r: Record<string, any>) {
  return {
    document_id: r.source_id, version_id: r.version_id, chunk_id: r.chunk_id, title: r.title ?? "Untitled",
    url: r.url ?? null, location: r.location ?? "", quote: r.content, category: r.category ?? "domain", score: Number(r.score),
  };
}

/**
 * Ingestion runs in two phases so no single request goes over the Edge Function CPU limit (2 s),
 * which built-in gte-small embeddings exceed after a handful of passages:
 *   1. ingest(): extract → chunk → store passages without embeddings (one per version).
 *   2. The workspace pump (pumpStep): one chain of short requests per workspace that embeds stored
 *      passages oldest version first and activates each version when its passages are done. One
 *      chain, not one per version: concurrent requests share workers, and a worker over its CPU
 *      limit stops every chain on it.
 * A failed replacement keeps the previous active version.
 */
async function ingest(versionId: string) {
  const sb = admin();
  // Two queries, not an embed: knowledge_sources also points back at versions (active/published),
  // so `knowledge_sources!inner(...)` is ambiguous to PostgREST and returns no row.
  const { data: v, error: readErr } = await sb.from("knowledge_versions").select("*").eq("id", versionId).single();
  if (readErr) console.error("ingest: version read failed", versionId, readErr.message);
  if (!v || v.status === "cancelled") return;
  const { data: src, error: srcErr } = await sb.from("knowledge_sources").select("kind, title").eq("id", v.source_id).single();
  if (srcErr || !src) {
    await fail(v.id, new Error("The source for this document is missing"));
    return;
  }
  v.knowledge_sources = src;
  // chunk_count stays 0 until every passage is stored: embedding steps never finish a version before that.
  await sb.from("knowledge_versions").update({ status: "running", attempts: (v.attempts ?? 0) + 1, error: null, chunk_count: 0, heartbeat_at: new Date().toISOString() }).eq("id", v.id);
  const stillWanted = async () => (await sb.from("knowledge_versions").select("status").eq("id", v.id).single()).data?.status === "running";
  try {
    const kind = v.knowledge_sources.kind as string;
    let sections: Section[];
    if (kind === "url") {
      const { sections: s, snapshot } = await crawl(v.source_url, v.max_pages ?? 10);
      sections = s;
      const blob = new Blob([JSON.stringify(snapshot)], { type: "application/json" });
      await sb.storage.from(BUCKET).upload(v.storage_path, blob, { upsert: true });
      await sb.from("knowledge_versions").update({ byte_size: blob.size, media_type: "application/json", filename: "snapshot.json" }).eq("id", v.id);
    } else {
      const { data: file, error } = await sb.storage.from(BUCKET).download(v.storage_path);
      if (error || !file) throw new Error("The uploaded file is missing. Upload it again.");
      if (file.size > MAX_FILE) throw new Error("Files can be up to 25 MB");
      const bytes = new Uint8Array(await file.arrayBuffer());
      await sb.from("knowledge_versions").update({ byte_size: bytes.length }).eq("id", v.id);
      const ext = String(v.filename).split(".").pop()?.toLowerCase();
      sections = ext === "pdf" ? await extractPdf(bytes) : ext === "docx" ? await extractDocx(bytes) : ext === "pptx" ? await extractPptx(bytes) : splitMarkdown(new TextDecoder().decode(bytes), v.knowledge_sources.title);
    }
    const chunks = chunk(sections);
    if (!chunks.length) throw new Error("No text found to learn from");
    // A retry starts clean: passages from an earlier attempt may belong to an older file.
    await sb.from("knowledge_chunks").delete().eq("version_id", v.id);
    for (let i = 0; i < chunks.length; i += 200) {
      if (!(await stillWanted())) return;
      const rows = chunks.slice(i, i + 200).map((c, j) => ({
        org_id: v.org_id, version_id: v.id, ordinal: i + j, title: c.title, url: c.url, location: c.location, content: c.content,
      }));
      const { error } = await sb.from("knowledge_chunks").upsert(rows, { onConflict: "version_id,ordinal" });
      if (error) throw new Error(error.message);
    }
    await sb.from("knowledge_versions").update({ chunk_count: chunks.length, heartbeat_at: new Date().toISOString() }).eq("id", v.id);
  } catch (e) {
    await fail(v.id, e);
    return;
  }
  // Embedding happens in the workspace pump, in fresh requests with their own CPU budget.
  await startPump(v.org_id);
}

/** Wall-clock budget per pump step (one embedding is ~0.3-0.5 s of CPU; the limit is 2 s). */
const STEP_BUDGET_MS = 900;
/** A version still being read (passages not all stored) is restarted after this long without news. */
const PREPARE_STALE_MS = 180_000;

/** The oldest version of the workspace whose passages are stored and still being embedded. */
async function nextVersion(orgId: string) {
  const { data } = await admin().from("knowledge_versions").select("id, source_id").eq("org_id", orgId).eq("status", "running")
    .gt("chunk_count", 0).order("created_at", { ascending: true }).limit(1).maybeSingle();
  return data as { id: string; source_id: string } | null;
}

const takeLease = async (orgId: string, token: string) =>
  (await admin().rpc("knowledge_pump_lease", { org: orgId, token })).data === true;

/**
 * One pump step: holding the workspace lease, embed passages for about STEP_BUDGET_MS (oldest
 * version first, activating each version as it completes), then hand on to the next step.
 */
async function pumpStep(orgId: string, token: string) {
  if (!orgId || !token || !(await takeLease(orgId, token))) return; // another pump is working here
  const sb = admin();
  const started = Date.now();
  let done = 0;
  while (Date.now() - started < STEP_BUDGET_MS) {
    const v = await nextVersion(orgId);
    if (!v) break;
    const { data: rows, error } = await sb.from("knowledge_chunks").select("id, content").eq("version_id", v.id)
      .is("embedding", null).order("ordinal", { ascending: true }).limit(4);
    if (error) { await fail(v.id, new Error(error.message)); continue; }
    if (!rows?.length) { await finish(v.id, v.source_id); continue; }
    await sb.from("knowledge_versions").update({ heartbeat_at: new Date().toISOString() }).eq("id", v.id);
    try {
      for (const r of rows) {
        const { error: upErr } = await sb.from("knowledge_chunks").update({ embedding: JSON.stringify(await embed(r.content)) }).eq("id", r.id);
        if (upErr) throw new Error(upErr.message);
        done++;
        if (Date.now() - started >= STEP_BUDGET_MS) break;
      }
    } catch (e) {
      await fail(v.id, e);
    }
  }
  if (done) console.log("knowledge: embedded", done, "passages in", Date.now() - started, "ms");
  if (await nextVersion(orgId)) return void (await chain(orgId, token));
  await admin().rpc("knowledge_pump_release", { org: orgId, token });
  // A version stored while this pump was finishing found the lease taken: pick it up now.
  if (await nextVersion(orgId)) await startPump(orgId);
}

async function finish(versionId: string, sourceId: string) {
  const sb = admin();
  const { count } = await sb.from("knowledge_chunks").select("id", { count: "exact", head: true }).eq("version_id", versionId);
  // Only a running version finishes (it may have been cancelled meanwhile).
  const { data: won } = await sb.from("knowledge_versions").update({ status: "succeeded", chunk_count: count ?? 0, completed_at: new Date().toISOString(), error: null })
    .eq("id", versionId).eq("status", "running").select("id");
  if (!won?.length) return;
  // Activate; publication is never inherited by a new version.
  await sb.from("knowledge_sources").update({ active_version_id: versionId, published_version_id: null }).eq("id", sourceId);
}

async function fail(versionId: string, e: unknown) {
  const sb = admin();
  const message = e instanceof Error ? e.message : "Reading failed";
  await sb.from("knowledge_versions").update({ status: "failed", error: message.slice(0, 1000), completed_at: new Date().toISOString() }).eq("id", versionId);
  await sb.from("knowledge_chunks").delete().eq("version_id", versionId);
}

/** Start the workspace pump. A no-op when one is already running (it holds the lease). */
const startPump = (orgId: string) => chain(orgId, crypto.randomUUID());

/**
 * Hand the next pump step to a new request of this function (service-role, internal only). If that
 * fails, the lease lapses after 30 s and the next ingest call (the dashboard asks while it waits)
 * starts a new pump.
 */
async function chain(orgId: string, token: string) {
  // A worker being recycled can drop the request in flight: try again briefly before giving up.
  for (const wait of [0, 250, 750, 1500]) {
    if (wait) await new Promise((r) => setTimeout(r, wait));
    const res = await fetch(`${Deno.env.get("SUPABASE_URL")}/functions/v1/knowledge`, {
      method: "POST",
      headers: { Authorization: `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}`, "Content-Type": "application/json" },
      body: JSON.stringify({ action: "embed_step", org_id: orgId, token }),
    }).catch((e) => (console.error("knowledge: next step request failed", e instanceof Error ? e.message : e), null));
    if (res?.ok) return;
    if (res) console.error("knowledge: next step refused", res.status);
  }
  console.error("knowledge: could not start the next embedding step", orgId);
}

/**
 * Take over a version whose reading stopped: stamps the heartbeat only if it is still stale, so of
 * several callers exactly one wins.
 */
async function claimStale(versionId: string, staleMs: number) {
  const cutoff = new Date(Date.now() - staleMs).toISOString();
  const { data } = await admin().from("knowledge_versions").update({ heartbeat_at: new Date().toISOString() })
    .eq("id", versionId).eq("status", "running").or(`heartbeat_at.is.null,heartbeat_at.lt.${cutoff}`).select("id");
  return (data?.length ?? 0) > 0;
}

/** Constant-time comparison for the internal service-role call. */
function sameSecret(a: string, b: string) {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
