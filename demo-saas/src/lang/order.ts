/**
 * Operator precedence for generated code.
 *
 * Lower numbers bind tighter. The integer part of an order is its precedence class (operators
 * with the same JavaScript precedence share a class); the fraction only tells operators of one
 * class apart. Block generators return `[code, order]`; a parent asks for a child at the order
 * of the slot it fills and the child is parenthesised when it binds looser than that slot.
 */

/** TypeScript precedence, mirroring JavaScript's operator table. */
export const ORDER = {
  ATOMIC: 0, // 0 "" ... literals, identifiers, (parenthesised)
  NEW: 1.1, // new Foo()
  MEMBER: 1.2, // a.b  a[b]
  FUNCTION_CALL: 1.3, // f()
  INCREMENT: 2, // ++ (postfix)
  DECREMENT: 2, // -- (postfix)
  BITWISE_NOT: 3.1, // ~
  UNARY_PLUS: 3.2, // +x
  UNARY_NEGATION: 3.3, // -x
  LOGICAL_NOT: 3.4, // !
  TYPEOF: 3.5, // typeof
  VOID: 3.6, // void
  DELETE: 3.7, // delete
  AWAIT: 3.8, // await
  EXPONENTIATION: 4, // **
  MULTIPLICATION: 5.1, // *
  DIVISION: 5.2, // /
  MODULUS: 5.3, // %
  SUBTRACTION: 6.1, // -
  ADDITION: 6.2, // +
  BITWISE_SHIFT: 7, // << >> >>>
  RELATIONAL: 8, // < <= > >=
  IN: 8, // in
  INSTANCEOF: 8, // instanceof
  EQUALITY: 9, // == != === !==
  BITWISE_AND: 10, // &
  BITWISE_XOR: 11, // ^
  BITWISE_OR: 12, // |
  LOGICAL_AND: 13, // &&
  LOGICAL_OR: 14, // ||
  CONDITIONAL: 15, // ?:
  ASSIGNMENT: 16, // = += -= ... and arrow functions
  YIELD: 17, // yield
  COMMA: 18, // ,
  NONE: 99, // (...) — the slot accepts any expression
} as const;

/** Python precedence (same conventions as ORDER). */
export const PY_ORDER = {
  ATOMIC: 0, // literals, names, (parenthesised)
  COLLECTION: 1, // [] {} ()
  STRING_CONVERSION: 1, // `expression...`
  MEMBER: 2.1, // a.b  a[b]
  FUNCTION_CALL: 2.2, // f()
  EXPONENTIATION: 3, // **
  UNARY_SIGN: 4.1, // + -
  BITWISE_NOT: 4.2, // ~
  MULTIPLICATIVE: 5, // * / // %
  ADDITIVE: 6, // + -
  BITWISE_SHIFT: 7, // << >>
  BITWISE_AND: 8, // &
  BITWISE_XOR: 9, // ^
  BITWISE_OR: 10, // |
  RELATIONAL: 11, // in, not in, is, is not, <, <=, >, >=, <>, !=, ==
  LOGICAL_NOT: 12, // not
  LOGICAL_AND: 13, // and
  LOGICAL_OR: 14, // or
  CONDITIONAL: 15, // if else
  LAMBDA: 16, // lambda
  NONE: 99, // (...)
} as const;

/**
 * Where a child expression sits relative to its parent operator: the left or right operand of
 * a binary operator, or a slot that is not an operand (call argument, index, receiver...).
 */
export type Side = "left" | "right" | "none";

function precedenceClass(order: number): number {
  return Math.floor(order);
}

/** True when a TypeScript expression of order `inner` needs parentheses in a slot of order `outer`. */
export function needsParens(inner: number, outer: number, side: Side = "none"): boolean {
  const ic = precedenceClass(inner);
  const oc = precedenceClass(outer);
  if (oc === precedenceClass(ORDER.NONE)) return false;
  if (ic < oc) {
    // `-2 ** 2` is a syntax error: a unary operand on the left of ** must be parenthesised.
    return oc === precedenceClass(ORDER.EXPONENTIATION) && side === "left" && ic === precedenceClass(ORDER.LOGICAL_NOT);
  }
  if (ic > oc) return true;
  // Same precedence class.
  if (ic === precedenceClass(ORDER.ATOMIC)) return false;
  if (ic === precedenceClass(ORDER.MEMBER)) return false; // a.b().c — calls and members chain left to right
  if (ic === precedenceClass(ORDER.EXPONENTIATION)) return side === "left"; // right associative
  if (ic === precedenceClass(ORDER.CONDITIONAL) || ic === precedenceClass(ORDER.ASSIGNMENT)) return side === "left";
  if (side === "left") return false; // left associative operators
  if (side === "right" && (ic === precedenceClass(ORDER.LOGICAL_AND) || ic === precedenceClass(ORDER.LOGICAL_OR))) {
    return inner !== outer; // a && b && c reads the same either way
  }
  return true;
}

