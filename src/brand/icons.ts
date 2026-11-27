// Ami icons v1 (clean): quiet line icons for controls and small inline marks.
// Big moments (page headers, empty states, choices, onboarding) use illustrations instead:
// src/brand/illustrations.tsx. Icons stay small (16–20px) and never decorate headings.
//
// Usage:
//   import { Icon, ICON_PROPS } from "./brand/icons";
//   <Icon.add {...ICON_PROPS} />            // 18px, decorative
//   <Icon.search {...ICON_PROPS} size={16} />
//
// Drawn on a 24 x 24 grid, 1.75 stroke, round caps and joins, currentColor. The API (Icon.*,
// ICON_PROPS, ICON_SIZE, STATUS_ICON, DOC_ICON, docIcon) is unchanged from the pixel set.

import { createElement, type ComponentType, type CSSProperties, type SVGProps } from "react";
import type { DocType, Status } from "./lexicon";

/** The grid every icon is drawn on (units). */
export const ICON_GRID = 24;

/** Common sizes. 18 in controls and rows; 16 in chips; 20 in the sidebar; 40 for rare large marks. */
export const ICON_SIZE = { chip: 16, row: 18, button: 18, nav: 18, x2: 40 } as const;

/** Props every icon accepts. Color is always currentColor; set it on the parent with a text token. */
export interface IconProps {
  /** CSS px. Default 18. */
  size?: number;
  className?: string;
  style?: CSSProperties;
  /** Accessible name. When set the icon is announced (role="img"); otherwise pass aria-hidden. */
  title?: string;
  "aria-hidden"?: boolean | "true" | "false";
  strokeWidth?: number;
}

/** Icon component type, so components never import an icon package directly. */
export type IconComponent = ComponentType<IconProps>;

/** Default props: 18px, decorative. */
export const ICON_PROPS = {
  size: ICON_SIZE.row,
  "aria-hidden": true,
} as const satisfies IconProps;

/** Kept for API compatibility: sizes are no longer snapped. */
export function snapIconSize(size: number | undefined): number {
  return size ?? ICON_SIZE.row;
}

function svgProps({ size, className, style, title, strokeWidth, "aria-hidden": hidden }: IconProps): SVGProps<SVGSVGElement> {
  const px = size ?? ICON_SIZE.row;
  const named = !!title && hidden !== true && hidden !== "true";
  return {
    width: px,
    height: px,
    viewBox: `0 0 ${ICON_GRID} ${ICON_GRID}`,
    fill: "none",
    stroke: "currentColor",
    strokeWidth: strokeWidth ?? 1.75,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    focusable: "false",
    className: className ? `ami-icon ${className}` : "ami-icon",
    style,
    role: named ? "img" : undefined,
    "aria-label": named ? title : undefined,
    "aria-hidden": named ? undefined : true,
  };
}

function line(name: string, markup: string): IconComponent {
  const C = (props: IconProps) => createElement("svg", { ...svgProps(props), dangerouslySetInnerHTML: { __html: markup } });
  C.displayName = `Icon(${name})`;
  return C;
}

