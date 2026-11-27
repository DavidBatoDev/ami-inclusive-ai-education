// Agent templates and form helpers for the agent studio (client-side only; nothing here calls the API).
// A template prefills the studio's fields; the owner reviews every field before saving.
import type { IllustrationName } from "../../../brand/illustrations";
import type { ApprovalMode, ToolName } from "../../api";

export type ActionTool = Extract<ToolName, "form_input" | "left_click" | "navigate">;

export interface AgentTemplate {
  id: string;
  /** Gallery card title. */
  title: string;
  /** One line under the title. */
  blurb: string;
  illustration: IllustrationName;
  name: string;
  description: string;
  instructions: string;
  communication_style: string;
  tools: ActionTool[];
  approval_mode: ApprovalMode;
  /** Shown as visitor chips in the live preview. */
  sampleQuestions: string[];
}

export const AGENT_TEMPLATES: AgentTemplate[] = [
  {
    id: "support",
    title: "Customer support",
    blurb: "Answers questions and points to the right page.",
    illustration: "executions",
    name: "Help desk",
    description: "Answers customer questions about our products, accounts and policies, and shows where to find things on the site.",
    instructions: [
      "You are the help desk for our business.",
      "Answer only from the published knowledge. If the answer is not there, say so and offer the contact page.",
      "Keep answers short: one or two sentences, then point at the control the visitor needs.",
      "Never promise refunds, discounts or delivery dates. Send those requests to a human.",
    ].join("\n"),
    communication_style: "Friendly",
    tools: ["navigate"],
    approval_mode: "every_action",
    sampleQuestions: ["How do I reset my password?", "Where can I see my invoices?", "How do I contact support?"],
  },
  {
    id: "bookings",
    title: "Bookings & appointments",
    blurb: "Helps visitors pick a service and fill the booking form.",
    illustration: "launch",
    name: "Booking assistant",
    description: "Helps visitors choose a service, check opening hours and fill in the booking form.",
    instructions: [
      "You help visitors book an appointment.",
      "Ask which service they need, then open the booking page and help fill the ordinary fields.",
      "Confirm the date and time in plain words before the visitor submits.",
      "The visitor always presses the final Book or Pay button.",
    ].join("\n"),
    communication_style: "Warm",
    tools: ["form_input", "left_click", "navigate"],
    approval_mode: "consequential_only",
    sampleQuestions: ["Can I book for Saturday morning?", "How long is a consultation?", "Can I reschedule?"],
  },
  {
    id: "lgu",
    title: "Government services",
    blurb: "Guides residents through permits and requirements.",
    illustration: "knowledge",
    name: "Permits guide",
    description: "Guides residents through permits, clearances and requirements, step by step, in plain language.",
    instructions: [
      "You help residents with permits, clearances and certificates.",
      "List the requirements and fees exactly as published, then show the right form.",
      "Use simple words. Taglish is welcome when the resident writes in Taglish.",
      "Never ask for ID numbers or payment details in chat.",
    ].join("\n"),
    communication_style: "Warm and Taglish-friendly",
    tools: ["form_input", "navigate"],
    approval_mode: "every_action",
    sampleQuestions: ["Ano ang requirements sa barangay clearance?", "How much is the business permit?", "Where do I file?"],
  },
  {
    id: "store",
    title: "Store & orders",
    blurb: "Sizes, shipping, returns and the right product page.",
    illustration: "workspace",
    name: "Shop assistant",
    description: "Helps shoppers with sizes, shipping times and returns, and opens the right product page.",
    instructions: [
      "You help shoppers find products and understand our policies.",
      "Answer sizing, shipping and return questions from the published knowledge.",
      "Open product and category pages when it helps. Do not add items to the cart unless asked.",
      "The shopper always presses Checkout and Pay.",
    ].join("\n"),
    communication_style: "Friendly",
    tools: ["left_click", "navigate"],
    approval_mode: "consequential_only",
    sampleQuestions: ["Do you ship to Cebu?", "What size should I get?", "How do returns work?"],
  },
  {
    id: "onboarding",
    title: "Onboarding guide",
    blurb: "Walks new users through their first steps in your app.",
    illustration: "deployments",
    name: "Onboarding guide",
    description: "Walks new users through setting up their account and their first project in our app.",
    instructions: [
      "You guide new users through their first steps in the app.",
      "Point at each control in order and explain it in one sentence.",
      "Fill ordinary fields when the user asks. Let the user press Create, Invite and Save.",
      "If a step fails, explain what went wrong and what to try next.",
    ].join("\n"),
    communication_style: "Professional",
    tools: ["form_input", "left_click", "navigate"],
    approval_mode: "consequential_only",
    sampleQuestions: ["How do I create my first project?", "How do I invite my team?", "Where are the settings?"],
  },
  {
    id: "leads",
    title: "Lead capture",
    blurb: "Answers pre-sales questions and opens the contact form.",
    illustration: "team",
    name: "Sales concierge",
    description: "Answers pre-sales questions about our services and helps interested visitors reach the team.",
    instructions: [
      "You answer questions from people considering our services.",
      "Explain what we offer and who it is for, using the published knowledge only.",
      "When a visitor is interested, open the contact form and help fill name and company.",
      "Never quote prices that are not published. Offer a call with the team instead.",
    ].join("\n"),
    communication_style: "Concise",
    tools: ["form_input", "navigate"],
    approval_mode: "every_action",
    sampleQuestions: ["What does your service include?", "Do you work with small teams?", "Can I talk to someone?"],
  },
];

