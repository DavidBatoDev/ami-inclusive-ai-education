/**
 * Cooperative scheduler for one simulated board.
 *
 * User code is compiled to async functions, so every fiber is a promise chain. The scheduler owns every
 * pending wait (timers, event waits, animation holds) so stop() can cancel them all at once: pending waits
 * reject with the CANCEL token, which fiber roots swallow. Busy code calls tick()/yieldNow() at statement
 * and loop boundaries; those return a macrotask promise every ~16 ms of busy time so the page never freezes.
 */

/** Thrown into fibers when the board stops. Not an Error: fibers swallow it silently. */
export const CANCEL: unique symbol = Symbol("codebit.cancel");

export function isCancel(e: unknown): boolean {
  return e === CANCEL;
}

const SLICE_MS = 16;
/** Extra delay per statement in slow motion. */
const SLOW_STATEMENT_MS = 30;
/** Factor applied to every wait in slow motion. */
export const SLOW_FACTOR = 10;

export function now(): number {
  return typeof performance !== "undefined" ? performance.now() : Date.now();
}

/** Start of the current run-to-yield slice, shared by every board (they share the main thread). */
let sliceStart = now();

/** Marks that control just came back from the event loop. */
export function markSlice(): void {
  sliceStart = now();
}

/* ------------------------------------------------------------------ */
/* Macrotask posting (MessageChannel avoids the 4 ms setTimeout clamp) */
/* ------------------------------------------------------------------ */

const macroQueue: (() => void)[] = [];
let channel: MessageChannel | null = null;
let viaTimer = false;

/**
 * Runs `fn` in a new macrotask. Alternates between a MessageChannel message (no timer clamping) and a
 * zero-delay timer, so timer callbacks (pauses, radio delivery) are never starved by a busy program even in
 * hosts that drain many channel messages per turn.
 */
function postMacrotask(fn: () => void): void {
  viaTimer = !viaTimer;
  if (viaTimer || typeof MessageChannel === "undefined") {
    setTimeout(fn, 0);
    return;
  }
  if (!channel) {
    channel = new MessageChannel();
    channel.port1.onmessage = () => {
      const next = macroQueue.shift();
      if (next) next();
    };
  }
  macroQueue.push(fn);
  channel.port2.postMessage(0);
}

/* ------------------------------------------------------------------ */
/* Wake groups: resolve a set of sleeps early (used by stopAnimation)   */
/* ------------------------------------------------------------------ */

export class WakeGroup {
  private wakers = new Set<() => void>();

  add(fn: () => void): () => void {
    this.wakers.add(fn);
    return () => {
      this.wakers.delete(fn);
    };
  }

  wakeAll(): void {
    const list = [...this.wakers];
    this.wakers.clear();
    for (const fn of list) fn();
  }
}

interface PendingWait {
  cancel(): void;
}

export type ErrorReporter = (error: unknown) => void;

export class Scheduler {
  stopped = false;
  slowMo = false;
  /** Last statement line reached (fallback location for runtime errors). */
  line = 0;
  private waits = new Set<PendingWait>();
  private activeFibers = 0;

  constructor(private readonly reportError: ErrorReporter) {}

  get fiberCount(): number {
    return this.activeFibers;
  }

  /** Throws CANCEL when the board has stopped. */
  check(): void {
    if (this.stopped) throw CANCEL;
  }

  /**
   * Generic cancellable wait. `setup` receives a resolver and returns a cleanup function that is called once
   * when the wait settles (resolved or cancelled).
   */
  wait<T>(setup: (resolve: (value: T) => void) => () => void): Promise<T> {
    if (this.stopped) return Promise.reject(CANCEL);
    return new Promise<T>((resolve, reject) => {
      let settled = false;
      let cleanup: (() => void) | null = null;
      const finish = (): void => {
        this.waits.delete(entry);
        if (cleanup) {
          const c = cleanup;
          cleanup = null;
          c();
        }
      };
      const entry: PendingWait = {
        cancel: () => {
          if (settled) return;
          settled = true;
          finish();
          reject(CANCEL);
        },
      };
      this.waits.add(entry);
      const done = (value: T): void => {
        if (settled) return;
        settled = true;
        finish();
        resolve(value);
      };
      const c = setup(done);
      if (settled) c();
      else cleanup = c;
    });
  }

