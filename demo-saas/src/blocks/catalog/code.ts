/**
 * Grey raw-code blocks produced by tsToBlocks for statements/expressions it cannot map to a
 * block, so no source is lost when switching JavaScript -> Blocks. Hidden from every flyout.
 * They use the grey Extensions colour.
 */
import type { CategoryId } from "../../contracts";
import { type CatalogBlockSpec, def } from "./helpers";

const C: CategoryId = "extensions";

export const CODE_BLOCKS: CatalogBlockSpec[] = [
  /*
   * custom: CODE holds the original TypeScript source of one statement (may span several
   * lines, e.g. a whole function or class).
   *   TS: the CODE text, re-indented to the current block depth.
   *   Py: tsToPy(CODE) when it converts, otherwise each line prefixed with "# ".
   */
  def({
    type: "typescript_statement",
    category: C,
    json: {
      message0: "%1",
      args0: [{ type: "field_label_serializable", name: "CODE", text: "" }],
      previousStatement: null,
      nextStatement: null,
    },
    ts: "custom",
    py: "custom",
    description: "JavaScript code that cannot be shown as blocks. Edit it in the JavaScript view.",
    hidden: true,
  }),
  /*
   * custom: CODE holds the original TypeScript expression.
   *   TS: the CODE text (ORDER.NONE: parenthesise it when the parent needs a tighter order).
   *   Py: tsToPy(CODE) when it converts, otherwise the CODE text.
   */
  def({
    type: "typescript_expression",
    category: C,
    json: {
      message0: "%1",
      args0: [{ type: "field_label_serializable", name: "CODE", text: "" }],
      output: null,
    },
    ts: "custom",
    py: "custom",
    order: "NONE",
    description: "A JavaScript expression that cannot be shown as blocks. Edit it in the JavaScript view.",
    hidden: true,
  }),
];
