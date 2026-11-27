// Knowledge extraction, chunking, crawling and embeddings. Embeddings: Supabase gte-small (384 dims),
// no provider key needed.

export interface Section { title: string | null; location: string; text: string; url?: string | null }
export interface Chunk { title: string | null; location: string; content: string; url: string | null }

const MAX_CHARS = 1400;
const MAX_CHUNKS = 5000;
const MAX_TEXT = 5_000_000;

// ---- extraction --------------------------------------------------------------------------------
export function splitMarkdown(text: string, fallbackTitle: string): Section[] {
  const out: Section[] = [];
  let heading: string | null = null;
  let buf: string[] = [];
  const flush = () => {
    const t = buf.join("\n").trim();
    if (t) out.push({ title: heading ?? fallbackTitle, location: heading ?? fallbackTitle, text: t });
    buf = [];
  };
  for (const line of text.slice(0, MAX_TEXT).split(/\r?\n/)) {
    const m = /^(#{1,6})\s+(.+?)\s*#*\s*$/.exec(line);
    if (m) {
      flush();
      heading = m[2].trim().slice(0, 300);
    } else buf.push(line);
  }
  flush();
  return out;
}

export async function extractPdf(bytes: Uint8Array): Promise<Section[]> {
  const { getDocumentProxy, extractText } = await import("npm:unpdf@0.12.1");
  const pdf = await getDocumentProxy(bytes);
  if (pdf.numPages > 500) throw new Error("PDF has more than 500 pages");
  const { text } = await extractText(pdf, { mergePages: false });
  const pages = (text as string[]).map((t, i) => ({ title: null, location: `Page ${i + 1}`, text: t.trim() })).filter((p) => p.text);
  if (!pages.length) throw new Error("no text found (scanned PDF?)");
  return pages;
}

export async function extractDocx(bytes: Uint8Array): Promise<Section[]> {
  const mammoth = (await import("npm:mammoth@1.8.0")).default;
  const { value: html } = await mammoth.convertToHtml({ buffer: bytes });
  return splitMarkdown(htmlToMarkdown(html), "Document");
}

/** PowerPoint: one section per slide ("Slide N"), text runs in reading order; speaker notes appended when present. */
export async function extractPptx(bytes: Uint8Array): Promise<Section[]> {
  const JSZip = (await import("npm:jszip@3.10.1")).default;
  const zip = await JSZip.loadAsync(bytes);
  const slideNo = (name: string) => Number(/(\d+)\.xml$/.exec(name)?.[1] ?? 0);
  const slides = Object.keys(zip.files).filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n)).sort((a, b) => slideNo(a) - slideNo(b));
  if (slides.length > 1000) throw new Error("Presentation has more than 1000 slides");
  const runs = (xml: string) =>
    xml.split(/<\/a:p>/).map((p) => [...p.matchAll(/<a:t(?:\s[^>]*)?>([\s\S]*?)<\/a:t>/g)].map((m) => decode(m[1])).join("").trim()).filter(Boolean).join("\n");
  const out: Section[] = [];
  for (const name of slides) {
    const n = slideNo(name);
    let text = runs(await zip.file(name)!.async("string"));
    // Speaker notes are linked from the slide's relationships file, not by number.
    const rels = await zip.file(`ppt/slides/_rels/slide${n}.xml.rels`)?.async("string");
    const target = rels && /Target="\.\.\/notesSlides\/(notesSlide\d+\.xml)"/.exec(rels)?.[1];
    const notes = target ? zip.file(`ppt/notesSlides/${target}`) : null;
    if (notes) {
      const t = runs(await notes.async("string")).replace(/^\d+$/gm, "").trim();
      if (t) text = `${text}\n\nNotes:\n${t}`.trim();
    }
    if (text.trim()) out.push({ title: `Slide ${n}`, location: `Slide ${n}`, text: text.trim() });
  }
  if (!out.length) throw new Error("No text found in the slides");
  return out;
}

/** Minimal HTML → markdown-ish text: headings kept as "#", boilerplate removed, tables flattened. */
export function htmlToMarkdown(html: string): string {
  let h = html
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(script|style|noscript|svg|nav|header|footer|aside|form|iframe|template)\b[\s\S]*?<\/\1>/gi, "");
  const main = /<main\b[\s\S]*?<\/main>/i.exec(h)?.[0] ?? /<article\b[\s\S]*?<\/article>/i.exec(h)?.[0];
  if (main) h = main;
  h = h
    .replace(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/gi, (_m, n, t) => `\n\n${"#".repeat(Number(n))} ${strip(t)}\n`)
    .replace(/<\/(td|th)>/gi, " | ")
    .replace(/<(br|\/p|\/div|\/li|\/tr|\/section)[^>]*>/gi, "\n")
    .replace(/<li[^>]*>/gi, "- ");
  return decode(strip(h)).replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}
const strip = (s: string) => s.replace(/<[^>]+>/g, "");
const decode = (s: string) =>
  s.replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/&#(\d+);/g, (_m, d) => String.fromCodePoint(Number(d)));