  /** Sleeps `ms` milliseconds (x10 in slow motion). A wake group can end the sleep early. */
  sleep(ms: number, wake?: WakeGroup): Promise<void> {
    return this.sleepFor(ms * (this.slowMo ? SLOW_FACTOR : 1), wake);
  }

  /** Sleeps exactly `ms` milliseconds, ignoring slow motion. */
  sleepFor(ms: number, wake?: WakeGroup): Promise<void> {
    const n = Number(ms);
    const duration = Math.max(0, Number.isFinite(n) ? n : 0);
    return this.wait<void>((resolve) => {
      const timer = setTimeout(() => {
        markSlice();
        resolve();
      }, duration);
      const offWake = wake ? wake.add(() => resolve()) : null;
      return () => {
        clearTimeout(timer);
        if (offWake) offWake();
      };
    });
  }

  /** Yields to the event loop (one macrotask). */
  yieldNow(): Promise<void> {
    return this.wait<void>((resolve) => {
      let live = true;
      postMacrotask(() => {
        if (!live) return;
        markSlice();
        resolve();
      });
      return () => {
        live = false;
      };
    });
  }

  /** Loop-boundary hook (`__yield`): yields when the current slice is used up. */
  loopTick(): Promise<void> | undefined {
    if (this.stopped) throw CANCEL;
    if (now() - sliceStart >= SLICE_MS) return this.yieldNow();
    return undefined;
  }

  /** Statement-boundary hook (`__tick`): slice check plus the slow-motion delay. */
  statementTick(): Promise<void> | undefined {
    if (this.stopped) throw CANCEL;
    if (this.slowMo) return this.sleepFor(SLOW_STATEMENT_MS);
    if (now() - sliceStart >= SLICE_MS) return this.yieldNow();
    return undefined;
  }

  /** Records the line of the statement about to run (`__at`). */
  at(line: number): void {
    if (this.stopped) throw CANCEL;
    this.line = line;
  }

  /**
   * Runs `body` as a new fiber. The returned promise always resolves (never rejects): cancellation is
   * swallowed and other errors go to the error reporter.
   */
  spawn(body: () => unknown): Promise<void> {
    if (this.stopped) return Promise.resolve();
    this.activeFibers++;
    return (async () => {
      try {
        await body();
      } catch (e) {
        if (!isCancel(e) && !this.stopped) this.reportError(e);
      } finally {
        this.activeFibers--;
      }
    })();
  }

  /** Cancels every pending wait; running fibers stop at their next statement, loop or API call. */
  stop(): void {
    if (this.stopped) return;
    this.stopped = true;
    const list = [...this.waits];
    this.waits.clear();
    for (const w of list) w.cancel();
  }
}

/**
 * Keeps a sequence of waits on schedule (animation frames, melody notes): each wait ends at the previous
 * deadline plus its duration, so late timer callbacks do not accumulate into a slower tempo.
 */
export class Pacer {
  private deadline = now();

  constructor(private readonly sched: Scheduler) {}

  wait(ms: number, wake?: WakeGroup): Promise<void> {
    const t = now();
    const n = Number(ms);
    const scaled = Math.max(0, Number.isFinite(n) ? n : 0) * (this.sched.slowMo ? SLOW_FACTOR : 1);
    // Resynchronise after a long stall (background tab, debugger) instead of rushing frames.
    if (this.deadline < t - 100) this.deadline = t;
    this.deadline += scaled;
    return this.sched.sleepFor(Math.max(0, this.deadline - t), wake);
  }
}

/* ------------------------------------------------------------------ */
/* Event handlers                                                      */
/* ------------------------------------------------------------------ */

