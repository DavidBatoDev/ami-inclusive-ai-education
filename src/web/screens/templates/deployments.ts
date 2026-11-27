// Install templates for website deployments: one per common platform. Client-side text only; the
// snippet itself always comes from installSnippet(public_id) in ../../api.

export type PlatformId = "html" | "wordpress" | "shopify" | "builder" | "next";

export interface SnippetParts {
  /** The full <script> tag from installSnippet(). */
  tag: string;
  src: string;
  agent: string;
  api: string;
}

export interface PlatformTemplate {
  id: PlatformId;
  label: string;
  /** One line: where the snippet goes on this platform. */
  where: string;
  /** Short, ordered steps (≤ 4). */
  steps: string[];
  /** Language label for the code block. */
  lang: string;
  /** Code to paste on this platform. */
  code: (s: SnippetParts) => string;
}

/** The same <script> tag, one attribute per line (easier to read and paste). */
export function prettyTag(s: SnippetParts): string {
  return `<script
  src="${s.src}"
  data-agent="${s.agent}"
  data-ami-api="${s.api}"
  defer
></script>`;
}

/** Pull the attributes back out of the generated <script> tag. */
export function snippetParts(tag: string): SnippetParts {
  const attr = (name: string) => tag.match(new RegExp(`${name}="([^"]*)"`))?.[1] ?? "";
  return { tag, src: attr("src"), agent: attr("data-agent"), api: attr("data-ami-api") };
}

export const PLATFORMS: PlatformTemplate[] = [
  {
    id: "html",
    label: "Plain HTML",
    where: "Every page, just before the closing </body> tag.",
    steps: ["Open your site's HTML template or layout file.", "Paste the snippet just before </body>.", "Publish, then open your site."],
    lang: "HTML",
    code: (s) => prettyTag(s),
  },
  {
    id: "wordpress",
    label: "WordPress",
    where: "A footer code snippet, site wide.",
    steps: [
      "Install a header and footer code plugin (for example WPCode).",
      "Add a new snippet and choose Site Wide Footer.",
      "Paste the snippet, then activate it.",
    ],
    lang: "HTML",
    code: (s) => prettyTag(s),
  },
  {
    id: "shopify",
    label: "Shopify",
    where: "Your theme's theme.liquid, before </body>.",
    steps: [
      "In Shopify admin, open Online Store, then Themes.",
      "Choose Edit code and open layout/theme.liquid.",
      "Paste the snippet just before </body>, then save.",
    ],
    lang: "Liquid",
    code: (s) => `{%- comment -%} Ami website helper {%- endcomment -%}\n${prettyTag(s)}`,
  },
  {
    id: "builder",
    label: "Wix or Squarespace",
    where: "Custom code, body end, on all pages.",
    steps: [
      "Wix: Settings, Custom code, Add custom code. Squarespace: Settings, Advanced, Code injection.",
      "Paste the snippet into Body end (Wix) or Footer (Squarespace).",
      "Apply it to all pages, then publish.",
    ],
    lang: "HTML",
    code: (s) => prettyTag(s),
  },
  {
    id: "next",
    label: "React or Next.js",
    where: "Your root layout, once, after the app loads.",
    steps: [
      "Next.js: add the Script below to app/layout.tsx inside <body>.",
      "Other React apps: paste the plain snippet into index.html before </body>.",
      "Deploy, then open your site.",
    ],
    lang: "TSX",
    code: (s) =>
      `import Script from "next/script";\n\n// app/layout.tsx, inside <body>\n<Script\n  src="${s.src}"\n  data-agent="${s.agent}"\n  data-ami-api="${s.api}"\n  strategy="afterInteractive"\n/>`,
  },
];

/** Origins a visitor most likely means, from whatever they typed ("acme.ph", "www.acme.ph", a URL). */
export function originSuggestions(raw: string): string[] {
  const first = raw.split(/[\n,]/)[0]?.trim() ?? "";
  const host = first
    .replace(/^https?:\/\//i, "")
    .split(/[/?#]/)[0]
    .replace(/:\d+$/, "")
    .toLowerCase();
  const out: string[] = [];
  if (/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(host) && host !== "localhost") {
    const bare = host.replace(/^www\./, "");
    out.push(`https://www.${bare}`, `https://${bare}`);
  }
  out.push("http://localhost:3000");
  return out;
}
