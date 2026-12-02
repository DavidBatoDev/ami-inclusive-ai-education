/**
 * micro:bit melody notation: space separated tokens NOTE[#|b][octave][:ticks], R (or "-") for a rest.
 * Octave and tick count carry over to the following notes; 4 ticks = 1 beat.
 */

export interface MelodyStep {
  /** 0 for a rest. */
  freq: number;
  ticks: number;
}

interface ParseState {
  octave: number;
  ticks: number;
}

/** Frequency of piano key `key` (A4 = 46, middle C = 37 in this numbering). */
export function keyFrequency(key: number): number {
  return Math.round(440 * Math.pow(2, (key - 46) / 12));
}

/** Parses one token, updating the carried octave / duration state. */
function parseToken(token: string, state: ParseState): MelodyStep {
  let note = 0;
  let rest = false;
  let parsingOctave = true;
  let prevNote = false;
  let beatPos = -1;
  for (let pos = 0; pos < token.length; pos++) {
    const ch = token.charAt(pos);
    switch (ch) {
      case "c": case "C": note = 1; prevNote = true; break;
      case "d": case "D": note = 3; prevNote = true; break;
      case "e": case "E": note = 5; prevNote = true; break;
      case "f": case "F": note = 6; prevNote = true; break;
      case "g": case "G": note = 8; prevNote = true; break;
      case "a": case "A": note = 10; prevNote = true; break;
      case "b": case "B":
        if (prevNote) note--;
        else {
          note = 12;
          prevNote = true;
        }
        break;
      case "r": case "R": case "-": rest = true; prevNote = false; break;
      case "#": note++; prevNote = false; break;
      case ":": parsingOctave = false; beatPos = pos; prevNote = false; break;
      default:
        prevNote = false;
        if (parsingOctave && ch >= "0" && ch <= "9") state.octave = Number(ch);
    }
    if (!parsingOctave) break;
  }
  if (beatPos >= 0) {
    const t = parseInt(token.substring(beatPos + 1), 10);
    if (Number.isFinite(t) && t > 0) state.ticks = t;
  }
  if (rest || note === 0) return { freq: 0, ticks: state.ticks };
  return { freq: keyFrequency(note + 12 * (state.octave - 1)), ticks: state.ticks };
}

/** Parses a melody given as one string or as an array of tokens. */
export function parseMelody(melody: string | readonly string[]): MelodyStep[] {
  const tokens = (typeof melody === "string" ? melody.split(/\s+/) : melody.map(String)).filter((t) => t.length > 0);
  const state: ParseState = { octave: 4, ticks: 4 };
  return tokens.map((t) => parseToken(t, state));
}

/** Splits a melody string into tokens (for music.builtInMelody). */
export function melodyTokens(melody: string): string[] {
  return melody.split(/\s+/).filter((t) => t.length > 0);
}
