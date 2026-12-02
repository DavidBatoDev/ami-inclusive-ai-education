import { useMemo, useState } from "react";
import type { EditorMode } from "../contracts";
import { tsToPy } from "../lang";
import type { Tutorial } from "../tutorials";
import { Icon, cx } from "../ui";
import { highlightCode, renderMarkdown, type CategoryColor } from "./markdown";

export interface TutorialPanelProps {
  tutorial: Tutorial;
  /** Current step index (0-based). */
  step: number;
  mode: EditorMode;
  colorFor: CategoryColor;
  onStep(step: number): void;
  onDone(): void;
  onExit(): void;
}

function hintFor(hintTs: string | undefined, mode: EditorMode): { code: string; language: "typescript" | "python" } | null {
  if (!hintTs || !hintTs.trim()) return null;
  if (mode === "py") {
    try {
      return { code: tsToPy(hintTs).replace(/\s+$/, ""), language: "python" };
    } catch {
      return { code: hintTs.replace(/\s+$/, ""), language: "typescript" };
    }
  }
  return { code: hintTs.replace(/\s+$/, ""), language: "typescript" };
}

/** MakeCode-style tutorial card above the toolbox and workspace: steps, instructions, hint, Back / Next. */
export function TutorialPanel({ tutorial, step, mode, colorFor, onStep, onDone, onExit }: TutorialPanelProps) {
  const steps = tutorial.steps;
  const index = Math.min(Math.max(0, step), Math.max(0, steps.length - 1));
  const current = steps[index];
  const isLast = index >= steps.length - 1;
  const [hintOpen, setHintOpen] = useState(false);
  const [hintStep, setHintStep] = useState(index);
  if (hintStep !== index) {
    setHintStep(index);
    setHintOpen(false);
  }

  const hint = useMemo(() => hintFor(current?.hintTs, mode), [current, mode]);
  const body = useMemo(() => (current ? renderMarkdown(current.markdown, colorFor) : null), [current, colorFor]);

  if (!current) return null;

  return (
    <section className="ed-tutorial" aria-label={`Tutorial: ${tutorial.title}`}>
      <div className="ed-tutorial__bar">
        <span className="ed-tutorial__name">{tutorial.title}</span>
        <ol className="ed-tutorial__steps" aria-label="Tutorial steps">
          {steps.map((s, i) => (
            <li key={i}>
              <button
                type="button"
                className={cx(
                  "ed-tutorial__step",
                  i === index && "ed-tutorial__step--current",
                  i < index && "ed-tutorial__step--done",
                )}
                aria-label={`Step ${i + 1}`}
                aria-current={i === index ? "step" : undefined}
                title={s.title}
                onClick={() => onStep(i)}
              >
                {i + 1}
              </button>
            </li>
          ))}
        </ol>
        <button type="button" className="ed-tutorial__exit" aria-label="Exit tutorial" onClick={onExit}>
          <Icon name="times" size={12} />
          <span>Exit tutorial</span>
        </button>
      </div>

      <div className="ed-tutorial__card">
        <button
          type="button"
          className={cx("ed-tutorial__hintbtn", hintOpen && "ed-tutorial__hintbtn--open")}
          aria-label="Hint"
          title={hint ? "Show a hint" : "This step has no hint"}
          aria-expanded={hintOpen}
          aria-controls="editor-tutorial-hint"
          disabled={!hint}
          onClick={() => setHintOpen((open) => !open)}
        >
          <Icon name="lightbulb" size={22} />
        </button>
        <div className="ed-tutorial__content" aria-live="polite">
          <h2 className="ed-tutorial__title">{current.title}</h2>
          <div className="ed-md">{body}</div>
        </div>
        <div className="ed-tutorial__nav">
          <button
            type="button"
            className="ed-tutorial__navbtn ed-tutorial__navbtn--back"
            aria-label="Back"
            disabled={index === 0}
            onClick={() => onStep(index - 1)}
          >
            <Icon name="chevron-left" size={14} />
            <span>Back</span>
          </button>
          {isLast ? (
            <button type="button" className="ed-tutorial__navbtn ed-tutorial__navbtn--done" aria-label="Done" onClick={onDone}>
              <span>Done</span>
              <Icon name="check" size={14} />
            </button>
          ) : (
            <button type="button" className="ed-tutorial__navbtn" aria-label="Next" onClick={() => onStep(index + 1)}>
              <span>Next</span>
              <Icon name="chevron-right" size={14} />
            </button>
          )}
        </div>
      </div>

      {hintOpen && hint && (
        <div id="editor-tutorial-hint" className="ed-tutorial__hint" role="region" aria-label="Hint">
          <div className="ed-tutorial__hint-head">
            <Icon name="lightbulb" size={16} />
            <span>Hint: your code should look like this</span>
          </div>
          <pre className="ed-tutorial__hint-code">
            <code>{highlightCode(hint.code, hint.language)}</code>
          </pre>
        </div>
      )}
    </section>
  );
}
