/**
 * Safe markdown for model text: **bold** and `code` become DOM nodes, everything else stays plain
 * text. Nothing is parsed as HTML, so text the model writes can never become markup.
 */
const INLINE = /\*\*(?=\S)([^*\n]*?\S)\*\*|`([^`\n]+)`/g;
const HEADING = /^\s{0,3}#{1,6}\s+(.+?)\s*#*\s*$/;

/** One line of text with **bold** and `code` spans. */
export function inlineMarkdown(text: string): DocumentFragment {
  const fragment = document.createDocumentFragment();
  const pattern = new RegExp(INLINE.source, "g");
  let last = 0;
  for (let match = pattern.exec(text); match; match = pattern.exec(text)) {
    if (match.index > last) fragment.append(text.slice(last, match.index));
    const code = match[2];
    const node = document.createElement(code === undefined ? "strong" : "code");
    node.textContent = code ?? match[1] ?? "";
    fragment.append(node);
    last = match.index + match[0].length;
  }
  if (last < text.length) fragment.append(text.slice(last));
  return fragment;
}

/** Multi-line answers (shown with pre-wrap): inline spans per line; a "## Heading" line shows bold. */
export function blockMarkdown(text: string): DocumentFragment {
  const fragment = document.createDocumentFragment();
  text.split("\n").forEach((line, index) => {
    if (index > 0) fragment.append("\n");
    const heading = HEADING.exec(line);
    if (!heading) {
      fragment.append(inlineMarkdown(line));
      return;
    }
    const strong = document.createElement("strong");
    strong.append(inlineMarkdown(heading[1] ?? ""));
    fragment.append(strong);
  });
  return fragment;
}
