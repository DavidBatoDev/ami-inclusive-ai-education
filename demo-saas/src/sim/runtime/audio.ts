/**
 * WebAudio output for the simulated speaker. One AudioContext is shared by every board and created lazily
 * the first time a sound plays after the page received a user gesture (so the browser never blocks it).
 * Tones use a softened square wave with a short attack/release envelope, like the device buzzer.
 */

type Wave = "sine" | "square" | "triangle" | "sawtooth" | "noise";

export interface SoundSegment {
  wave: Wave;
  /** Start and end frequency, Hz. */
  f0: number;
  f1: number;
  /** Start and end volume, 0..1 (relative to the board volume). */
  v0: number;
  v1: number;
  ms: number;
  /** Frequency glide shape. */
  curve?: "linear" | "exp";
}

/** Master level for full volume (255); square-ish waves are loud. */
const MASTER = 0.22;

let context: AudioContext | null = null;
let squareWave: PeriodicWave | null = null;
let noiseBuffer: AudioBuffer | null = null;

interface UserActivationLike {
  hasBeenActive: boolean;
}

function userHasInteracted(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = (navigator as Navigator & { userActivation?: UserActivationLike }).userActivation;
  return ua ? ua.hasBeenActive : true;
}

/** The shared AudioContext, or null when audio is unavailable or not yet allowed. */
function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  let ctx = context;
  if (!ctx) {
    if (!userHasInteracted()) return null;
    const g = globalThis as typeof globalThis & { webkitAudioContext?: typeof AudioContext };
    const Ctor = g.AudioContext ?? g.webkitAudioContext;
    if (!Ctor) return null;
    try {
      ctx = new Ctor();
    } catch {
      return null;
    }
    context = ctx;
  }
  if (ctx.state === "suspended") {
    ctx.resume().catch(() => undefined);
  }
  return ctx;
}

function getSquareWave(ctx: AudioContext): PeriodicWave {
  if (squareWave) return squareWave;
  const n = 16;
  const real = new Float32Array(n);
  const imag = new Float32Array(n);
  for (let h = 1; h < n; h += 2) imag[h] = (1 / h) * Math.pow(0.82, (h - 1) / 2);
  squareWave = ctx.createPeriodicWave(real, imag);
  return squareWave;
}

function getNoise(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) return noiseBuffer;
  const len = Math.floor(ctx.sampleRate * 1);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  noiseBuffer = buf;
  return buf;
}

interface Voice {
  source: AudioScheduledSourceNode;
  gain: GainNode;
}

/** The speaker of one board. Timing is owned by the caller; this only makes (or skips) the sound. */
export class Speaker {
  /** 0..255 */
  volume = 127;
  muted = false;
  enabled = true;
  private tone: (Voice & { osc: OscillatorNode }) | null = null;
  private toneOwner: object | null = null;
  private effects = new Set<Voice>();

  private level(): number {
    return (Math.max(0, Math.min(255, this.volume)) / 255) * MASTER;
  }

  private ready(): AudioContext | null {
    if (this.muted || !this.enabled || this.volume <= 0) return null;
    return audio();
  }

  /**
   * Starts a continuous tone. `owner` identifies who started it so that a later stopTone(owner) from a
   * different player does not cut someone else's tone.
   */
  playTone(freq: number, owner: object | null = null): void {
    this.toneOwner = owner;
    const f = Number(freq);
    if (!Number.isFinite(f) || f <= 0) {
      this.stopTone();
      return;
    }
    const ctx = this.ready();
    if (!ctx) {
      if (context) this.releaseTone(context);
      return;
    }
    try {
      this.releaseTone(ctx);
      const osc = ctx.createOscillator();
      osc.setPeriodicWave(getSquareWave(ctx));
      osc.frequency.setValueAtTime(Math.min(f, ctx.sampleRate / 2 - 1), ctx.currentTime);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, ctx.currentTime);
      gain.gain.setTargetAtTime(this.level(), ctx.currentTime, 0.004);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      this.tone = { source: osc, osc, gain };
    } catch {
      this.tone = null;
    }
  }

  /** Ends the current tone with a short release (only when `owner` started it, if given). */
  stopTone(owner: object | null = null): void {
    if (owner !== null && owner !== this.toneOwner) return;
    this.toneOwner = null;
    if (!this.tone || !context) {
      this.tone = null;
      return;
    }
    this.releaseTone(context);
  }

  private releaseTone(ctx: AudioContext): void {
    const t = this.tone;
    this.tone = null;
    if (!t) return;
    try {
      const now = ctx.currentTime;
      t.gain.gain.cancelScheduledValues(now);
      t.gain.gain.setValueAtTime(t.gain.gain.value, now);
      t.gain.gain.setTargetAtTime(0, now, 0.008);
      t.osc.stop(now + 0.06);
      t.osc.onended = () => {
        t.osc.disconnect();
        t.gain.disconnect();
      };
    } catch {
      /* node already stopped */
    }
  }

  /** Schedules a sound effect made of glide segments. Returns its duration in ms. */
  playSegments(segments: SoundSegment[]): number {
    const total = segments.reduce((sum, s) => sum + Math.max(0, s.ms), 0);
    const ctx = this.ready();
    if (!ctx) return total;
    let t = ctx.currentTime + 0.005;
    const level = this.level();
    for (const seg of segments) {
      const dur = Math.max(0.001, seg.ms / 1000);
      try {
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(Math.max(0, seg.v0) * level, t + Math.min(0.004, dur / 4));
        gain.gain.linearRampToValueAtTime(Math.max(0, seg.v1) * level, t + dur);
        let source: AudioScheduledSourceNode;
        if (seg.wave === "noise") {
          const src = ctx.createBufferSource();
          src.buffer = getNoise(ctx);
          src.loop = true;
          const filter = ctx.createBiquadFilter();
          filter.type = "bandpass";
          filter.Q.value = 1.2;
          filter.frequency.setValueAtTime(Math.max(20, seg.f0), t);
          filter.frequency.linearRampToValueAtTime(Math.max(20, seg.f1), t + dur);
          src.connect(filter);
          filter.connect(gain);
          source = src;
        } else {
          const osc = ctx.createOscillator();
          if (seg.wave === "square") osc.setPeriodicWave(getSquareWave(ctx));
          else osc.type = seg.wave;
          const f0 = Math.max(20, Math.min(seg.f0, ctx.sampleRate / 2 - 1));
          const f1 = Math.max(20, Math.min(seg.f1, ctx.sampleRate / 2 - 1));
          osc.frequency.setValueAtTime(f0, t);
          if (seg.curve === "exp") osc.frequency.exponentialRampToValueAtTime(f1, t + dur);
          else osc.frequency.linearRampToValueAtTime(f1, t + dur);
          osc.connect(gain);
          source = osc;
        }
        gain.connect(ctx.destination);
        source.start(t);
        source.stop(t + dur + 0.01);
        const voice: Voice = { source, gain };
        this.effects.add(voice);
        source.onended = () => {
          this.effects.delete(voice);
          source.disconnect();
          gain.disconnect();
        };
      } catch {
        /* skip a segment the browser rejects */
      }
      t += dur;
    }
    return total;
  }

  /** Silences everything immediately. */
  stopAll(): void {
    this.stopTone();
    for (const v of this.effects) {
      try {
        v.source.stop();
      } catch {
        /* already stopped */
      }
    }
    this.effects.clear();
  }
}

