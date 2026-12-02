/**
 * Dialogs opened from the blocks editor (outside React's tree): "New variable name:",
 * "Edit Function", block help and confirmations. Each returns a promise that settles when
 * the dialog closes.
 */
import { useId, useState, type FormEvent, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { Modal, ModalButton } from "../ui";
import "./dialogs.css";

/* ------------------------------------------------------------------ */
/* Mounting                                                            */
/* ------------------------------------------------------------------ */

let host: { root: Root; element: HTMLDivElement } | null = null;

function render(node: ReactNode): void {
  if (!host) {
    const element = document.createElement("div");
    element.className = "cb-dialog-host";
    document.body.appendChild(element);
    host = { root: createRoot(element), element };
  }
  host.root.render(node);
}

function close(): void {
  host?.root.render(null);
}

/** Unmounts the dialog host (used when the editor is disposed). */
export function disposeDialogs(): void {
  if (!host) return;
  const { root, element } = host;
  host = null;
  queueMicrotask(() => {
    root.unmount();
    element.remove();
  });
}

/* ------------------------------------------------------------------ */
/* Names                                                               */
/* ------------------------------------------------------------------ */

const RESERVED = new Set(
  (
    "break case catch class const continue debugger default delete do else enum export extends false finally for " +
    "function if import in instanceof new null return super switch this throw true try typeof var void while with " +
    "let static yield await implements interface package private protected public any boolean number string " +
    "and as assert async def del elif except from global is lambda nonlocal not or pass raise None True False " +
    "basic input music led radio loops logic math Math game images pins serial control text console"
  ).split(" "),
);

/** Turns typed text into a valid identifier: spaces become "_", other symbols are dropped. */
export function toIdentifier(raw: string): string {
  let name = raw.trim().replace(/\s+/g, "_").replace(/[^A-Za-z0-9_$]/g, "");
  if (/^[0-9]/.test(name)) name = `_${name}`;
  return name;
}

function nameError(raw: string, name: string, taken: readonly string[], what: string): string | null {
  if (!raw.trim()) return null;
  if (!name) return `Use letters, numbers and _ in ${what} names.`;
  if (RESERVED.has(name)) return `"${name}" is a reserved word. Choose another name.`;
  if (taken.includes(name)) return `A ${what} named '${name}' already exists.`;
  return null;
}

/* ------------------------------------------------------------------ */
/* New variable                                                        */
/* ------------------------------------------------------------------ */

function VariableDialog({ taken, onDone }: { taken: readonly string[]; onDone: (name: string | null) => void }) {
  const [value, setValue] = useState("");
  const errorId = useId();
  const name = toIdentifier(value);
  const error = nameError(value, name, taken, "variable");
  const valid = name.length > 0 && !error;
  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    if (valid) onDone(name);
  };
  return (
    <Modal
      open
      title="New variable name:"
      onClose={() => onDone(null)}
      className="cb-variable-dialog"
      actions={
        <ModalButton
          variant="green"
          icon="check"
          iconSide="right"
          className="cb-dialog-ok"
          disabled={!valid}
          onClick={() => submit()}
        >
          Ok
        </ModalButton>
      }
    >
      <form onSubmit={submit}>
        <input
          className="mc-input"
          type="text"
          aria-label="New variable name"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          autoComplete="off"
          spellCheck={false}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          data-autofocus
        />
      </form>
      {error && (
        <p id={errorId} className="cb-dialog-error" role="alert">
          {error}
        </p>
      )}
    </Modal>
  );
}

/** Asks for a new variable name. Resolves with a valid, unused identifier, or null when cancelled. */
export function promptVariableName(taken: readonly string[]): Promise<string | null> {
  return new Promise((resolve) => {
    render(
      <VariableDialog
        taken={taken}
        onDone={(name) => {
          close();
          resolve(name);
        }}
      />,
    );
  });
}

/* ------------------------------------------------------------------ */
/* Edit Function                                                       */
/* ------------------------------------------------------------------ */

export type ParamKind = "text" | "boolean" | "number" | "array";

export interface FunctionParam {
  name: string;
  /** TypeScript type: "string" | "boolean" | "number" | "number[]". */
  type: string;
}

export interface FunctionDefinition {
  name: string;
  params: FunctionParam[];
}

const PARAM_KINDS: { kind: ParamKind; label: string; base: string; type: string; glyph: string }[] = [
  { kind: "text", label: "Text", base: "text", type: "string", glyph: "abc" },
  { kind: "boolean", label: "Boolean", base: "bool", type: "boolean", glyph: "T/F" },
  { kind: "number", label: "Number", base: "num", type: "number", glyph: "123" },
  { kind: "array", label: "Array", base: "list", type: "number[]", glyph: "[ ]" },
];

interface DraftParam {
  key: number;
  name: string;
  kind: ParamKind;
}

function uniqueName(base: string, taken: Set<string>): string {
  if (!taken.has(base)) return base;
  for (let i = 2; ; i++) {
    const candidate = `${base}${i}`;
    if (!taken.has(candidate)) return candidate;
  }
}

