/** `control` and `loops` namespaces, plus the global pauseUntil(). */
import type { BoardRuntime } from "../board";
import { CANCEL, type Handler } from "../scheduler";

export function createControl(board: BoardRuntime) {
  const sched = board.sched;
  const bus = board.bus;
  let nextNotifyEvent = 1024;

  const control = {
    inBackground(body: Handler): void {
      if (typeof body === "function") void sched.spawn(() => body());
    },
    runInParallel(body: Handler): void {
      control.inBackground(body);
    },
    runInBackground(body: Handler): void {
      control.inBackground(body);
    },
    async waitForEvent(src: number, value: number): Promise<void> {
      await bus.waitFor(Math.trunc(Number(src)) || 0, Math.trunc(Number(value)) || 0);
    },
    millis(): number {
      return board.runningTimeMs();
    },
    micros(): number {
      return board.micros();
    },
    reset(): never {
      board.restart();
      throw CANCEL;
    },
    async waitMicros(micros: number): Promise<void> {
      await sched.sleep((Number(micros) || 0) / 1000);
    },
    raiseEvent(src: number, value: number, mode?: number): void {
      if (mode === 0) return;
      board.raise(Math.trunc(Number(src)) || 0, Math.trunc(Number(value)) || 0);
    },
    onEvent(src: number, value: number, handler: Handler, _flags?: number): void {
      if (typeof handler === "function") bus.listen(Math.trunc(Number(src)) || 0, Math.trunc(Number(value)) || 0, handler);
    },
    eventTimestamp(): number {
      return bus.current.timestamp;
    },
    eventValue(): number {
      return bus.current.value;
    },
    eventSourceId(id: number): number {
      return Number(id) || 0;
    },
    eventValueId(id: number): number {
      return Number(id) || 0;
    },
    deviceName(): string {
      return board.deviceName;
    },
    deviceSerialNumber(): number {
      return board.serialNumber;
    },
    deviceLongSerialNumber(): number[] {
      const n = board.serialNumber;
      return [n & 0xff, (n >> 8) & 0xff, (n >> 16) & 0xff, (n >>> 24) & 0xff, 0, 0, 0, 0];
    },
    allocateNotifyEvent(): number {
      return nextNotifyEvent++;
    },
    panic(code: number): never {
      throw new Error(`Panic code ${Math.trunc(Number(code)) || 0}`);
    },
    assert(condition: boolean, code?: number): void {
      if (!condition) throw new Error(`Assertion failed${code !== undefined ? ` (code ${code})` : ""}`);
    },
    hardwareVersion(): string {
      return "2";
    },
    dmesg(_text: string): void {
      /* Kernel log is not shown in the simulator. */
    },
  };

  const loops = {
    everyInterval(interval: number, body: Handler): void {
      if (typeof body !== "function") return;
      const ms = Math.max(1, Number(interval) || 0);
      board.afterStart(() => {
        void sched.spawn(async () => {
          let next = board.runningTimeMs() + ms;
          for (;;) {
            await sched.sleep(Math.max(0, next - board.runningTimeMs()));
            await body();
            next += ms;
            const t = board.runningTimeMs();
            if (next < t) next = t;
          }
        });
      });
    },
  };

  async function pauseUntil(condition: () => unknown, timeOut?: number): Promise<void> {
    if (typeof condition !== "function") return;
    const limit = Number(timeOut) > 0 ? board.runningTimeMs() + Number(timeOut) : Infinity;
    while (!(await condition())) {
      if (board.runningTimeMs() >= limit) return;
      await sched.sleep(20);
    }
  }

  return { control, loops, pauseUntil };
}
