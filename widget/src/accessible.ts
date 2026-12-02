/** A small accessibility view of the DOM: enough to read a page the way a screen reader does. */
import sensitiveFields from "./vendor/sensitive-fields.json";

const ROLE_BY_TAG: Record<string, string> = {
  A: "link",
  BUTTON: "button",
  SELECT: "combobox",
  TEXTAREA: "textbox",
  SUMMARY: "button",
  H1: "heading",
  H2: "heading",
  H3: "heading",
  H4: "heading",
  H5: "heading",
  H6: "heading",
  IMG: "image",
  P: "text",
  LI: "listitem",
  TD: "cell",
  TH: "cell",
  LABEL: "text",
  DIALOG: "dialog",
};

const ROLE_BY_INPUT_TYPE: Record<string, string> = {
  button: "button",
  checkbox: "checkbox",
  image: "button",
  radio: "radio",
  range: "slider",
  reset: "button",
  search: "searchbox",
  submit: "button",
};

const INTERACTIVE_ROLES = new Set([
  "button",
  "checkbox",
  "combobox",
  "link",
  "listbox",
  "menuitem",
  "radio",
  "searchbox",
  "slider",
  "switch",
  "tab",
  "textbox",
]);

/** Autofill tokens for values that must never leave the page. */
const escape = (value: string): string => value.replace(/[.*+?^${}()|[\]\\-]/g, "\\$&");
const SENSITIVE_AUTOCOMPLETE = new RegExp(
  `^(${sensitiveFields.autocomplete_prefixes.map(escape).join("|")})`,
);
/** Shared with the backend (pilot/schemas.py SENSITIVE_TERMS); whole-word matches only. */
const SENSITIVE_TERMS = new RegExp(
  `(?<![a-z])(${sensitiveFields.terms.map(escape).join("|")})(?![a-z])`,
  "i",
);

export function roleOf(element: Element): string {
  const explicit = element.getAttribute("role");
  if (explicit) return explicit.trim().split(/\s+/)[0]!;
  // SVG tag names are lowercase ("a", "g"); HTML ones are uppercase.
  const tag = element.tagName.toUpperCase();
  if (tag === "A" && !element.hasAttribute("href")) return "generic";
  if (tag === "INPUT") {
    const type = (element.getAttribute("type") ?? "text").toLowerCase();
    return type === "hidden" ? "generic" : (ROLE_BY_INPUT_TYPE[type] ?? "textbox");
  }
  if (element.getAttribute("contenteditable") === "true") return "textbox";
  return ROLE_BY_TAG[tag] ?? "generic";
}

export function isInteractive(element: Element): boolean {
  return INTERACTIVE_ROLES.has(roleOf(element));
}

export function isPassword(element: Element): boolean {
  const autocomplete = element.getAttribute("autocomplete") ?? "";
  return (
    (element.tagName === "INPUT" && element.getAttribute("type")?.toLowerCase() === "password") ||
    autocomplete.includes("password")
  );
}

/** True when a label, name, id or placeholder names payment, bank, ID, OTP or secret data. */
export function isSensitiveText(value: string): boolean {
  return SENSITIVE_TERMS.test(value.replace(/[_-]+/g, " "));
}

/** Fields whose contents stay out of everything sent to the backend. */
export function isSensitive(element: Element): boolean {
  if (isPassword(element)) return true;
  const autocomplete = element.getAttribute("autocomplete")?.toLowerCase() ?? "";
  if (SENSITIVE_AUTOCOMPLETE.test(autocomplete)) return true;
  if (!["INPUT", "SELECT", "TEXTAREA"].includes(element.tagName)) return false;
  const descriptors = [
    element.getAttribute("name"),
    element.getAttribute("id"),
    element.getAttribute("placeholder"),
    element.getAttribute("aria-label"),
    labelledBy(element),
    associatedLabel(element),
  ]
    .filter(Boolean)
    .join(" ");
  if (isSensitiveText(descriptors)) return true;
  // Short numeric inputs beside "code" are usually one-time codes.
  const max = Number(element.getAttribute("maxlength") ?? "0");
  return (
    element.getAttribute("inputmode") === "numeric" &&
    max >= 4 &&
    max <= 8 &&
    /code/i.test(descriptors)
  );
}

function clean(text: string | null | undefined): string {
  return (text ?? "").replace(/\s+/g, " ").trim();
}

function labelledBy(element: Element): string {
  const ids = element.getAttribute("aria-labelledby");
  if (!ids) return "";
  const document = element.ownerDocument;
  return clean(
    ids
      .split(/\s+/)
      .map((id) => document.getElementById(id)?.textContent ?? "")
      .join(" "),
  );
}

function associatedLabel(element: Element): string {
  const id = element.getAttribute("id");
  const byFor = id ? element.ownerDocument.querySelector(`label[for="${CSS.escape(id)}"]`) : null;
  const label = byFor ?? element.closest("label");
  if (!label) return "";
  // A wrapping <label> also contains the control itself (for example a select's options).
  const copy = label.cloneNode(true) as Element;
  copy.querySelectorAll("input, select, textarea, button").forEach((node) => node.remove());
  return clean(copy.textContent);
}

export function nameOf(element: Element): string {
  const direct = clean(element.getAttribute("aria-label")) || labelledBy(element);
  if (direct) return direct.slice(0, 200);
  const isField = ["INPUT", "SELECT", "TEXTAREA"].includes(element.tagName);
  if (isField) {
    const type = element.getAttribute("type")?.toLowerCase();
    if (type === "submit" || type === "button" || type === "reset") {
      return clean((element as HTMLInputElement).value).slice(0, 200);
    }
    const label = associatedLabel(element);
    return (label || clean(element.getAttribute("placeholder"))).slice(0, 200);
  }
  const fallback =
    clean(element.getAttribute("alt")) ||
    clean(element.textContent) ||
    clean(element.getAttribute("title"));
  return fallback.slice(0, 200);
}