/** Communication style chips (the field stays free text). */
export const STYLE_PRESETS = ["Friendly", "Professional", "Warm and Taglish-friendly", "Concise"] as const;

/** One-tap snippets appended to the instructions. */
export const INSTRUCTION_SNIPPETS: { label: string; text: string }[] = [
  { label: "Answer only from knowledge", text: "Answer only from the published knowledge. If it is not there, say so." },
  { label: "Keep it short", text: "Keep answers to one or two sentences, then point at the right control." },
  { label: "Hand off to a human", text: "When a visitor is upset or asks for a person, share the contact page." },
  { label: "No pricing talk", text: "Never discuss pricing that is not published. Send those questions to sales." },
  { label: "Taglish welcome", text: "Reply in Taglish when the visitor writes in Taglish." },
];

/** Description starters. */
export const DESCRIPTION_SNIPPETS = [
  "Answers questions about our services and opening hours.",
  "Helps visitors find the right page and fill in forms.",
  "Guides new users through their first steps in our app.",
];

/** Session limit presets. */
export const LIMIT_PRESETS: { id: string; label: string; hint: string; calls: number; tokens: number }[] = [
  { id: "light", label: "Light", hint: "Quick answers", calls: 20, tokens: 200000 },
  { id: "standard", label: "Standard", hint: "Most websites", calls: 40, tokens: 500000 },
  { id: "generous", label: "Generous", hint: "Long guided tasks", calls: 80, tokens: 1500000 },
];

/** A greeting in the chosen style, for the live preview. */
export function greetingFor(name: string, style: string, description: string): string {
  const who = name.trim() || "your assistant";
  const s = style.toLowerCase();
  const about = description.trim().split(/(?<=\.)\s/)[0];
  if (/taglish/.test(s)) return `Hi po! I'm ${who}. Paano kita matutulungan today?`;
  if (/concise|short|brief/.test(s)) return `Hi, I'm ${who}. Ask me anything.`;
  if (/professional|formal/.test(s)) return `Hello, I'm ${who}. How can I help you today?`;
  if (/warm/.test(s)) return `Hello and welcome! I'm ${who}. What can I do for you?`;
  return about ? `Hi! I'm ${who}. ${about}` : `Hi! I'm ${who}. What can I help you with?`;
}
