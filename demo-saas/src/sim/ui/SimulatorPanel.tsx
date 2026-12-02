/**
 * The simulator column content: board(s), toolbar, error box and the serial data panel.
 * Restarts the program (debounced) whenever `code` changes.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { analyzeUsage, startSimulation } from "../runtime";
import type { BoardInput, BoardView, SensorUsage, Simulation } from "../runtime";
import { getSettings, updateSettings, useSettings } from "../../store/settings";
import { BoardSvg } from "./BoardSvg";
import { SerialConsole, type SerialSource } from "./SerialConsole";
import { SimToolbar } from "./SimToolbar";
import { AlertGlyph, ChartGlyph, CloseGlyph } from "./icons";
import { useLatest } from "./interaction";
import { downloadBlob, takeBoardScreenshot } from "./screenshot";
import { DEFAULT_SENSORS, NO_USAGE, syncSensors, type SensorValues } from "./sensors";
import { THEME_COLORS, pickThemes } from "./theme";
import "./sim.css";

export interface SimulatorPanelProps {
  /** MakeCode-style TypeScript to run. */
  code: string;
  projectName: string;
  /** Called when the serial data panel opens or closes. */
  onSerialToggle?(open: boolean): void;
}

type Phase = "starting" | "running" | "stopped";

/** Wait after the last code change before restarting. */
const RESTART_DEBOUNCE_MS = 300;
/** How long the grey "restarting" board shows before the new run starts. */
const RESTART_GREY_MS = 250;
const SCREENSHOT_FILE = "microbit-screenshot.png";
const FOCUSABLE = 'button:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

function safeUsage(code: string): SensorUsage {
  try {
    return analyzeUsage(code);
  } catch {
    return NO_USAGE;
  }
}

function errorText(err: unknown): string {
  if (err instanceof Error && err.message) return err.message;
  return typeof err === "string" && err ? err : "Something went wrong.";
}

/** Detached copy so React sees every frame as a change even if the runtime reuses its objects. */
function snapshot(v: BoardView): BoardView {
  return { ...v, leds: v.leds.slice(), pinsOut: { ...v.pinsOut }, serial: v.serial.slice() };
}

function boardLabel(i: number): string {
  return `micro:bit ${i + 1}`;
}

