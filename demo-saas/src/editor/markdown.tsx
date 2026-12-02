/**
 * Small Markdown renderer for tutorial steps, plus a light code highlighter for hints.
 *
 * Supported: paragraphs, #-headings, bullet and numbered lists, fenced code, **bold**, *italic*,
 * `code`, [links](https://...) and MakeCode block references ``||basic:show icon||``.
 * Block references, and bold text naming a block ("**show icon**") are drawn as a pill in the block's
 * category colour; bold category names ("**Basic**") are written in their colour.
 */

import type { ReactNode } from "react";
import { classifyTerm } from "./tutorialTerms";

export type CategoryColor = (category: string) => string;

const INLINE =
  /``?\|\|([a-z_]+):([^|`]+)\|\|``?|\|\|([a-z_]+):([^|]+)\|\||`([^`]+)`|\*\*(.+?)\*\*|\*([^*\s][^*]*?)\*|\[([^\]]+)\]\(([^)\s]+)\)/g;

function renderInline(text: string, colorFor: CategoryColor, keyPrefix: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = new RegExp(INLINE.source, "g");
  let last = 0;
  let n = 0;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const key = `${keyPrefix}-${n++}`;
    const category = m[1] ?? m[3];
    const blockLabel = m[2] ?? m[4];
    if (category && blockLabel) {
      out.push(
        <span key={key} className="ed-md__block" style={{ background: colorFor(category) }}>
          {blockLabel.trim()}
        </span>,
      );
    } else if (m[5] !== undefined) {
      out.push(<code key={key}>{m[5]}</code>);
    } else if (m[6] !== undefined) {
      const term = classifyTerm(m[6]);
      if (term?.kind === "block") {
        out.push(
          <span key={key} className="ed-md__block" style={{ background: colorFor(term.category) }}>
            {m[6].trim()}
          </span>,
        );
      } else if (term?.kind === "category") {
        out.push(
          <strong key={key} className="ed-md__category" style={{ color: colorFor(term.category) }}>
            {m[6]}
          </strong>,
        );
      } else {
        out.push(<strong key={key}>{renderInline(m[6], colorFor, key)}</strong>);
      }
    } else if (m[7] !== undefined) {
      out.push(<em key={key}>{renderInline(m[7], colorFor, key)}</em>);
    } else if (m[8] !== undefined && m[9] !== undefined) {
      out.push(
        /^https?:\/\//i.test(m[9]) ? (
          <a key={key} href={m[9]} target="_blank" rel="noopener noreferrer">
            {m[8]}
          </a>
        ) : (
          <span key={key}>{m[8]}</span>
        ),
      );
    }
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

interface ListState {
  ordered: boolean;
  items: string[];
}

/** Renders a Markdown string as React nodes. */
export function renderMarkdown(source: string, colorFor: CategoryColor): ReactNode[] {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  const out: ReactNode[] = [];
  const state: { para: string[]; list: ListState | null } = { para: [], list: null };
  let key = 0;

  const flushPara = () => {
    if (state.para.length === 0) return;
    const k = `p${key++}`;
    out.push(<p key={k}>{renderInline(state.para.join(" "), colorFor, k)}</p>);
    state.para = [];
  };
  const flushList = () => {
    const list = state.list;
    if (!list) return;
    const k = `l${key++}`;
    const items = list.items.map((item, i) => <li key={i}>{renderInline(item, colorFor, `${k}-${i}`)}</li>);
    out.push(list.ordered ? <ol key={k}>{items}</ol> : <ul key={k}>{items}</ul>);
    state.list = null;
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^\s*```/.test(line)) {
      flushPara();
      flushList();
      const body: string[] = [];
      i++;
      while (i < lines.length && !/^\s*```\s*$/.test(lines[i])) {
        body.push(lines[i]);
        i++;
      }
      out.push(
        <pre key={`c${key++}`} className="ed-md__code">
          <code>{body.join("\n")}</code>
        </pre>,
      );
      continue;
    }
    if (!line.trim()) {
      flushPara();
      flushList();
      continue;
    }
    const heading = /^\s*#{1,6}\s+(.*)$/.exec(line);
    if (heading) {
      flushPara();
      flushList();
      const k = `h${key++}`;
      out.push(
        <h3 key={k} className="ed-md__heading">
          {renderInline(heading[1], colorFor, k)}
        </h3>,
      );
      continue;
    }
    const bullet = /^\s*[-*+]\s+(.*)$/.exec(line);
    const numbered = /^\s*\d+[.)]\s+(.*)$/.exec(line);
    const item = bullet ?? numbered;
    if (item) {
      flushPara();
      const ordered = numbered !== null && bullet === null;
      if (!state.list || state.list.ordered !== ordered) {
        flushList();
        state.list = { ordered, items: [] };
      }
      state.list.items.push(item[1]);
      continue;
    }
    if (state.list && /^\s{2,}\S/.test(line)) {
      const items = state.list.items;
      items[items.length - 1] += " " + line.trim();
      continue;
    }
    flushList();
    state.para.push(line.trim());
  }
  flushPara();
  flushList();
  return out;
}

const TS_KEYWORDS = new Set([
  "let", "const", "var", "function", "return", "if", "else", "for", "of", "in", "while", "do", "break", "continue",
  "true", "false", "null", "undefined", "new", "typeof", "switch", "case", "default", "class", "this",
]);

const PY_KEYWORDS = new Set([
  "def", "return", "if", "elif", "else", "for", "in", "while", "break", "continue", "True", "False", "None", "and",
  "or", "not", "global", "pass", "lambda", "class", "import", "from", "as", "is",
]);

/** Colours keywords, strings, numbers, comments and enum-like names (TypeScript or Python). */
export function highlightCode(code: string, language: "typescript" | "python"): ReactNode[] {
  const python = language === "python";
  const keywords = python ? PY_KEYWORDS : TS_KEYWORDS;
  const token = python
    ? /(#[^\n]*)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')|\b(\d+(?:\.\d+)?)\b|\b([A-Za-z_]\w*)\b/g
    : /(\/\/[^\n]*)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`)|\b(\d+(?:\.\d+)?)\b|\b([A-Za-z_$][\w$]*)\b/g;
  const out: ReactNode[] = [];
  let last = 0;
  let n = 0;
  for (let m = token.exec(code); m; m = token.exec(code)) {
    let cls: string | null = null;
    if (m[1] !== undefined) cls = "ed-hl-comment";
    else if (m[2] !== undefined) cls = "ed-hl-string";
    else if (m[3] !== undefined) cls = "ed-hl-number";
    else if (m[4] !== undefined) {
      if (keywords.has(m[4])) cls = "ed-hl-keyword";
      else if (/^[A-Z]/.test(m[4]) && !python) cls = "ed-hl-type";
    }
    if (!cls) continue;
    if (m.index > last) out.push(code.slice(last, m.index));
    out.push(
      <span key={n++} className={cls}>
        {m[0]}
      </span>,
    );
    last = m.index + m[0].length;
  }
  if (last < code.length) out.push(code.slice(last));
  return out;
}
