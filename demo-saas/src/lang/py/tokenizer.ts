/**
 * Python tokenizer: names, numbers, strings (single, double and triple quoted, with r/u/b
 * prefixes), operators, NEWLINE/INDENT/DEDENT from indentation, and whole-line comments
 * (emitted after the indentation of the line that follows them so they land in its block).
 */

export type TokenKind = "name" | "number" | "string" | "op" | "newline" | "indent" | "dedent" | "comment" | "eof";

export interface Token {
  kind: TokenKind;
  /** Name/operator text, number source, decoded string value, comment text. */
  value: string;
  line: number;
  /** Strings: written with triple quotes. */
  triple?: boolean;
}

export class PySyntaxError extends Error {
  constructor(
    message: string,
    readonly line: number,
  ) {
    super(message);
    this.name = "PySyntaxError";
  }
}

const OPERATORS = [
  "**=", "//=", ">>=", "<<=", "->", "**", "//", "==", "!=", "<=", ">=", "+=", "-=", "*=", "/=", "%=", "&=", "|=",
  "^=", "<<", ">>", ":=", "+", "-", "*", "/", "%", "<", ">", "=", "(", ")", "[", "]", "{", "}", ",", ":", ".", ";",
  "@", "&", "|", "^", "~",
];

const STRING_PREFIX = /^(r|u|R|U|b|B|br|rb|Br|bR|BR|RB|Rb|rB)$/;
const FSTRING_PREFIX = /^(f|F|fr|rf|Fr|fR|FR|RF|Rf|rF)$/;

function isNameStart(ch: string): boolean {
  return /[A-Za-z_]/.test(ch) || ch.charCodeAt(0) > 127;
}

function isNameChar(ch: string): boolean {
  return /[A-Za-z0-9_]/.test(ch) || ch.charCodeAt(0) > 127;
}

function decodeEscape(src: string, i: number, line: number): [string, number] {
  const ch = src.charAt(i);
  switch (ch) {
    case "n":
      return ["\n", i + 1];
    case "t":
      return ["\t", i + 1];
    case "r":
      return ["\r", i + 1];
    case "0":
      return ["\0", i + 1];
    case "\\":
    case "'":
    case "\"":
      return [ch, i + 1];
    case "\n":
      return ["", i + 1];
    case "x": {
      const hex = src.slice(i + 1, i + 3);
      if (!/^[0-9a-fA-F]{2}$/.test(hex)) throw new PySyntaxError("Invalid \\x escape in string", line);
      return [String.fromCharCode(parseInt(hex, 16)), i + 3];
    }
    case "u": {
      const hex = src.slice(i + 1, i + 5);
      if (!/^[0-9a-fA-F]{4}$/.test(hex)) throw new PySyntaxError("Invalid \\u escape in string", line);
      return [String.fromCharCode(parseInt(hex, 16)), i + 5];
    }
    default:
      return [`\\${ch}`, i + 1];
  }
}