export type Handler = (...args: unknown[]) => unknown;

const MAX_QUEUED_EVENTS = 32;

/**
 * One registered event handler. Each event runs the handler in a new fiber; while the handler is still
 * running, further events queue and run one after another (like the device's queue-if-busy listeners).
 */
export class HandlerSlot {
  private running = false;
  private queue: { args: unknown[]; before?: () => void }[] = [];

  constructor(
    private readonly sched: Scheduler,
    public handler: Handler,
  ) {}

  fire(args: unknown[], before?: () => void): void {
    if (this.sched.stopped) return;
    if (this.running) {
      if (this.queue.length < MAX_QUEUED_EVENTS) this.queue.push({ args, before });
      return;
    }
    this.run(args, before);
  }

  private run(args: unknown[], before?: () => void): void {
    this.running = true;
    const handler = this.handler;
    void this.sched
      .spawn(() => {
        if (before) before();
        return handler(...args);
      })
      .then(() => {
        this.running = false;
        if (this.sched.stopped) {
          this.queue = [];
          return;
        }
        const next = this.queue.shift();
        if (next) this.run(next.args, next.before);
      });
  }
}

/** Any-source / any-value wildcard (EventBusSource / EventBusValue 0). */
export const EVT_ANY = 0;

export interface BusEvent {
  source: number;
  value: number;
  /** Microseconds since the board started. */
  timestamp: number;
}

/**
 * Message bus of one board: numeric (source, value) listeners like the device's message bus,
 * plus named channels for events that carry handler arguments (radio packets, serial data).
 */
export class EventBus {
  private slots = new Map<string, HandlerSlot>();
  private waiters = new Set<{ source: number; value: number; resolve: (e: BusEvent) => void }>();
  /** The last event raised, or the one that started the most recently started handler. */
  current: BusEvent = { source: 0, value: 0, timestamp: 0 };

  constructor(
    private readonly sched: Scheduler,
    private readonly micros: () => number,
  ) {}

  listen(source: number, value: number, handler: Handler): void {
    this.listenKey(`${source}:${value}`, handler);
  }

  listenKey(key: string, handler: Handler): void {
    const slot = this.slots.get(key);
    if (slot) slot.handler = handler;
    else this.slots.set(key, new HandlerSlot(this.sched, handler));
  }

  hasListener(key: string): boolean {
    return this.slots.has(key);
  }

  /** Removes the listener registered under `key` (game over unplugs button handlers). */
  unlisten(key: string): void {
    this.slots.delete(key);
  }

  fireKey(key: string, args: unknown[]): void {
    const slot = this.slots.get(key);
    if (slot) slot.fire(args);
  }

  raise(source: number, value: number): void {
    if (this.sched.stopped) return;
    const ev: BusEvent = { source, value, timestamp: this.micros() };
    this.current = ev;
    const keys = new Set<string>([
      `${source}:${value}`,
      `${source}:${EVT_ANY}`,
      `${EVT_ANY}:${value}`,
      `${EVT_ANY}:${EVT_ANY}`,
    ]);
    for (const key of keys) {
      const slot = this.slots.get(key);
      if (slot) slot.fire([], () => (this.current = ev));
    }
    for (const w of [...this.waiters]) {
      if ((w.source === EVT_ANY || w.source === source) && (w.value === EVT_ANY || w.value === value)) {
        this.waiters.delete(w);
        w.resolve(ev);
      }
    }
  }

  /** Calls `cb` once on the next matching event; returns an unsubscribe function. */
  onNext(source: number, value: number, cb: (e: BusEvent) => void): () => void {
    const w = { source, value, resolve: cb };
    this.waiters.add(w);
    return () => {
      this.waiters.delete(w);
    };
  }

  /** Waits for the next matching event. */
  waitFor(source: number, value: number): Promise<BusEvent> {
    return this.sched.wait<BusEvent>((resolve) => this.onNext(source, value, resolve));
  }
}