// ---- drawings (inner SVG markup on a 24 grid) ------------------------------------------------------
const P = {
  agent:
    '<path d="M6 6.5h12a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3h-5l-4 3v-3H6a3 3 0 0 1-3-3v-6a3 3 0 0 1 3-3Z"/><path d="M9.5 11.5v1.5M14.5 11.5v1.5"/><path d="M9 3.5l1.5 3M15 3.5l-1.5 3"/>',
  template: '<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="M3.5 9h17M9 9v11.5"/>',
  knowledgeBase:
    '<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H9v16H5.5A1.5 1.5 0 0 1 4 18.5Z"/><path d="M9 4h4v16H9"/><path d="m14.2 5.2 3.3-.9 3.2 12.4-3.3.9Z"/>',
  document: '<path d="M14 3H7.5A2.5 2.5 0 0 0 5 5.5v13A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V8Z"/><path d="M14 3v5h5"/>',
  passage:
    '<path d="M14 3H7.5A2.5 2.5 0 0 0 5 5.5v13A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V8Z"/><path d="M14 3v5h5M9 13h6M9 16.5h4"/>',
  source: '<path d="M7 3.5h10a1 1 0 0 1 1 1V21l-6-3.5L6 21V4.5a1 1 0 0 1 1-1Z"/>',
  answer: '<path d="M21 12a8.5 8.5 0 0 1-12.4 7.6L3.5 21l1.4-4.6A8.5 8.5 0 1 1 21 12Z"/><path d="M8.5 10.5h7M8.5 14h4.5"/>',
  question: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6"/><path d="M12 17h.01"/>',
  screenHelp: '<path d="m4.5 3.5 14.5 6.3-6.2 2-2 6.2Z"/><path d="m13 13 6 6"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".75" fill="currentColor"/>',
  overlay: '<rect x="3" y="4.5" width="18" height="15" rx="2.5"/><rect x="12" y="11.5" width="6.5" height="5" rx="1"/>',
  sessionBar: '<rect x="3" y="4.5" width="18" height="15" rx="2.5"/><path d="M7 15.5h10"/>',
  composer: '<path d="M9 4h6M9 20h6M12 4v16"/>',
  hotkey: '<rect x="3" y="6" width="18" height="12" rx="2.5"/><path d="M7 10h.01M11 10h.01M15 10h.01M8 14h8"/>',
  instructions: '<path d="M8 6h12M8 12h12M8 18h12"/><path d="M4 6h.01M4 12h.01M4 18h.01"/>',
  baseRules: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="m3.5 6 1 1 2-2M3.5 12l1 1 2-2M3.5 18l1 1 2-2"/>',
  language:
    '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.5 5.7 3.5 9s-1 6.3-3.5 9c-2.5-2.7-3.5-5.7-3.5-9s1-6.3 3.5-9Z"/>',
  answerLength: '<path d="M4 6h16M4 10h12M4 14h16M4 18h9"/>',
  voice: '<path d="M4 10v4M8 7v10M12 4v16M16 8v8M20 10.5v3"/>',
  latency: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M10 2.5h4"/>',
  onThisMac: '<rect x="4" y="5" width="16" height="11" rx="2"/><path d="M2.5 19.5h19"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>',
  listening: '<path d="M4 10v4M8 7v10M12 4v16M16 8v8M20 10.5v3"/>',
  readAloud: '<path d="M11 5 6.5 9H4v6h2.5l4.5 4Z"/><path d="M15.5 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11"/>',
  readAloudOff: '<path d="M11 5 6.5 9H4v6h2.5l4.5 4Z"/><path d="m16 9.5 5 5M21 9.5l-5 5"/>',
  processing: '<path d="M12 3a9 9 0 1 1-8.5 6"/>',
  ready: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  failed: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5h.01"/>',
  offline:
    '<path d="M3 3l18 18"/><path d="M8.5 8.5A5 5 0 0 0 7 12v1a4 4 0 0 0 4 4h2a4 4 0 0 0 2.6-1M17 13v-1a5 5 0 0 0-5-5"/><path d="M9.5 3v3.5M14.5 3v3.5M12 17v4"/>',
  bestGuess: '<path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.8L10 3.5h4L15.7 6h1.8A2.5 2.5 0 0 1 20 8.5v9a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 17.5Z"/><circle cx="12" cy="13" r="3.5"/>',
  dontKnow: '<circle cx="11" cy="11" r="7"/><path d="m20.5 20.5-4.5-4.5M8.5 11h5"/>',
  ask: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  start: '<path d="M7 4.5v15l12-7.5Z"/>',
  newAgent: '<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M12 8v8M8 12h8"/>',
  addDocuments:
    '<path d="M14 3H7.5A2.5 2.5 0 0 0 5 5.5v13A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V8Z"/><path d="M14 3v5h5M12 11.5v6M9 14.5h6"/>',
  add: '<path d="M12 5v14M5 12h14"/>',
  tryThisAgent: '<path d="M21 12a8.5 8.5 0 0 1-12.4 7.6L3.5 21l1.4-4.6A8.5 8.5 0 1 1 21 12Z"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
  next: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  retry: '<path d="M20 11.5A8 8 0 1 1 17.7 6"/><path d="M20 4v5h-5"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  more: '<path d="m6 9 6 6 6-6"/>',
  less: '<path d="m6 15 6-6 6 6"/>',
  edit: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16Z"/><path d="m13.5 6.5 4 4"/>',
  duplicate: '<rect x="8.5" y="8.5" width="12" height="12" rx="2.5"/><path d="M15.5 8.5V6A2.5 2.5 0 0 0 13 3.5H6A2.5 2.5 0 0 0 3.5 6v7A2.5 2.5 0 0 0 6 15.5h2.5"/>',
  delete: '<path d="M4 6.5h16M9.5 6.5V4.5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v2M6 6.5l1 12.5a2 2 0 0 0 2 1.5h6a2 2 0 0 0 2-1.5l1-12.5"/><path d="M10 11v5.5M14 11v5.5"/>',
  openExternal: '<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v4.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10"/>',
  back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20.5 20.5-4.5-4.5"/>',
  drop: '<path d="M12 3.5v11M7.5 10l4.5 4.5 4.5-4.5"/><path d="M4 15v3.5A2.5 2.5 0 0 0 6.5 21h11a2.5 2.5 0 0 0 2.5-2.5V15"/>',
  switchAgent: '<path d="m8 9 4-4 4 4M8 15l4 4 4-4"/>',
  chevronDown: '<path d="m6 9 6 6 6-6"/>',
  chevronRight: '<path d="m9 6 6 6-6 6"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.5h.01"/>',
  settings: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  theme: '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/>',
  permissionAccessibility: '<circle cx="12" cy="4.5" r="1.75"/><path d="M5 8.5 12 10l7-1.5M12 10v4.5M9 21l3-6.5 3 6.5"/>',
  permissionScreen: '<rect x="3" y="4" width="18" height="12.5" rx="2"/><path d="M8.5 20.5h7M12 16.5v4"/>',
  pptx: '<rect x="3" y="4" width="18" height="12.5" rx="2"/><path d="M12 16.5V20M8.5 20h7M8 12.5v-3M12 12.5V8M16 12.5v-2"/>',
  // ---- navigation and chrome (v1) ----
  overview: '<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>',
  key: '<circle cx="8" cy="15" r="4.5"/><path d="m11.2 11.8 8.3-8.3M16.5 6.5l2.5 2.5M14 9l2 2"/>',
  globe:
    '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.5 5.7 3.5 9s-1 6.3-3.5 9c-2.5-2.7-3.5-5.7-3.5-9s1-6.3 3.5-9Z"/>',
  activity: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  building: '<path d="M4 21V5.5A1.5 1.5 0 0 1 5.5 4h8A1.5 1.5 0 0 1 15 5.5V21M15 10h3.5a1.5 1.5 0 0 1 1.5 1.5V21M2.5 21h19"/><path d="M8 8h3M8 12h3M8 16h3"/>',
  logout: '<path d="M15 4h3.5A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5H15"/><path d="M10 16.5 5.5 12 10 7.5M5.5 12H15"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  copy: '<rect x="8.5" y="8.5" width="12" height="12" rx="2.5"/><path d="M15.5 8.5V6A2.5 2.5 0 0 0 13 3.5H6A2.5 2.5 0 0 0 3.5 6v7A2.5 2.5 0 0 0 6 15.5h2.5"/>',
  dots: '<circle cx="5.5" cy="12" r="1" fill="currentColor"/><circle cx="12" cy="12" r="1" fill="currentColor"/><circle cx="18.5" cy="12" r="1" fill="currentColor"/>',
  code: '<path d="m8.5 7-5 5 5 5M15.5 7l5 5-5 5"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18.5 14a6.5 6.5 0 0 1 3 6"/>',
  shield: '<path d="M12 3 4.5 6v5.5c0 4.6 3.1 8.2 7.5 9.5 4.4-1.3 7.5-4.9 7.5-9.5V6Z"/><path d="m9 12 2 2 4-4"/>',
  link: '<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/>',
  upload: '<path d="M12 15V4M7.5 8.5 12 4l4.5 4.5"/><path d="M4 15v3.5A2.5 2.5 0 0 0 6.5 21h11a2.5 2.5 0 0 0 2.5-2.5V15"/>',
  text: '<path d="M5 6V4.5h14V6M12 4.5v15M9 19.5h6"/>',
  filter: '<path d="M4 5h16l-6 7.5V19l-4 1.5v-8Z"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  lock: '<rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
  sparkle: '<path d="M12 3.5 13.8 10 20.5 12l-6.7 2L12 20.5 10.2 14 3.5 12l6.7-2Z"/>',
} as const;

