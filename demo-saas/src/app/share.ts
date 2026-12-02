/**
 * Share links: the whole project travels in the URL fragment, so no server is involved.
 *   https://<origin>/editor#pub:<base64url(UTF-8 JSON {name, blocks, code, python?})>
 */

import type { Project } from "../contracts";
import { createProject, setCurrentProjectId } from "../store/projects";
import { toast } from "../ui/toast";

const HASH_PREFIX = "#pub:";

export interface SharePayload {
  name: string;
  blocks: unknown | null;
  code: string;
  python?: string;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlToBytes(text: string): Uint8Array {
  let b64 = text.replace(/-/g, "+").replace(/_/g, "/").replace(/\s+/g, "");
  while (b64.length % 4) b64 += "=";
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** Encodes a project payload (base64url of UTF-8 JSON). */
export function encodeSharePayload(p: Pick<Project, "name" | "blocks" | "code" | "python">): string {
  const payload: SharePayload = { name: p.name, blocks: p.blocks ?? null, code: p.code };
  if (typeof p.python === "string" && p.python) payload.python = p.python;
  return bytesToBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
}

/** Decodes a payload produced by encodeSharePayload; null when it is damaged. */
export function decodeSharePayload(encoded: string): SharePayload | null {
  try {
    const json = new TextDecoder("utf-8", { fatal: true }).decode(base64UrlToBytes(encoded));
    const data: unknown = JSON.parse(json);
    if (!isRecord(data) || typeof data.code !== "string") return null;
    if (data.blocks !== undefined && data.blocks !== null && !isRecord(data.blocks)) return null;
    const payload: SharePayload = {
      name: typeof data.name === "string" && data.name.trim() ? data.name.trim() : "Untitled",
      blocks: data.blocks ?? null,
      code: data.code,
    };
    if (typeof data.python === "string" && data.python) payload.python = data.python;
    return payload;
  } catch {
    return null;
  }
}

/** Absolute link that opens a copy of the project in the editor. */
export function encodeShareLink(p: Project): string {
  return `${window.location.origin}/editor${HASH_PREFIX}${encodeSharePayload(p)}`;
}

function readShareHash(): string | null {
  const hash = window.location.hash;
  if (hash.startsWith(HASH_PREFIX)) return hash.slice(HASH_PREFIX.length);
  // Some apps percent-encode the colon when a link is pasted.
  if (hash.toLowerCase().startsWith("#pub%3a")) return hash.slice("#pub%3a".length);
  return null;
}

function clearHash(): void {
  window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
}

/**
 * If the URL carries a "#pub:" share payload: imports it as a new project, makes it the current project,
 * removes the fragment from the URL and returns the project. Otherwise returns null.
 */
export function tryImportFromHash(): Project | null {
  const encoded = readShareHash();
  if (encoded === null) return null;
  clearHash();
  const payload = decodeSharePayload(encoded);
  if (!payload) {
    toast("This share link is damaged and could not be opened.", "warning");
    return null;
  }
  const hasBlocks = payload.blocks !== null;
  const project = createProject(payload.name, {
    blocks: payload.blocks,
    code: payload.code,
    // A project shared without blocks only exists as code: open it in JavaScript so nothing is lost.
    mode: hasBlocks || !payload.code.trim() ? "blocks" : "js",
    ...(payload.python ? { python: payload.python } : {}),
  });
  setCurrentProjectId(project.id);
  return project;
}
