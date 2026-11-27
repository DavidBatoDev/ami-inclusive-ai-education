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
      const { data: v } = await sb.from("knowledge_versions").select("id, status, source_id").eq("org_id", orgId).eq("id", b.version_id).maybeSingle();
      if (!v) throw new HttpError(404, "Version not found");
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

/** Extract → chunk → embed → activate. A failed replacement keeps the previous active version. */
async function ingest(versionId: string) {
  const sb = admin();
  const { data: v } = await sb.from("knowledge_versions").select("*, knowledge_sources!inner(kind, title)").eq("id", versionId).single();
  if (!v || v.status === "cancelled") return;
  await sb.from("knowledge_versions").update({ status: "running", attempts: (v.attempts ?? 0) + 1 }).eq("id", v.id);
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
    for (let i = 0; i < chunks.length; i += 20) {
      if (!(await stillWanted())) return;
      const batch = chunks.slice(i, i + 20);
      const rows = [];
      for (const [j, c] of batch.entries()) {
        rows.push({ org_id: v.org_id, version_id: v.id, ordinal: i + j, title: c.title, url: c.url, location: c.location, content: c.content,
          embedding: JSON.stringify(await embed(c.content)) });
      }
      const { error } = await sb.from("knowledge_chunks").upsert(rows, { onConflict: "version_id,ordinal" });
      if (error) throw new Error(error.message);
    }
    if (!(await stillWanted())) return;
    await sb.from("knowledge_versions").update({ status: "succeeded", chunk_count: chunks.length, completed_at: new Date().toISOString(), error: null }).eq("id", v.id);
    // Activate; publication is never inherited by a new version.
    await sb.from("knowledge_sources").update({ active_version_id: v.id, published_version_id: null }).eq("id", v.source_id);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Reading failed";
    await sb.from("knowledge_versions").update({ status: "failed", error: message.slice(0, 1000), completed_at: new Date().toISOString() }).eq("id", v.id);
    await sb.from("knowledge_chunks").delete().eq("version_id", v.id);
  }
}