/* ------------------------------------------------------------------ */
/* Built-in sound expressions (approximations of the V2 sounds)         */
/* ------------------------------------------------------------------ */

function seg(wave: Wave, f0: number, f1: number, v0: number, v1: number, ms: number, curve: "linear" | "exp" = "linear"): SoundSegment {
  return { wave, f0, f1, v0, v1, ms, curve };
}

function giggle(): SoundSegment[] {
  const out: SoundSegment[] = [];
  const peaks = [720, 680, 650, 610, 580];
  peaks.forEach((p, i) => {
    const v = 0.9 - i * 0.12;
    out.push(seg("square", 420, p, v, v, 70, "exp"));
    out.push(seg("square", p, 460, v, v * 0.6, 60, "exp"));
    out.push(seg("square", 460, 460, 0, 0, 40));
  });
  return out;
}

function twinkle(): SoundSegment[] {
  const notes = [1568, 2093, 1760, 2349, 1976, 2637, 2093, 2794];
  const out: SoundSegment[] = [];
  notes.forEach((f, i) => {
    out.push(seg("sine", f, f, 0.8 - i * 0.06, 0.1, 90));
    out.push(seg("sine", f, f, 0, 0, 30));
  });
  return out;
}

export const SOUND_EFFECTS: Record<string, SoundSegment[]> = {
  giggle: giggle(),
  happy: [
    seg("square", 520, 780, 0.8, 0.8, 140, "exp"),
    seg("square", 780, 1040, 0.8, 0.9, 160, "exp"),
    seg("square", 1040, 1310, 0.9, 0.2, 220, "exp"),
  ],
  hello: [
    seg("triangle", 330, 880, 0.6, 1, 140, "exp"),
    seg("triangle", 880, 640, 1, 0.8, 120, "exp"),
    seg("triangle", 640, 990, 0.8, 0.1, 260, "exp"),
  ],
  mysterious: [
    seg("sine", 220, 330, 0.2, 0.7, 420, "exp"),
    seg("sine", 330, 247, 0.7, 0.6, 380, "exp"),
    seg("sine", 247, 370, 0.6, 0.7, 420, "exp"),
    seg("sine", 370, 196, 0.7, 0, 760, "exp"),
  ],
  sad: [
    seg("triangle", 660, 520, 0.9, 0.8, 380, "exp"),
    seg("triangle", 520, 440, 0.8, 0.7, 380, "exp"),
    seg("triangle", 440, 260, 0.7, 0, 620, "exp"),
  ],
  slide: [seg("sawtooth", 180, 1200, 0.6, 0.6, 520, "exp"), seg("sawtooth", 1200, 1200, 0.6, 0, 80)],
  soaring: [
    seg("sine", 330, 990, 0.2, 0.9, 700, "exp"),
    seg("sine", 990, 1760, 0.9, 0.8, 900, "exp"),
    seg("sine", 1760, 1660, 0.8, 0, 500, "exp"),
  ],
  spring: [
    seg("square", 260, 900, 0.8, 0.8, 70, "exp"),
    seg("square", 900, 340, 0.8, 0.7, 70, "exp"),
    seg("square", 340, 820, 0.7, 0.6, 70, "exp"),
    seg("square", 820, 400, 0.6, 0.5, 70, "exp"),
    seg("square", 400, 740, 0.5, 0.4, 70, "exp"),
    seg("square", 740, 460, 0.4, 0, 90, "exp"),
  ],
  twinkle: twinkle(),
  yawn: [
    seg("sawtooth", 380, 520, 0.1, 0.5, 450, "exp"),
    seg("sawtooth", 520, 300, 0.5, 0.4, 700, "exp"),
    seg("sawtooth", 300, 180, 0.4, 0, 750, "exp"),
  ],
};

/** Duration of a built-in sound, ms. */
export function effectDuration(name: string): number {
  const segs = SOUND_EFFECTS[name];
  return segs ? segs.reduce((s, x) => s + x.ms, 0) : 0;
}
