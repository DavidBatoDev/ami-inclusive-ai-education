/** `music` namespace (tones, melodies, playables, volume, tempo, sound effects) and `soundExpression`. */
import type { BoardRuntime } from "../board";
import { ID, MusicEvent, PlaybackMode } from "../enums";
import { Pacer, WakeGroup, type Handler } from "../scheduler";
import { SOUND_EFFECTS, type SoundSegment } from "../audio";
import { parseMelody, melodyTokens, type MelodyStep } from "../melody";
import { MELODIES, MELODY_NAMES, SOUNDS } from "../../../shared/microbit";

const FOREGROUND = 1;
const BACKGROUND = 2;

interface Player {
  background: boolean;
  cancelled: boolean;
  wake: WakeGroup;
}

/** Something music.play can play. */
type PlayItem =
  | { kind: "melody"; steps: MelodyStep[]; tempo: number | null }
  | { kind: "tone"; freq: number; ms: number }
  | { kind: "effect"; segments: SoundSegment[] };

const WAVES: SoundSegment["wave"][] = ["sine", "sawtooth", "triangle", "square", "noise"];

function melodySteps(index: unknown): MelodyStep[] {
  const name = MELODY_NAMES[Math.trunc(Number(index))];
  return parseMelody(name ? MELODIES[name] : "");
}

/** Per-run playback engine of one board. */
export class MusicEngine {
  tempo = 120;
  private players = new Set<Player>();
  private readonly toneWake = new WakeGroup();
  private ringToken: object | null = null;
  private foregroundCount = 0;

  constructor(private readonly board: BoardRuntime) {}

  private raise(event: number): void {
    this.board.raise(ID.MELODY, event);
  }

  /** Milliseconds of a beat fraction at the current tempo. */
  beat(fraction?: number): number {
    const beat = Math.floor(60000 / this.tempo);
    switch (Math.trunc(Number(fraction ?? 1))) {
      case 2:
        return beat >> 1;
      case 4:
        return beat >> 2;
      case 8:
        return beat >> 3;
      case 16:
        return beat >> 4;
      case 32:
        return beat << 1;
      case 64:
        return beat << 2;
      default:
        return beat;
    }
  }

  setTempo(bpm: number): void {
    const b = Number(bpm);
    if (Number.isFinite(b) && b > 0) this.tempo = b;
  }

  private stopRing(): void {
    if (this.ringToken) {
      this.board.speaker.stopTone(this.ringToken);
      this.board.soundEnd(this.ringToken);
      this.ringToken = null;
    }
  }

  /** Continuous tone until rest / another tone / stop. */
  ring(freq: number): void {
    this.stopRing();
    const f = Number(freq);
    if (!(f > 0)) return;
    const token = {};
    this.ringToken = token;
    this.board.speaker.playTone(f, token);
    this.board.soundStart(token);
  }

  /** Plays a tone for `ms` milliseconds in the calling fiber. */
  async tone(freq: number, ms: number): Promise<void> {
    const duration = Number(ms);
    if (!(duration > 0)) {
      this.ring(freq);
      return;
    }
    this.stopRing();
    const token = {};
    this.foregroundCount++;
    this.board.soundStart(token);
    this.board.speaker.playTone(Number(freq), token);
    try {
      await this.board.sched.sleep(duration, this.toneWake);
    } finally {
      this.foregroundCount--;
      this.board.speaker.stopTone(token);
      this.board.soundEnd(token);
    }
  }

  async rest(ms: number): Promise<void> {
    this.stopRing();
    this.board.speaker.stopTone();
    await this.board.sched.sleep(Number(ms) || 0, this.toneWake);
  }

  /** Plays an item once or looping, in the calling fiber. */
  async run(item: PlayItem, background: boolean, loop: boolean): Promise<void> {
    if (background) this.stop(BACKGROUND);
    const player: Player = { background, cancelled: false, wake: new WakeGroup() };
    this.players.add(player);
    const token = {};
    const base = background ? 4 : 0;
    const isMelody = item.kind === "melody";
    if (!background) this.foregroundCount++;
    this.stopRing();
    this.board.soundStart(token);
    try {
      if (isMelody) this.raise(base + MusicEvent.MelodyStarted);
      const pacer = new Pacer(this.board.sched);
      for (;;) {
        await this.playOnce(item, player, base, pacer);
        if (!loop || player.cancelled) break;
        if (isMelody) this.raise(base + MusicEvent.MelodyRepeated);
      }
      if (isMelody && !player.cancelled) this.raise(base + MusicEvent.MelodyEnded);
    } finally {
      if (!background) this.foregroundCount--;
      this.players.delete(player);
      this.board.soundEnd(token);
    }
  }