const Processing: IconComponent = (props) =>
  createElement("svg", {
    ...svgProps(props),
    dangerouslySetInnerHTML: { __html: '<circle cx="12" cy="12" r="9" opacity=".2"/><path d="M12 3a9 9 0 0 1 9 9"/>' },
  });
(Processing as { displayName?: string }).displayName = "Icon(processing)";

export const Icon = {
  // Things
  agent: line("agent", P.agent),
  template: line("template", P.template),
  knowledgeBase: line("knowledgeBase", P.knowledgeBase),
  document: line("document", P.document),
  passage: line("passage", P.passage),
  source: line("source", P.source),
  answer: line("answer", P.answer),
  question: line("question", P.question),
  screenHelp: line("screenHelp", P.screenHelp),
  target: line("target", P.target),
  overlay: line("overlay", P.overlay),
  sessionBar: line("sessionBar", P.sessionBar),
  composer: line("composer", P.composer),
  hotkey: line("hotkey", P.hotkey),
  instructions: line("instructions", P.instructions),
  baseRules: line("baseRules", P.baseRules),
  language: line("language", P.language),
  answerLength: line("answerLength", P.answerLength),
  voice: line("voice", P.voice),
  latency: line("latency", P.latency),
  onThisMac: line("onThisMac", P.onThisMac),

  // Input and output
  pushToTalk: line("pushToTalk", P.mic),
  listening: line("listening", P.listening),
  readAloud: line("readAloud", P.readAloud),
  readAloudOff: line("readAloudOff", P.readAloudOff),

  // Status
  processing: Processing, // add className="ami-icon-spin" to animate (reduced-motion aware)
  ready: line("ready", P.ready),
  failed: line("failed", P.failed),
  offline: line("offline", P.offline),
  bestGuess: line("bestGuess", P.bestGuess),
  dontKnow: line("dontKnow", P.dontKnow),

  // Actions
  ask: line("ask", P.ask),
  start: line("start", P.start),
  newAgent: line("newAgent", P.newAgent),
  addDocuments: line("addDocuments", P.addDocuments),
  add: line("add", P.add),
  tryThisAgent: line("tryThisAgent", P.tryThisAgent),
  stop: line("stop", P.stop),
  next: line("next", P.next),
  retry: line("retry", P.retry),
  close: line("close", P.close),
  more: line("more", P.more),
  less: line("less", P.less),
  edit: line("edit", P.edit),
  duplicate: line("duplicate", P.duplicate),
  delete: line("delete", P.delete),
  openExternal: line("openExternal", P.openExternal),
  back: line("back", P.back),
  search: line("search", P.search),
  drop: line("drop", P.drop),

  // Pickers and help
  switchAgent: line("switchAgent", P.switchAgent),
  chevronDown: line("chevronDown", P.chevronDown),
  chevronRight: line("chevronRight", P.chevronRight),
  info: line("info", P.info),

  // Settings and onboarding
  settings: line("settings", P.settings),
  theme: line("theme", P.theme),
  sun: line("sun", P.sun),
  permissionAccessibility: line("permissionAccessibility", P.permissionAccessibility),
  permissionScreen: line("permissionScreen", P.permissionScreen),
  mic: line("mic", P.mic),

  // Navigation and chrome (v1)
  overview: line("overview", P.overview),
  key: line("key", P.key),
  globe: line("globe", P.globe),
  activity: line("activity", P.activity),
  chart: line("chart", P.chart),
  building: line("building", P.building),
  logout: line("logout", P.logout),
  check: line("check", P.check),
  copy: line("copy", P.copy),
  dots: line("dots", P.dots),
  code: line("code", P.code),
  eye: line("eye", P.eye),
  users: line("users", P.users),
  shield: line("shield", P.shield),
  link: line("link", P.link),
  upload: line("upload", P.upload),
  text: line("text", P.text),
  filter: line("filter", P.filter),
  calendar: line("calendar", P.calendar),
  lock: line("lock", P.lock),
  sparkle: line("sparkle", P.sparkle),
} as const satisfies Record<string, IconComponent>;

export type IconName = keyof typeof Icon;

/** Kept for the brand showcase. v1 draws every icon in the same line style. */
export const CUSTOM_ICONS: readonly IconName[] = [];

/** Document icon per file type (knowledge-base rows). */
export const DOC_ICON = {
  pdf: Icon.document,
  txt: Icon.passage,
  md: Icon.passage,
  docx: Icon.document,
  pptx: line("pptx", P.pptx),
} as const satisfies Record<DocType, IconComponent>;

/** Icon for a status chip. */
export const STATUS_ICON = {
  processing: Icon.processing,
  ready: Icon.ready,
  failed: Icon.failed,
  offline: Icon.offline,
} as const satisfies Record<Status, IconComponent>;

/** Icon for a file name, by extension. Unknown types get Icon.document. */
export function docIcon(fileName: string): IconComponent {
  const ext = fileName.split(".").pop()?.toLowerCase() ?? "";
  return (DOC_ICON as Record<string, IconComponent>)[ext] ?? Icon.document;
}