export function SimulatorPanel({ code, projectName, onSerialToggle }: SimulatorPanelProps) {
  const { muted } = useSettings();

  const [phase, setPhase] = useState<Phase>("starting");
  const [sim, setSim] = useState<Simulation | null>(null);
  const [views, setViews] = useState<(BoardView | null)[]>([]);
  const [themes, setThemes] = useState<string[]>(() => pickThemes([], 2));
  const [slowMo, setSlowMo] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [serialOpen, setSerialOpen] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [sensors, setSensors] = useState<SensorValues[]>([DEFAULT_SENSORS, DEFAULT_SENSORS]);

  const simRef = useRef<Simulation | null>(null);
  const phaseRef = useRef<Phase>("starting");
  const timerRef = useRef<number | undefined>(undefined);
  const slowMoRef = useRef(false);
  const sensorsRef = useRef<SensorValues[]>(sensors);
  const startedRef = useRef(false);
  const restoreFocusRef = useRef<HTMLElement | SVGElement | null>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const codeRef = useLatest(code);
  const onSerialToggleRef = useLatest(onSerialToggle);

  const fallbackUsage = useMemo(() => safeUsage(code), [code]);
  const usage = sim?.usage ?? fallbackUsage;
  const usesAB = useMemo(() => /\bButton\s*\.\s*AB\b/.test(code), [code]);
  /** Gestures other than shake (shake has its own button). */
  const usesOtherGestures = useMemo(() => /\bGesture\s*\.\s*(?!Shake\b)[A-Za-z]/.test(code), [code]);

  const moveTo = useCallback((next: Phase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== undefined) {
      window.clearTimeout(timerRef.current);
      timerRef.current = undefined;
    }
  }, []);

  const disposeSim = useCallback(() => {
    const current = simRef.current;
    simRef.current = null;
    current?.dispose();
    setSim(null);
  }, []);

  /** Starts a new run of the current code right away. */
  const launch = useCallback(() => {
    timerRef.current = undefined;
    let next: Simulation;
    try {
      next = startSimulation(codeRef.current, { muted: getSettings().muted, slowMo: slowMoRef.current });
    } catch (err) {
      setStartError(errorText(err));
      moveTo("stopped");
      return;
    }
    simRef.current = next;
    setStartError(null);
    next.boards.forEach((board, i) => syncSensors(board, next.usage, sensorsRef.current[i] ?? DEFAULT_SENSORS));
    setThemes((prev) => pickThemes(prev, Math.max(1, next.boards.length)));
    setSim(next);
    moveTo("running");
  }, [codeRef, moveTo]);

  /** Disposes the current run, shows the grey board briefly, then starts again. */
  const restart = useCallback(() => {
    clearTimer();
    disposeSim();
    setNotice(null);
    moveTo("starting");
    timerRef.current = window.setTimeout(launch, RESTART_GREY_MS);
  }, [clearTimer, disposeSim, launch, moveTo]);

  const stop = useCallback(() => {
    clearTimer();
    simRef.current?.stop();
    moveTo("stopped");
  }, [clearTimer, moveTo]);

  // Start on mount, restart (debounced) whenever the code changes.
  useEffect(() => {
    const delay = startedRef.current ? RESTART_DEBOUNCE_MS : 0;
    const t = window.setTimeout(() => {
      startedRef.current = true;
      restart();
    }, delay);
    return () => window.clearTimeout(t);
  }, [code, restart]);

  // Tear everything down on unmount.
  useEffect(
    () => () => {
      clearTimer();
      const current = simRef.current;
      simRef.current = null;
      current?.dispose();
    },
    [clearTimer],
  );

  // Follow the board views of the current run.
  useEffect(() => {
    if (!sim) {
      setViews([]);
      return;
    }
    setViews(sim.boards.map((b) => snapshot(b.getView())));
    const unsubscribe = sim.boards.map((board, i) =>
      board.subscribe((v) => {
        setViews((prev) => {
          const next = prev.slice();
          next[i] = snapshot(v);
          return next;
        });
      }),
    );
    return () => unsubscribe.forEach((off) => off());
  }, [sim]);

  // Mute is a persisted setting; apply changes (also from other tabs) to the running program.
  useEffect(() => {
    simRef.current?.setMuted(muted);
  }, [muted]);

  const toggleMute = useCallback(() => {
    updateSettings({ muted: !getSettings().muted });
  }, []);

  const toggleSlowMo = useCallback(() => {
    const next = !slowMoRef.current;
    slowMoRef.current = next;
    setSlowMo(next);
    simRef.current?.setSlowMo(next);
  }, []);

  const handleInput = useCallback((index: number, ev: BoardInput) => {
    if (phaseRef.current !== "running") return;
    simRef.current?.boards[index]?.input(ev);
  }, []);

  const handleSensors = useCallback((index: number, values: SensorValues) => {
    const next = sensorsRef.current.slice();
    next[index] = values;
    sensorsRef.current = next;
    setSensors(next);
  }, []);

  const screenshot = useCallback(() => {
    takeBoardScreenshot()
      .then((blob) => downloadBlob(blob, SCREENSHOT_FILE))
      .catch((err: unknown) => setNotice(`The screenshot could not be saved. ${errorText(err)}`));
  }, []);

  /* Fullscreen */
  const openFullscreen = useCallback(() => {
    const active = document.activeElement;
    restoreFocusRef.current = active instanceof HTMLElement || active instanceof SVGElement ? active : null;
    setFullscreen(true);
  }, []);

  const closeFullscreen = useCallback(() => {
    setFullscreen(false);
  }, []);

  useEffect(() => {
    if (!fullscreen) {
      const el = restoreFocusRef.current;
      restoreFocusRef.current = null;
      if (el && el.isConnected) el.focus({ preventScroll: true });
      return;
    }
    overlayRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setFullscreen(false);
        return;
      }
      if (e.key !== "Tab") return;
      // Keep keyboard focus inside the fullscreen view.
      const overlay = overlayRef.current;
      if (!overlay) return;
      const focusable = Array.from(overlay.querySelectorAll<HTMLElement | SVGElement>(FOCUSABLE));
      if (focusable.length === 0) {
        e.preventDefault();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      const inside = active instanceof Node && overlay.contains(active) && active !== overlay;
      if (e.shiftKey && (!inside || active === first)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (!inside || active === last)) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [fullscreen]);

  /* Serial */
  const toggleSerial = useCallback(() => {
    const next = !serialOpen;
    setSerialOpen(next);
    onSerialToggleRef.current?.(next);
  }, [serialOpen, onSerialToggleRef]);

  const closeSerial = useCallback(() => {
    setSerialOpen(false);
    onSerialToggleRef.current?.(false);
  }, [onSerialToggleRef]);

  useEffect(() => {
    if (!usage.serial && serialOpen) {
      setSerialOpen(false);
      onSerialToggleRef.current?.(false);
    }
  }, [usage.serial, serialOpen, onSerialToggleRef]);

  /* Derived state */
  const boardCount = sim ? Math.max(1, sim.boards.length) : fallbackUsage.radio ? 2 : 1;
  const runtimeError = views.find((v) => v?.error)?.error ?? null;
  const error = startError ?? runtimeError;
  const grey = phase !== "running" || error !== null;
  const stopped = phase !== "running";
  const serialSources: SerialSource[] = Array.from({ length: boardCount }, (_, i) => ({
    label: boardLabel(i),
    lines: views[i]?.serial ?? [],
  }));

  const toolbar = (inFullscreen: boolean) => (
    <SimToolbar
      stopped={stopped}
      slowMo={slowMo}
      muted={muted}
      fullscreen={inFullscreen}
      onStopPlay={stopped ? restart : stop}
      onRestart={restart}
      onSlowMo={toggleSlowMo}
      onMute={toggleMute}
      onScreenshot={screenshot}
      onFullscreen={inFullscreen ? closeFullscreen : openFullscreen}
    />
  );

  const boards = (variant: "inline" | "fullscreen") => (
    <div className={`sim-boards${boardCount > 1 ? " sim-boards--multi" : ""}`}>
      {Array.from({ length: boardCount }, (_, i) => (
        <BoardSvg
          key={`${variant}-${i}`}
          view={views[i] ?? null}
          theme={themes[i] ?? THEME_COLORS[i % THEME_COLORS.length]}
          grey={grey}
          usage={usage}
          showAB={usesAB}
          showGesturePicker={usage.gestures && (usesOtherGestures || !usage.shake)}
          label={boardCount > 1 ? boardLabel(i) : undefined}
          labelSuffix={i > 0 ? ` (${boardLabel(i)})` : ""}
          sensors={sensors[i] ?? DEFAULT_SENSORS}
          onSensorsChange={(values) => handleSensors(i, values)}
          onInput={(ev) => handleInput(i, ev)}
        />
      ))}
    </div>
  );

  const messages = (
    <>
      {error ? (
        <div className="sim-message sim-message--error" role="alert">
          <AlertGlyph className="sim-message-icon" />
          <div className="sim-message-text">{error}</div>
        </div>
      ) : null}
      {notice ? (
        <div className="sim-message sim-message--error" role="alert">
          <AlertGlyph className="sim-message-icon" />
          <div className="sim-message-text">{notice}</div>
          <button type="button" className="sim-message-close" aria-label="Dismiss" title="Dismiss" onClick={() => setNotice(null)}>
            <CloseGlyph size={12} />
          </button>
        </div>
      ) : null}
    </>
  );

  return (
    <section id="simulator-board-area" className="sim-panel" aria-label="Simulator">
      <div className="sim-panel-content" inert={fullscreen}>
        {boards("inline")}
        {toolbar(false)}
        {messages}
        {usage.serial ? (
          <button
            type="button"
            className={`sim-serial-toggle${serialOpen ? " is-open" : ""}`}
            aria-label="Show data Simulator"
            title="Show data Simulator"
            aria-expanded={serialOpen}
            onClick={toggleSerial}
          >
            <ChartGlyph className="sim-serial-toggle-icon" />
            <span className="sim-serial-toggle-label">Show data</span>
            <span className="sim-serial-toggle-sub">Simulator</span>
          </button>
        ) : null}
        {usage.serial && serialOpen ? <SerialConsole sources={serialSources} onClose={closeSerial} /> : null}
      </div>
      {fullscreen
        ? createPortal(
            <div
              ref={overlayRef}
              className="sim-fullscreen"
              role="dialog"
              aria-modal="true"
              aria-label={`${projectName || "Untitled"} simulator`}
              tabIndex={-1}
            >
              <div className="sim-fullscreen-title">{projectName || "Untitled"}</div>
              <div className={`sim-fullscreen-content${boardCount > 1 ? " sim-fullscreen-content--multi" : ""}`}>
                {boards("fullscreen")}
                {toolbar(true)}
                {messages}
              </div>
            </div>,
            document.body,
          )
        : null}
    </section>
  );
}