  private async playOnce(item: PlayItem, player: Player, base: number, pacer: Pacer): Promise<void> {
    const speaker = this.board.speaker;
    if (item.kind === "effect") {
      const ms = speaker.playSegments(item.segments);
      await pacer.wait(ms, player.wake);
      if (player.cancelled) speaker.stopAll();
      return;
    }
    if (item.kind === "tone") {
      speaker.playTone(item.freq, player);
      try {
        await pacer.wait(item.ms, player.wake);
      } finally {
        speaker.stopTone(player);
      }
      return;
    }
    if (item.tempo !== null) this.setTempo(item.tempo);
    for (const step of item.steps) {
      if (player.cancelled) return;
      const tick = Math.floor(60000 / this.tempo) >> 2;
      const ms = step.ticks * tick;
      this.raise(base + MusicEvent.MelodyNotePlayed);
      const audible = step.freq > 0 && !(player.background && this.foregroundCount > 0);
      if (audible) speaker.playTone(step.freq, player);
      try {
        await pacer.wait(ms, player.wake);
      } finally {
        speaker.stopTone(player);
      }
    }
  }

  /** Starts a fiber playing the item. */
  start(item: PlayItem, background: boolean, loop: boolean): void {
    void this.board.sched.spawn(() => this.run(item, background, loop));
  }

  /** Plays according to a music.PlaybackMode. */
  async play(item: PlayItem, mode: number): Promise<void> {
    const m = Math.trunc(Number(mode ?? PlaybackMode.UntilDone));
    if (m === PlaybackMode.InBackground) this.start(item, true, false);
    else if (m === PlaybackMode.LoopingInBackground) this.start(item, true, true);
    else await this.run(item, false, false);
  }

  /** Stops melodies: 1 foreground, 2 background, 3 all. */
  stop(which: number): void {
    for (const p of [...this.players]) {
      const match = p.background ? (which & BACKGROUND) !== 0 : (which & FOREGROUND) !== 0;
      if (!match) continue;
      p.cancelled = true;
      p.wake.wakeAll();
      this.players.delete(p);
    }
  }

  stopAll(): void {
    this.stop(FOREGROUND | BACKGROUND);
    this.toneWake.wakeAll();
    this.stopRing();
    this.board.speaker.stopAll();
  }
}

/** A playable value (music.stringPlayable, music.tonePlayable, ...). */
export class Playable {
  constructor(
    private readonly engine: MusicEngine,
    readonly item: PlayItem,
  ) {}

  async play(mode?: number): Promise<void> {
    await this.engine.play(this.item, mode ?? PlaybackMode.UntilDone);
  }
}

/** A built-in or custom sound effect (soundExpression.giggle, music.createSoundEffect). */
export class SoundExpression {
  constructor(
    private readonly engine: MusicEngine,
    readonly name: string,
    readonly segments: SoundSegment[],
  ) {}

  async play(): Promise<void> {
    this.engine.start({ kind: "effect", segments: this.segments }, true, false);
  }

  async playUntilDone(): Promise<void> {
    await this.engine.run({ kind: "effect", segments: this.segments }, false, false);
  }

  toString(): string {
    return this.name;
  }
}

function effectSegments(value: unknown): SoundSegment[] {
  if (value instanceof SoundExpression) return value.segments;
  const name = String(value);
  return SOUND_EFFECTS[name] ?? [];
}