function FunctionDialog({
  takenFunctions,
  suggestedName,
  onDone,
}: {
  takenFunctions: readonly string[];
  suggestedName: string;
  onDone: (def: FunctionDefinition | null) => void;
}) {
  const [rawName, setRawName] = useState(suggestedName);
  const [params, setParams] = useState<DraftParam[]>([]);
  const [nextKey, setNextKey] = useState(1);
  const nameId = useId();
  const name = toIdentifier(rawName);
  const nameProblem = rawName.trim() ? nameError(rawName, name, takenFunctions, "function") : "Give the function a name.";

  const paramNames = params.map((p) => toIdentifier(p.name));
  const paramProblem = paramNames
    .map((p, i) => {
      if (!p) return "Every parameter needs a name.";
      if (RESERVED.has(p)) return `"${p}" is a reserved word. Choose another parameter name.`;
      if (paramNames.indexOf(p) !== i) return `There are two parameters named '${p}'.`;
      if (p === name) return `A parameter cannot have the function's name.`;
      return null;
    })
    .find((e) => e !== null);
  const problem = nameProblem ?? paramProblem ?? null;

  const addParam = (kind: ParamKind) => {
    const info = PARAM_KINDS.find((k) => k.kind === kind);
    if (!info) return;
    const taken = new Set(paramNames);
    setParams([...params, { key: nextKey, name: uniqueName(info.base, taken), kind }]);
    setNextKey(nextKey + 1);
  };

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    if (problem) return;
    onDone({
      name,
      params: params.map((p, i) => ({
        name: paramNames[i] ?? p.name,
        type: PARAM_KINDS.find((k) => k.kind === p.kind)?.type ?? "number",
      })),
    });
  };

  return (
    <Modal
      open
      title="Edit Function"
      onClose={() => onDone(null)}
      size="large"
      className="cb-function-dialog"
      actions={
        <ModalButton variant="green" icon="check" iconSide="right" className="cb-dialog-ok" disabled={!!problem} onClick={() => submit()}>
          Done
        </ModalButton>
      }
    >
      <form onSubmit={submit} className="cb-function-form">
        <div className="cb-function-preview" aria-hidden="true">
          <span className="cb-function-preview__word">function</span>
          <span className="cb-function-preview__name">{name || "…"}</span>
          {params.map((p, i) => (
            <span key={p.key} className={`cb-function-preview__param cb-function-preview__param--${p.kind}`}>
              {paramNames[i] || "…"}
            </span>
          ))}
        </div>

        <label className="mc-field-label" htmlFor={nameId}>
          Function name
        </label>
        <input
          id={nameId}
          className="mc-input"
          type="text"
          autoComplete="off"
          spellCheck={false}
          value={rawName}
          onChange={(e) => setRawName(e.target.value)}
          data-autofocus
        />

        {params.length > 0 && (
          <ul className="cb-function-params" aria-label="Parameters">
            {params.map((p, i) => {
              const info = PARAM_KINDS.find((k) => k.kind === p.kind);
              return (
                <li key={p.key} className="cb-function-param">
                  <span className={`cb-param-badge cb-param-badge--${p.kind}`} aria-hidden="true">
                    {info?.glyph}
                  </span>
                  <input
                    className="mc-input cb-function-param__input"
                    type="text"
                    aria-label={`${info?.label ?? "Parameter"} parameter name`}
                    autoComplete="off"
                    spellCheck={false}
                    value={p.name}
                    onChange={(e) =>
                      setParams(params.map((q, j) => (j === i ? { ...q, name: e.target.value } : q)))
                    }
                  />
                  <button
                    type="button"
                    className="cb-function-param__remove"
                    aria-label={`Remove parameter ${p.name}`}
                    onClick={() => setParams(params.filter((_, j) => j !== i))}
                  >
                    ×
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        <p className="cb-function-add-title">Add a parameter</p>
        <div className="cb-function-add">
          {PARAM_KINDS.map((k) => (
            <button key={k.kind} type="button" className="cb-param-button" aria-label={k.label} onClick={() => addParam(k.kind)}>
              <span className={`cb-param-badge cb-param-badge--${k.kind}`} aria-hidden="true">
                {k.glyph}
              </span>
              <span>{k.label}</span>
            </button>
          ))}
        </div>
        {problem && rawName.trim() && (
          <p className="cb-dialog-error" role="alert">
            {problem}
          </p>
        )}
      </form>
    </Modal>
  );
}

/** Asks for a new function's name and parameters. Resolves with null when cancelled. */
export function promptFunction(takenFunctions: readonly string[]): Promise<FunctionDefinition | null> {
  const suggested = uniqueName("doSomething", new Set(takenFunctions));
  return new Promise((resolve) => {
    render(
      <FunctionDialog
        takenFunctions={takenFunctions}
        suggestedName={suggested}
        onDone={(def) => {
          close();
          resolve(def);
        }}
      />,
    );
  });
}

/* ------------------------------------------------------------------ */
/* Confirm and help                                                    */
/* ------------------------------------------------------------------ */

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel: string;
  danger?: boolean;
}

/** A Cancel / confirm dialog. Resolves true when confirmed. */
export function confirmDialog(options: ConfirmOptions): Promise<boolean> {
  return new Promise((resolve) => {
    const done = (ok: boolean) => {
      close();
      resolve(ok);
    };
    render(
      <Modal
        open
        size="small"
        title={options.title}
        onClose={() => done(false)}
        actions={
          <>
            <ModalButton variant="grey" onClick={() => done(false)}>
              Cancel
            </ModalButton>
            <ModalButton
              variant={options.danger ? "red" : "green"}
              icon={options.danger ? "trash" : "check"}
              iconSide="right"
              onClick={() => done(true)}
            >
              {options.confirmLabel}
            </ModalButton>
          </>
        }
      >
        <p>{options.message}</p>
      </Modal>,
    );
  });
}

/** Shows a block's description. */
export function showBlockHelp(blockText: string, description: string, categoryName: string, colour: string): void {
  render(
    <Modal
      open
      size="small"
      title={blockText}
      onClose={close}
      className="cb-help-dialog"
      actions={
        <ModalButton variant="grey" onClick={close}>
          Close
        </ModalButton>
      }
    >
      <p className="cb-help-dialog__category">
        <span className="cb-help-dialog__swatch" style={{ background: colour }} aria-hidden="true" />
        {categoryName}
      </p>
      <p>{description}</p>
    </Modal>,
  );
}