/** Parenthesises TypeScript `code` (of order `inner`) when the slot of order `outer` requires it. */
export function wrap(code: string, inner: number, outer: number, side: Side = "none"): string {
  if (needsParens(inner, outer, side)) return `(${code})`;
  // A bare integer receiver ("5.toString()") would read as a decimal point.
  if (outer === ORDER.MEMBER && side === "left" && /^\d+$/.test(code)) return `(${code})`;
  return code;
}

/** True when a Python expression of order `inner` needs parentheses in a slot of order `outer`. */
export function pyNeedsParens(inner: number, outer: number, side: Side = "none"): boolean {
  const ic = precedenceClass(inner);
  const oc = precedenceClass(outer);
  if (oc === precedenceClass(PY_ORDER.NONE)) return false;
  if (ic < oc) {
    // -x ** 2 means -(x ** 2): keep a signed left operand of ** in parentheses.
    return oc === precedenceClass(PY_ORDER.EXPONENTIATION) && side === "left" && ic === precedenceClass(PY_ORDER.UNARY_SIGN);
  }
  if (ic > oc) return true;
  if (ic === precedenceClass(PY_ORDER.ATOMIC) || ic === precedenceClass(PY_ORDER.COLLECTION)) return false;
  if (ic === precedenceClass(PY_ORDER.MEMBER)) return false;
  if (ic === precedenceClass(PY_ORDER.RELATIONAL)) return true; // a < b < c would chain
  if (ic === precedenceClass(PY_ORDER.EXPONENTIATION)) return side === "left";
  if (side === "left") return false;
  if (side === "right" && (ic === precedenceClass(PY_ORDER.LOGICAL_AND) || ic === precedenceClass(PY_ORDER.LOGICAL_OR))) {
    return inner !== outer;
  }
  return true;
}

/** Parenthesises Python `code` when the slot requires it. */
export function pyWrap(code: string, inner: number, outer: number, side: Side = "none"): string {
  return pyNeedsParens(inner, outer, side) ? `(${code})` : code;
}

/** The TypeScript ORDER value for a catalog `order` name (default FUNCTION_CALL). */
export function orderByName(name: string | undefined): number {
  if (!name) return ORDER.FUNCTION_CALL;
  const value = (ORDER as Record<string, number>)[name];
  return value ?? ORDER.FUNCTION_CALL;
}

/** The Python order matching a TypeScript order (used for template outputs). */
export function pyOrderFor(tsOrder: number): number {
  const c = precedenceClass(tsOrder);
  switch (c) {
    case 0:
      return PY_ORDER.ATOMIC;
    case 1:
    case 2:
      return PY_ORDER.FUNCTION_CALL;
    case 3:
      return tsOrder === ORDER.LOGICAL_NOT ? PY_ORDER.LOGICAL_NOT : PY_ORDER.UNARY_SIGN;
    case 4:
      return PY_ORDER.EXPONENTIATION;
    case 5:
      return PY_ORDER.MULTIPLICATIVE;
    case 6:
      return PY_ORDER.ADDITIVE;
    case 7:
      return PY_ORDER.BITWISE_SHIFT;
    case 8:
    case 9:
      return PY_ORDER.RELATIONAL;
    case 10:
      return PY_ORDER.BITWISE_AND;
    case 11:
      return PY_ORDER.BITWISE_XOR;
    case 12:
      return PY_ORDER.BITWISE_OR;
    case 13:
      return PY_ORDER.LOGICAL_AND;
    case 14:
      return PY_ORDER.LOGICAL_OR;
    case 15:
      return PY_ORDER.CONDITIONAL;
    default:
      return PY_ORDER.NONE;
  }
}