/** Splits Python source into tokens. Throws PySyntaxError. */
export function tokenize(source: string): Token[] {
  const src = source.replace(/\r\n?/g, "\n");
  const tokens: Token[] = [];
  const indents = [0];
  const pendingComments: Token[] = [];
  let i = 0;
  let line = 1;
  let depth = 0;
  let atLineStart = true;
  const n = src.length;

  const push = (kind: TokenKind, value: string, extra: Partial<Token> = {}): void => {
    tokens.push({ kind, value, line, ...extra });
  };

  while (i < n) {
    if (atLineStart && depth === 0) {
      let col = 0;
      let j = i;
      while (j < n && (src[j] === " " || src[j] === "\t" || src[j] === "\f")) {
        col = src[j] === "\t" ? Math.floor(col / 8) * 8 + 8 : col + 1;
        j++;
      }
      if (j >= n) {
        i = j;
        break;
      }
      if (src[j] === "\n") {
        i = j + 1;
        line++;
        continue;
      }
      if (src[j] === "#") {
        let k = j;
        while (k < n && src[k] !== "\n") k++;
        pendingComments.push({ kind: "comment", value: src.slice(j + 1, k).trim(), line });
        i = k;
        continue;
      }
      const top = indents[indents.length - 1] ?? 0;
      if (col > top) {
        indents.push(col);
        push("indent", "");
      } else if (col < top) {
        while (col < (indents[indents.length - 1] ?? 0)) {
          indents.pop();
          push("dedent", "");
        }
        if (col !== (indents[indents.length - 1] ?? 0)) throw new PySyntaxError("Indentation does not match any outer block", line);
      }
      tokens.push(...pendingComments.splice(0));
      i = j;
      atLineStart = false;
      continue;
    }

    const ch = src.charAt(i);
    if (ch === "\n") {
      if (depth === 0) {
        push("newline", "");
        atLineStart = true;
      }
      line++;
      i++;
      continue;
    }
    if (ch === " " || ch === "\t" || ch === "\f") {
      i++;
      continue;
    }
    if (ch === "\\" && src.charAt(i + 1) === "\n") {
      i += 2;
      line++;
      continue;
    }
    if (ch === "#") {
      while (i < n && src[i] !== "\n") i++;
      continue;
    }

    if (isNameStart(ch)) {
      let j = i + 1;
      while (j < n && isNameChar(src.charAt(j))) j++;
      const word = src.slice(i, j);
      const next = src.charAt(j);
      if ((next === "\"" || next === "'") && FSTRING_PREFIX.test(word)) throw new PySyntaxError("f-strings are not supported; join text with +", line);
      if ((next === "\"" || next === "'") && STRING_PREFIX.test(word)) {
        i = readString(j, /r/i.test(word));
        continue;
      }
      push("name", word);
      i = j;
      continue;
    }

    if (/[0-9]/.test(ch) || (ch === "." && /[0-9]/.test(src.charAt(i + 1)))) {
      const m = /^(0[xX][0-9a-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+|(?:[0-9][0-9_]*)?(?:\.[0-9_]*)?(?:[eE][+-]?[0-9_]+)?)/.exec(src.slice(i));
      const text = m?.[0] ?? ch;
      if (/[A-Za-z_]/.test(src.charAt(i + text.length))) throw new PySyntaxError(`Invalid number "${src.slice(i, i + text.length + 1)}"`, line);
      push("number", text.replace(/_/g, ""));
      i += text.length;
      continue;
    }

    if (ch === "\"" || ch === "'") {
      i = readString(i, false);
      continue;
    }

    const op = OPERATORS.find((o) => src.startsWith(o, i));
    if (!op) throw new PySyntaxError(`Unexpected character "${ch}"`, line);
    if (op === "(" || op === "[" || op === "{") depth++;
    if (op === ")" || op === "]" || op === "}") depth = Math.max(0, depth - 1);
    push("op", op);
    i += op.length;
  }

  function readString(start: number, raw: boolean): number {
    const quote = src.charAt(start);
    const triple = src.startsWith(quote.repeat(3), start);
    const startLine = line;
    let j = start + (triple ? 3 : 1);
    let value = "";
    for (;;) {
      if (j >= n) throw new PySyntaxError("Text is missing its closing quote", startLine);
      const c = src.charAt(j);
      if (triple ? src.startsWith(quote.repeat(3), j) : c === quote) {
        j += triple ? 3 : 1;
        break;
      }
      if (c === "\n") {
        if (!triple) throw new PySyntaxError("Text is missing its closing quote", startLine);
        line++;
        value += c;
        j++;
        continue;
      }
      if (c === "\\" && !raw) {
        if (src.charAt(j + 1) === "\n") line++;
        const [decoded, next] = decodeEscape(src, j + 1, line);
        value += decoded;
        j = next;
        continue;
      }
      value += c;
      j++;
    }
    tokens.push({ kind: "string", value, line: startLine, triple });
    return j;
  }

  const last = tokens[tokens.length - 1];
  if (last && last.kind !== "newline" && last.kind !== "dedent" && last.kind !== "indent") push("newline", "");
  tokens.push(...pendingComments.splice(0));
  while (indents.length > 1) {
    indents.pop();
    push("dedent", "");
  }
  push("eof", "");
  return tokens;
}
