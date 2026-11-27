// Knowledge templates: starting points that prefill the "New knowledge base" and "Add source" flows.
// Template-assisted only (there is no AI drafting endpoint for knowledge). Plain data, no I/O.
import type { IllustrationName } from "../../../brand/illustrations";
import type { Category, SourceKind } from "../../api";

export interface BaseTemplate {
  id: string;
  /** Card title in the gallery. */
  title: string;
  /** One line on the card. */
  blurb: string;
  illustration: IllustrationName;
  /** Prefilled knowledge base name and description ("" for Start blank). */
  name: string;
  description: string;
  /** Sources that usually belong in it (shown as a preview). */
  examples: string[];
  /** The source type to recommend first in "Add source". */
  recommendedKind?: SourceKind;
  /** Text template to suggest when the first source is written text. */
  textTemplate?: string;
}

export const BASE_TEMPLATES: BaseTemplate[] = [
  {
    id: "faq",
    title: "FAQ & policies",
    blurb: "Common questions and house rules",
    illustration: "executions",
    name: "FAQ and policies",
    description: "Questions visitors ask most, plus refund, privacy and house rules.",
    examples: ["Frequently asked questions", "Refund policy", "Privacy notice"],
    recommendedKind: "text",
    textTemplate: "faq",
  },
  {
    id: "services",
    title: "Services & requirements",
    blurb: "What you offer and what to bring",
    illustration: "workspace",
    name: "Services and requirements",
    description: "Each service, who qualifies, what to bring, fees and how long it takes.",
    examples: ["Service list", "Requirements checklist", "Fees and processing time"],
    recommendedKind: "text",
    textTemplate: "requirements",
  },
  {
    id: "products",
    title: "Products & pricing",
    blurb: "Catalog, packages and price lists",
    illustration: "usage",
    name: "Products and pricing",
    description: "Product details, packages, price lists and what each one includes.",
    examples: ["Price list (PDF)", "Product catalog", "Package comparison"],
    recommendedKind: "file",
  },
  {
    id: "help",
    title: "Help center & how-tos",
    blurb: "Step-by-step guides for your site",
    illustration: "website",
    name: "Help center",
    description: "How-to guides for using your website, app or service, step by step.",
    examples: ["Help center pages", "Getting started guide", "Account and login help"],
    recommendedKind: "url",
    textTemplate: "steps",
  },
  {
    id: "blank",
    title: "Start blank",
    blurb: "Name it yourself",
    illustration: "text",
    name: "",
    description: "",
    examples: [],
  },
];

/** Quick name ideas under the name field. */
export const BASE_NAME_IDEAS = ["Customer support", "Services", "Policies", "Product guide", "Internal how-tos"];

export interface TextTemplate {
  id: string;
  label: string;
  /** Default source title when the title field is empty. */
  title: string;
  category: Category;
  /** Structured outline inserted into the editor. */
  body: string;
}

export const TEXT_TEMPLATES: TextTemplate[] = [
  {
    id: "faq",
    label: "FAQ",
    title: "Frequently asked questions",
    category: "domain",
    body: `# Frequently asked questions

## What are your opening hours?
[Days and times you are open. Mention holidays.]

## How can I contact you?
[Phone, email, chat, address.]

## How much does it cost?
[Prices or where to find them.]

## How long does it take?
[Typical processing or delivery time.]
`,
  },
  {
    id: "hours",
    label: "Opening hours & contact",
    title: "Opening hours and contact details",
    category: "domain",
    body: `# Opening hours and contact details

## Opening hours
- Monday to Friday: [8:00 AM – 5:00 PM]
- Saturday: [9:00 AM – 12:00 PM]
- Sunday and holidays: [Closed]

## Where to find us
[Full address and landmarks.]

## How to reach us
- Phone: [number]
- Email: [address]
- Online: [website or page]
`,
  },
  {
    id: "refund",
    label: "Return & refund policy",
    title: "Return and refund policy",
    category: "domain",
    body: `# Return and refund policy

## Who can ask for a refund
[Conditions: time limit, proof of purchase, item condition.]

## What is not refundable
[Exceptions.]

## How to request a refund
1. [First step]
2. [Second step]
3. [What happens next and how long it takes]

## Questions
[Who to contact.]
`,
  },
  {
    id: "requirements",
    label: "Requirements checklist",
    title: "Requirements checklist",
    category: "procedural",
    body: `# Requirements for [service name]

## Who can apply
[Eligibility.]

## What to bring
- [ ] [Valid ID]
- [ ] [Proof of address]
- [ ] [Completed form]

## Fees
[Amount and how to pay.]

## Processing time
[How long it takes and how the applicant is notified.]
`,
  },
  {
    id: "steps",
    label: "Step-by-step guide",
    title: "How to [do the task]",
    category: "procedural",
    body: `# How to [do the task]

Before you start: [what the visitor needs].

1. Go to [page or place].
2. Choose [option].
3. Fill in [fields].
4. Check [details], then press [button].

## If something goes wrong
[Common problems and what to do.]
`,
  },
];

/** Common help-site paths, appended to the URL's origin. */
export const URL_PATHS = ["/faq", "/help", "/services", "/pricing"];

/** Sample questions for the retrieval test. */
export const SAMPLE_QUESTIONS = [
  "What are your opening hours?",
  "How do I request a refund?",
  "What do I need to bring?",
  "How much does it cost?",
];

export const CATEGORY_CHOICES: { value: Category; label: string; hint: string }[] = [
  { value: "domain", label: "Domain", hint: "Business facts and policies" },
  { value: "interface", label: "Interface", hint: "Page and control guidance" },
  { value: "procedural", label: "Procedural", hint: "Steps and checks" },
];
