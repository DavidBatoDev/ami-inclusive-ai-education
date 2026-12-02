/**
 * Fills a catalog code template ("basic.showNumber($NUMBER)", "input.onButtonPressed($BUTTON,
 * function () {\n$HANDLER\n})") for one block. The host supplies the language-specific pieces:
 * value code at a given precedence, statement bodies and field values.
 */
import type { BlockNode } from "../model";
import type { Side } from "../order";
import { type ArgInfo, argOf } from "./catalog";

/** Precedence slot of a value placeholder, decided from the template text around it. */
export type SlotKind = "argument" | "receiver" | "relationalRight";

export interface TemplateHost {
  /** Code of the value in `input`, generated for a slot of the given kind. */
  value(block: BlockNode, input: string, slot: SlotKind): string;
  /** Lines of a statement input body, already indented one level (empty bodies included). */
  body(block: BlockNode, input: string): string[];
  /** Code of a field placeholder. */
  field(block: BlockNode, arg: ArgInfo): string;
}

const PLACEHOLDER = /\$([A-Z][A-Z0-9_]*)/g;

function slotOf(template: string, start: number, end: number): SlotKind {
  const after = template.charAt(end);
  if (after === "." || after === "[") return "receiver";
  if (/(<=|<)\s*$/.test(template.slice(Math.max(0, start - 4), start))) return "relationalRight";
  return "argument";
}

/** The side of a slot kind, for the precedence helpers. */
export function slotSide(slot: SlotKind): Side {
  return slot === "receiver" ? "left" : slot === "relationalRight" ? "right" : "none";
}

/** Expands `template` for `block`. Returns the generated lines (relative indentation). */
export function fillTemplate(block: BlockNode, template: string, host: TemplateHost): string[] {
  const out: string[] = [];
  for (const line of template.split("\n")) {
    const whole = /^\s*\$([A-Z][A-Z0-9_]*)\s*$/.exec(line);
    if (whole) {
      const arg = argOf(block.type, whole[1] ?? "");
      if (arg?.kind === "statement") {
        out.push(...host.body(block, arg.name));
        continue;
      }
    }
    const filled = line.replace(PLACEHOLDER, (match: string, name: string, offset: number) => {
      const arg = argOf(block.type, name);
      if (!arg) return match;
      if (arg.kind === "value") return host.value(block, name, slotOf(line, offset, offset + match.length));
      if (arg.kind === "statement") return match;
      return host.field(block, arg);
    });
    out.push(...filled.split("\n"));
  }
  return out;
}
