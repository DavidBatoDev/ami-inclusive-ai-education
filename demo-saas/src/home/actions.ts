/** Home page actions that create or open projects and switch to the editor. */

import { navigate } from "../app/router";
import { decodeSharePayload } from "../app/share";
import type { EditorMode, Project } from "../contracts";
import { DEFAULT_PROJECT_NAME, createProject, parseProjectFile, setCurrentProjectId } from "../store/projects";
import type { Tutorial } from "../tutorials";

/** Makes `id` the current project and opens the editor. */
export function openProject(id: string): void {
  setCurrentProjectId(id);
  navigate("/editor");
}

/** Creates an empty project and opens it. An empty name becomes "Untitled". */
export function createAndOpenProject(name: string, mode: EditorMode = "blocks"): Project {
  const project = createProject(name.trim() || DEFAULT_PROJECT_NAME, { mode, blocks: null, code: "" });
  openProject(project.id);
  return project;
}

/** Starts a step-by-step tutorial in a new project. */
export function startTutorial(t: Tutorial): Project {
  const project = createProject(t.title, {
    tutorial: { id: t.id, step: 0 },
    code: t.startTs ?? "",
    blocks: null,
    mode: "blocks",
  });
  openProject(project.id);
  return project;
}

/** Opens an example as a new project; the editor builds the blocks from its code. */
export function openExample(t: Tutorial): Project {
  const project = createProject(t.title, { code: t.exampleTs ?? "", mode: "blocks", blocks: null });
  openProject(project.id);
  return project;
}

/** Starts a tutorial or opens an example, depending on its kind. */
export function openContent(t: Tutorial): Project {
  return t.kind === "tutorial" ? startTutorial(t) : openExample(t);
}

/** Largest project file we try to read (project files are a few kilobytes). */
const MAX_FILE_BYTES = 5 * 1024 * 1024;

/** Reads a project file, saves it as a new project and opens it. Throws an Error with a readable message. */
export async function importProjectFile(file: File): Promise<Project> {
  if (file.size > MAX_FILE_BYTES) throw new Error("This file is too big to be a Codebit project file.");
  let text: string;
  try {
    text = await file.text();
  } catch {
    throw new Error("This file could not be read.");
  }
  const data = parseProjectFile(text);
  const fallbackName = file.name.replace(/\.json$/i, "").replace(/^microbit-/, "") || DEFAULT_PROJECT_NAME;
  const project = createProject(data.name ?? fallbackName, data);
  openProject(project.id);
  return project;
}

/** Pulls the encoded payload out of a pasted share link ("…/editor#pub:<payload>"), or null. */
export function extractSharePayload(text: string): string | null {
  const value = text.trim();
  if (!value) return null;
  const marker = value.search(/#pub(?::|%3a)/i);
  if (marker >= 0) {
    const rest = value.slice(marker + 4);
    return rest.startsWith(":") ? rest.slice(1) : rest.slice(3);
  }
  // A bare payload (just the part after "#pub:").
  if (/^[A-Za-z0-9_-]{16,}$/.test(value)) return value;
  return null;
}

/** Opens a shared project link as a new project. Throws an Error with a readable message. */
export function importShareLink(text: string): Project {
  const encoded = extractSharePayload(text);
  if (encoded === null) {
    throw new Error("That doesn't look like a Codebit share link. Share links contain \"#pub:\".");
  }
  const payload = decodeSharePayload(encoded);
  if (!payload) throw new Error("This share link is damaged and could not be opened.");
  const hasBlocks = payload.blocks !== null;
  const project = createProject(payload.name, {
    blocks: payload.blocks,
    code: payload.code,
    // A project shared without blocks only exists as code: open it in JavaScript so nothing is lost.
    mode: hasBlocks || !payload.code.trim() ? "blocks" : "js",
    ...(payload.python ? { python: payload.python } : {}),
  });
  openProject(project.id);
  return project;
}