// ---- chunking: one section → passages of ≤1400 chars, on line then word boundaries, no overlap --
export function chunk(sections: Section[]): Chunk[] {
  const out: Chunk[] = [];
  for (const s of sections) {
    for (const piece of splitText(s.text)) {
      out.push({ title: s.title, location: (s.location || s.title || "Section").slice(0, 500), content: piece, url: s.url ?? null });
      if (out.length >= MAX_CHUNKS) throw new Error("document produces more than 5000 passages");
    }
  }
  return out;
}
function splitText(text: string): string[] {
  const parts: string[] = [];
  let cur = "";
  const push = () => { if (cur.trim()) parts.push(cur.trim()); cur = ""; };
  for (const line of text.split("\n")) {
    if ((cur + "\n" + line).length <= MAX_CHARS) { cur = cur ? cur + "\n" + line : line; continue; }
    push();
    if (line.length <= MAX_CHARS) { cur = line; continue; }
    for (const word of line.split(/\s+/)) {
      if ((cur + " " + word).length > MAX_CHARS) push();
      cur = cur ? cur + " " + word : word.slice(0, MAX_CHARS);
    }
  }
  push();
  return parts;
}

// ---- embeddings ---------------------------------------------------------------------------------
// deno-lint-ignore no-explicit-any
declare const Supabase: any;
let session: any = null;
export async function embed(text: string): Promise<number[]> {
  session ??= new Supabase.ai.Session("gte-small");
  return (await session.run(text, { mean_pool: true, normalize: true })) as number[];
}

// ---- crawl: same origin and path prefix, depth ≤3, ≤max pages, robots.txt, SSRF guard ------------
const UA = "AmiKnowledgeBot/1.0";
export async function crawl(start: string, maxPages: number): Promise<{ sections: Section[]; snapshot: { url: string; title: string; text: string }[] }> {
  const root = new URL(start);
  if (!/^https?:$/.test(root.protocol)) throw new Error("Only http and https URLs can be read");
  await assertPublicHost(root.hostname);
  const prefix = root.pathname.replace(/[^/]*$/, "");
  const disallow = await robots(root);
  const seen = new Set<string>();
  const queue: { url: URL; depth: number }[] = [{ url: root, depth: 0 }];
  const pages: { url: string; title: string; text: string }[] = [];
  let bytes = 0;
  const deadline = Date.now() + 120_000;

  while (queue.length && pages.length < maxPages && Date.now() < deadline) {
    const { url, depth } = queue.shift()!;
    url.hash = "";
    const key = url.toString();
    if (seen.has(key)) continue;
    seen.add(key);
    if (disallow.some((d) => url.pathname.startsWith(d))) continue;
    const res = await fetch(url, { headers: { "User-Agent": UA, Accept: "text/html,text/markdown,text/plain" }, redirect: "follow" }).catch(() => null);
    if (!res?.ok) continue;
    const final = new URL(res.url);
    if (final.origin !== root.origin) continue;
    const type = res.headers.get("content-type") ?? "";
    if (!/(text\/html|text\/markdown|text\/plain)/.test(type)) continue;
    const body = (await res.text()).slice(0, 2 * 1024 * 1024);
    bytes += body.length;
    if (bytes > 10 * 1024 * 1024) break;
    const isHtml = type.includes("html");
    const title = isHtml ? decode(strip(/<title[^>]*>([\s\S]*?)<\/title>/i.exec(body)?.[1] ?? "")).trim() || final.pathname : final.pathname;
    const text = isHtml ? htmlToMarkdown(body) : body;
    if (text.trim()) pages.push({ url: final.toString(), title: title.slice(0, 300), text });
    if (isHtml && depth < 3) {
      for (const m of body.matchAll(/<a\s[^>]*href=["']([^"'#]+)/gi)) {
        try {
          const next = new URL(m[1], final);
          if (next.origin === root.origin && next.pathname.startsWith(prefix) && !seen.has(next.toString())) queue.push({ url: next, depth: depth + 1 });
        } catch { /* bad link */ }
      }
    }
  }
  if (!pages.length) throw new Error("No readable pages found at that address");
  const sections = pages.flatMap((p) => splitMarkdown(p.text, p.title).map((s) => ({ ...s, url: p.url, location: s.location === p.title ? p.title : `${p.title} › ${s.location}` })));
  return { sections, snapshot: pages };
}

async function robots(root: URL): Promise<string[]> {
  const res = await fetch(new URL("/robots.txt", root), { headers: { "User-Agent": UA } }).catch(() => null);
  if (!res?.ok) return [];
  const rules: string[] = [];
  let applies = false;
  for (const raw of (await res.text()).split(/\r?\n/)) {
    const line = raw.replace(/#.*/, "").trim();
    const [k, ...rest] = line.split(":");
    const v = rest.join(":").trim();
    if (/^user-agent$/i.test(k)) applies = v === "*" || UA.toLowerCase().startsWith(v.toLowerCase());
    else if (applies && /^disallow$/i.test(k) && v) rules.push(v);
  }
  return rules;
}

async function assertPublicHost(host: string) {
  const bad = (ip: string) =>
    /^(127\.|10\.|0\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.)/.test(ip) ||
    /^(::1|fc|fd|fe80)/i.test(ip);
  if (/^(localhost|.*\.local|.*\.internal)$/i.test(host) || bad(host)) throw new Error("That address isn't public");
  try {
    const ips = [...(await Deno.resolveDns(host, "A").catch(() => [])), ...(await Deno.resolveDns(host, "AAAA").catch(() => []))];
    if (ips.some(bad)) throw new Error("That address isn't public");
  } catch (e) {
    if (e instanceof Error && e.message.includes("isn't public")) throw e;
  }
}