export function createMusic(board: BoardRuntime) {
  const engine = new MusicEngine(board);
  const bus = board.bus;

  const expressions: Record<string, SoundExpression> = {};
  for (const s of SOUNDS) expressions[s] = new SoundExpression(engine, s, SOUND_EFFECTS[s] ?? []);

  const music = {
    PlaybackMode,
    async playTone(frequency: number, ms: number): Promise<void> {
      await engine.tone(frequency, ms);
    },
    ringTone(frequency: number): void {
      engine.ring(frequency);
    },
    async rest(ms: number): Promise<void> {
      await engine.rest(ms);
    },
    beat(fraction?: number): number {
      return engine.beat(fraction);
    },
    tempo(): number {
      return engine.tempo;
    },
    setTempo(bpm: number): void {
      engine.setTempo(bpm);
    },
    changeTempoBy(bpm: number): void {
      engine.setTempo(engine.tempo + (Number(bpm) || 0));
    },
    noteFrequency(note: number): number {
      return Number(note) || 0;
    },
    setVolume(volume: number): void {
      board.speaker.volume = Math.max(0, Math.min(255, Math.round(Number(volume) || 0)));
    },
    volume(): number {
      return board.speaker.volume;
    },
    setBuiltInSpeakerEnabled(enabled: boolean): void {
      board.speaker.enabled = !!enabled;
      if (!enabled) board.speaker.stopAll();
    },
    isSoundPlaying(): boolean {
      return board.soundPlaying;
    },
    stopAllSounds(): void {
      engine.stopAll();
    },
    stopMelody(options: number): void {
      engine.stop(Math.trunc(Number(options)) || 3);
    },
    onEvent(event: number, handler: Handler): void {
      if (typeof handler === "function") bus.listen(ID.MELODY, Math.trunc(Number(event)), handler);
    },
    builtInMelody(melody: number): string[] {
      const name = MELODY_NAMES[Math.trunc(Number(melody))];
      return name ? melodyTokens(MELODIES[name]) : [];
    },
    /** Non-blocking melody start; options are MelodyOptions flags. */
    startMelody(melody: string | string[], options?: number): void {
      const o = Math.trunc(Number(options ?? 1)) || 1;
      const background = (o & (4 | 8)) !== 0;
      const loop = (o & (2 | 8)) !== 0;
      engine.start({ kind: "melody", steps: parseMelody(melody ?? ""), tempo: null }, background, loop);
    },
    beginMelody(melody: string | string[], options?: number): void {
      music.startMelody(melody, options);
    },
    async playMelody(melody: string, tempo: number): Promise<void> {
      await engine.run({ kind: "melody", steps: parseMelody(String(melody ?? "")), tempo: Number(tempo) || null }, false, false);
    },
    stringPlayable(melody: string, tempo: number): Playable {
      return new Playable(engine, { kind: "melody", steps: parseMelody(String(melody ?? "")), tempo: Number(tempo) || null });
    },
    tonePlayable(note: number, duration: number): Playable {
      return new Playable(engine, { kind: "tone", freq: Number(note) || 0, ms: Math.max(0, Number(duration) || 0) });
    },
    builtInPlayableMelody(melody: number): Playable {
      return new Playable(engine, { kind: "melody", steps: melodySteps(melody), tempo: null });
    },
    builtinPlayableSoundEffect(sound: unknown): Playable {
      return new Playable(engine, { kind: "effect", segments: effectSegments(sound) });
    },
    builtinSoundEffect(sound: unknown): SoundExpression {
      if (sound instanceof SoundExpression) return sound;
      const name = String(sound);
      return expressions[name] ?? new SoundExpression(engine, name, SOUND_EFFECTS[name] ?? []);
    },
    createSoundEffect(
      waveShape: number,
      startFrequency: number,
      endFrequency: number,
      startVolume: number,
      endVolume: number,
      duration: number,
      effect?: number,
      interpolation?: number,
    ): SoundExpression {
      const wave = WAVES[Math.trunc(Number(waveShape))] ?? "sine";
      const f0 = Math.max(20, Number(startFrequency) || 20);
      const f1 = Math.max(20, Number(endFrequency) || 20);
      const ms = Math.max(1, Number(duration) || 1);
      const fx = Math.trunc(Number(effect ?? 0));
      const curve = Math.trunc(Number(interpolation ?? 0)) === 0 ? "linear" : "exp";
      const v0 = Math.max(0, Math.min(255, Number(startVolume) || 0)) / 255;
      const v1 = Math.max(0, Math.min(255, Number(endVolume) || 0)) / 255;
      let segments: SoundSegment[];
      if (fx === 0) {
        segments = [{ wave, f0, f1, v0, v1, ms, curve }];
      } else {
        // Vibrato / tremolo / warble: split into short wobbling segments.
        const parts = Math.max(2, Math.min(40, Math.round(ms / 40)));
        segments = [];
        for (let i = 0; i < parts; i++) {
          const a = i / parts;
          const b = (i + 1) / parts;
          const fa = f0 + (f1 - f0) * a;
          const fb = f0 + (f1 - f0) * b;
          const va = v0 + (v1 - v0) * a;
          const vb = v0 + (v1 - v0) * b;
          const up = i % 2 === 0;
          if (fx === 2) segments.push({ wave, f0: fa, f1: fb, v0: up ? va : va * 0.4, v1: up ? vb * 0.4 : vb, ms: ms / parts, curve });
          else {
            const depth = fx === 3 ? 0.12 : 0.04;
            segments.push({ wave, f0: fa * (up ? 1 - depth : 1 + depth), f1: fb * (up ? 1 + depth : 1 - depth), v0: va, v1: vb, ms: ms / parts, curve });
          }
        }
      }
      return new SoundExpression(engine, "custom", segments);
    },
    async playSoundEffect(sound: unknown, mode?: number): Promise<void> {
      const item: PlayItem = { kind: "effect", segments: effectSegments(sound) };
      if (Math.trunc(Number(mode ?? 0)) === 1) engine.start(item, true, false);
      else await engine.run(item, false, false);
    },
    async play(playable: unknown, mode?: number): Promise<void> {
      if (playable instanceof Playable) await engine.play(playable.item, mode ?? PlaybackMode.UntilDone);
      else if (playable instanceof SoundExpression) await engine.play({ kind: "effect", segments: playable.segments }, mode ?? PlaybackMode.UntilDone);
    },
    async _playDefaultBackground(playable: unknown, mode?: number): Promise<void> {
      await music.play(playable, mode ?? PlaybackMode.InBackground);
    },
    setPlayTone(): void {
      /* Tones always play on the simulated speaker. */
    },
    setSilenceLevel(_level: number): void {
      /* The simulated speaker is silent between tones. */
    },
  };

  return { music, soundExpression: expressions, engine };
}
