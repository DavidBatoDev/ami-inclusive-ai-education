/**
 * Simulator runtime entry point: compiles a program, runs it on one or two boards (two when it uses the
 * radio) and connects the boards with an in-memory radio bus.
 */
import type { CheckResult, SensorUsage, Simulation, StartOptions } from "./types";
import { BoardRuntime, type BoardHost, type RadioPacket } from "./board";
import { compileProgram, findSyntaxError } from "./compile";
import { analyzeUsage } from "./usage";
import { ENV_NAMES, buildEnv } from "./api";
import { markSlice } from "./scheduler";

export type { Board, BoardInput, BoardView, CheckResult, SensorUsage, Simulation, StartOptions } from "./types";
export { analyzeUsage } from "./usage";
export { API_DECLARATIONS } from "./declarations";

/** Delay before a radio packet reaches the other boards. */
const RADIO_LATENCY_MS = 10;

class SimulationImpl implements Simulation, BoardHost {
  readonly boards: BoardRuntime[] = [];
  muted: boolean;
  slowMo: boolean;
  halted = false;
  private readonly radioTimers = new Set<ReturnType<typeof setTimeout>>();

  constructor(
    readonly usage: SensorUsage,
    count: number,
    opts: StartOptions,
  ) {
    this.muted = !!opts.muted;
    this.slowMo = !!opts.slowMo;
    for (let i = 0; i < count; i++) {
      const b = new BoardRuntime(i, this, buildEnv);
      b.setMuted(this.muted);
      this.boards.push(b);
    }
  }

  radioSend(from: BoardRuntime, packet: RadioPacket): void {
    if (this.halted) return;
    const timer = setTimeout(() => {
      this.radioTimers.delete(timer);
      if (this.halted) return;
      markSlice();
      for (const b of this.boards) {
        if (b === from || !b.running || !b.radioReceiver) continue;
        const jitter = Math.floor(Math.random() * 8);
        b.radioReceiver({ ...packet, signal: Math.max(-128, packet.signal - jitter) });
      }
    }, RADIO_LATENCY_MS);
    this.radioTimers.add(timer);
  }

  stop(): void {
    this.halted = true;
    for (const t of this.radioTimers) clearTimeout(t);
    this.radioTimers.clear();
    for (const b of this.boards) b.stop();
  }

  setMuted(muted: boolean): void {
    this.muted = !!muted;
    for (const b of this.boards) b.setMuted(this.muted);
  }

  setSlowMo(on: boolean): void {
    this.slowMo = !!on;
    for (const b of this.boards) b.setSlowMo(this.slowMo);
  }

  dispose(): void {
    this.stop();
    for (const b of this.boards) b.dispose();
  }
}

/**
 * Compiles and starts `ts`. Never throws: compile errors and runtime errors are reported through
 * BoardView.error (with running = false).
 */
export function startSimulation(ts: string, opts: StartOptions): Simulation {
  const source = typeof ts === "string" ? ts : "";
  let usage: SensorUsage;
  try {
    usage = analyzeUsage(source);
  } catch {
    usage = analyzeUsage("");
  }
  const requested = Math.trunc(Number(opts.boardCount));
  const count = requested >= 1 ? Math.min(requested, 2) : usage.radio ? 2 : 1;
  const sim = new SimulationImpl(usage, count, opts);
  try {
    const compiled = compileProgram(source, ENV_NAMES);
    if (!compiled.ok) {
      const p = compiled.problem;
      const message = `Line ${p.line}, column ${p.column}: ${p.message}`;
      for (const b of sim.boards) b.start(null, message);
    } else {
      for (const b of sim.boards) b.start(compiled.program, null);
    }
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    for (const b of sim.boards) b.start(null, message);
  }
  return sim;
}

/** First syntax error in a program, with 1-based line and column. */
export function checkCode(ts: string): CheckResult {
  try {
    const p = findSyntaxError(ts);
    return p ? { ok: false, line: p.line, column: p.column, message: p.message } : { ok: true };
  } catch (e) {
    return { ok: false, line: 1, column: 1, message: e instanceof Error ? e.message : String(e) };
  }
}
