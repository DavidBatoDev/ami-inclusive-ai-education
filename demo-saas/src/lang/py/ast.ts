/** Syntax tree of the Python subset the editor reads (what MakeCode writes and beginners type). */

export type PyExpr =
  | { kind: "name"; id: string; line: number }
  | { kind: "num"; raw: string; line: number }
  | { kind: "str"; value: string; triple: boolean; line: number }
  | { kind: "const"; value: true | false | null; line: number }
  | { kind: "attr"; value: PyExpr; attr: string; line: number }
  | { kind: "call"; func: PyExpr; args: PyExpr[]; line: number }
  | { kind: "subscript"; value: PyExpr; index: PyExpr; line: number }
  | { kind: "binop"; op: string; left: PyExpr; right: PyExpr; line: number }
  | { kind: "unary"; op: "not" | "-" | "+" | "~"; operand: PyExpr; line: number }
  | { kind: "boolop"; op: "and" | "or"; left: PyExpr; right: PyExpr; line: number }
  | { kind: "compare"; left: PyExpr; ops: string[]; comparators: PyExpr[]; line: number }
  | { kind: "list"; elts: PyExpr[]; line: number }
  | { kind: "lambda"; params: string[]; body: PyExpr; line: number }
  | { kind: "ifexp"; test: PyExpr; body: PyExpr; orelse: PyExpr; line: number };

export interface PyParam {
  name: string;
  annotation: PyExpr | null;
}

export type PyStmt =
  | { kind: "expr"; value: PyExpr; line: number }
  | { kind: "assign"; target: PyExpr; value: PyExpr; annotation: PyExpr | null; line: number }
  | { kind: "augassign"; target: PyExpr; op: string; value: PyExpr; line: number }
  | { kind: "def"; name: string; params: PyParam[]; returns: PyExpr | null; body: PyStmt[]; line: number }
  | { kind: "if"; test: PyExpr; body: PyStmt[]; orelse: PyStmt[]; elif: boolean; line: number }
  | { kind: "while"; test: PyExpr; body: PyStmt[]; line: number }
  | { kind: "for"; target: string; iter: PyExpr; body: PyStmt[]; line: number }
  | { kind: "break"; line: number }
  | { kind: "continue"; line: number }
  | { kind: "pass"; line: number }
  | { kind: "return"; value: PyExpr | null; line: number }
  | { kind: "global"; names: string[]; line: number }
  | { kind: "comment"; text: string; line: number };

export interface PyModule {
  body: PyStmt[];
}
