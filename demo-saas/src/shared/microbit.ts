/**
 * Shared micro:bit data: icons, arrows, notes, beats, melodies, sound effects and gestures.
 * Used by the block catalog, the language converters and the simulator runtime.
 * Pure data; no DOM or framework imports.
 */

/* ------------------------------------------------------------------ */
/* Icons                                                               */
/* ------------------------------------------------------------------ */

/** IconNames members in enum order (the enum value of a member is its index here). */
export const ICON_NAMES: readonly string[] = [
  "Heart", "SmallHeart", "Yes", "No", "Happy", "Sad", "Confused", "Angry", "Asleep", "Surprised",
  "Silly", "Fabulous", "Meh", "TShirt", "Rollerskate", "Duck", "House", "Tortoise", "Butterfly", "StickFigure",
  "Ghost", "Sword", "Giraffe", "Skull", "Umbrella", "Snake", "Rabbit", "Cow", "QuarterNote", "EigthNote",
  "Pitchfork", "Target", "Triangle", "LeftTriangle", "Chessboard", "Diamond", "SmallDiamond", "Square", "SmallSquare", "Scissors",
];

/** Builds a 25-char pattern from five 5-char rows. */
function rows(...r: string[]): string {
  return r.join("");
}

/** IconNames member -> 25 chars ('#' on, '.' off), rows top to bottom. */
export const ICONS: Record<string, string> = {
  Heart: rows(".#.#.", "#####", "#####", ".###.", "..#.."),
  SmallHeart: rows(".....", ".#.#.", ".###.", "..#..", "....."),
  Yes: rows(".....", "....#", "...#.", "#.#..", ".#..."),
  No: rows("#...#", ".#.#.", "..#..", ".#.#.", "#...#"),
  Happy: rows(".....", ".#.#.", ".....", "#...#", ".###."),
  Sad: rows(".....", ".#.#.", ".....", ".###.", "#...#"),
  Confused: rows(".....", ".#.#.", ".....", ".#.#.", "#.#.#"),
  Angry: rows("#...#", ".#.#.", ".....", "#####", "#.#.#"),
  Asleep: rows(".....", "##.##", ".....", ".###.", "....."),
  Surprised: rows(".#.#.", ".....", "..#..", ".#.#.", "..#.."),
  Silly: rows("#...#", ".....", "#####", "...##", "...##"),
  Fabulous: rows("#####", "##.##", ".....", ".#.#.", "..#.."),
  Meh: rows("##.##", ".....", "...#.", "..#..", ".#..."),
  TShirt: rows("##.##", "#####", ".###.", ".###.", ".###."),
  Rollerskate: rows("...##", "...##", "#####", "#####", ".#.#."),
  Duck: rows(".##..", "###..", ".####", ".###.", "....."),
  House: rows("..#..", ".###.", "#####", ".###.", ".#.#."),
  Tortoise: rows(".....", ".###.", "#####", ".#.#.", "....."),
  Butterfly: rows("##.##", "#####", "..#..", "#####", "##.##"),
  StickFigure: rows("..#..", "#####", "..#..", ".#.#.", "#...#"),
  Ghost: rows(".###.", "#.#.#", "#####", "#####", "#.#.#"),
  Sword: rows("..#..", "..#..", "..#..", ".###.", "..#.."),
  Giraffe: rows("##...", ".#...", ".#...", ".###.", ".#.#."),
  Skull: rows(".###.", "#.#.#", "#####", ".###.", ".###."),
  Umbrella: rows(".###.", "#####", "..#..", "#.#..", "###.."),
  Snake: rows("##...", "##.##", ".#.#.", ".###.", "....."),
  Rabbit: rows("#.#..", "#.#..", "####.", "##.#.", "####."),
  Cow: rows("#...#", "#...#", "#####", ".###.", "..#.."),
  QuarterNote: rows("..#..", "..#..", "..#..", "###..", "###.."),
  EigthNote: rows("..#..", "..##.", "..#.#", "###..", "###.."),
  Pitchfork: rows("#.#.#", "#.#.#", "#####", "..#..", "..#.."),
  Target: rows("..#..", ".###.", "##.##", ".###.", "..#.."),
  Triangle: rows(".....", "..#..", ".#.#.", "#####", "....."),
  LeftTriangle: rows("#....", "##...", "#.#..", "#..#.", "#####"),
  Chessboard: rows(".#.#.", "#.#.#", ".#.#.", "#.#.#", ".#.#."),
  Diamond: rows("..#..", ".#.#.", "#...#", ".#.#.", "..#.."),
  SmallDiamond: rows(".....", "..#..", ".#.#.", "..#..", "....."),
  Square: rows("#####", "#...#", "#...#", "#...#", "#####"),
  SmallSquare: rows(".....", ".###.", ".#.#.", ".###.", "....."),
  Scissors: rows("##..#", "##.#.", "..#..", "##.#.", "##..#"),
};

/** IconNames member -> label shown in the icon picker and in blocks. */
export const ICON_LABELS: Record<string, string> = {
  Heart: "heart",
  SmallHeart: "small heart",
  Yes: "yes",
  No: "no",
  Happy: "happy",
  Sad: "sad",
  Confused: "confused",
  Angry: "angry",
  Asleep: "asleep",
  Surprised: "surprised",
  Silly: "silly",
  Fabulous: "fabulous",
  Meh: "meh",
  TShirt: "t-shirt",
  Rollerskate: "roller skate",
  Duck: "duck",
  House: "house",
  Tortoise: "tortoise",
  Butterfly: "butterfly",
  StickFigure: "stick figure",
  Ghost: "ghost",
  Sword: "sword",
  Giraffe: "giraffe",
  Skull: "skull",
  Umbrella: "umbrella",
  Snake: "snake",
  Rabbit: "rabbit",
  Cow: "cow",
  QuarterNote: "quarter note",
  EigthNote: "eighth note",
  Pitchfork: "pitchfork",
  Target: "target",
  Triangle: "triangle",
  LeftTriangle: "left triangle",
  Chessboard: "chess board",
  Diamond: "diamond",
  SmallDiamond: "small diamond",
  Square: "square",
  SmallSquare: "small square",
  Scissors: "scissors",
};

/* ------------------------------------------------------------------ */
/* Arrows                                                              */
/* ------------------------------------------------------------------ */

/** ArrowNames members in enum order (the enum value of a member is its index here). */
export const ARROW_NAMES: readonly string[] = [
  "North", "NorthEast", "East", "SouthEast", "South", "SouthWest", "West", "NorthWest",
];

/** ArrowNames member -> 25-char pattern. */
export const ARROWS: Record<string, string> = {
  North: rows("..#..", ".###.", "#.#.#", "..#..", "..#.."),
  NorthEast: rows("..###", "...##", "..#.#", ".#...", "#...."),
  East: rows("..#..", "...#.", "#####", "...#.", "..#.."),
  SouthEast: rows("#....", ".#...", "..#.#", "...##", "..###"),
  South: rows("..#..", "..#..", "#.#.#", ".###.", "..#.."),
  SouthWest: rows("....#", "...#.", "#.#..", "##...", "###.."),
  West: rows("..#..", ".#...", "#####", ".#...", "..#.."),
  NorthWest: rows("###..", "##...", "#.#..", "...#.", "....#"),
};

/** ArrowNames member -> label shown in dropdowns. */
export const ARROW_LABELS: Record<string, string> = {
  North: "North",
  NorthEast: "North East",
  East: "East",
  SouthEast: "South East",
  South: "South",
  SouthWest: "South West",
  West: "West",
  NorthWest: "North West",
};

/* ------------------------------------------------------------------ */
/* Notes                                                               */
/* ------------------------------------------------------------------ */

export interface NoteInfo {
  /** Note enum member, e.g. "C", "CSharp", "C3", "Bb5". */
  name: string;
  /** Picker label, e.g. "Middle C", "Low F#", "High Bb". */
  label: string;
  /** Frequency in Hz (rounded like the Note enum). */
  freq: number;
}

/** Pitch classes in chromatic order: enum suffix and label. */
const PITCHES: readonly { member: string; label: string }[] = [
  { member: "C", label: "C" },
  { member: "CSharp", label: "C#" },
  { member: "D", label: "D" },
  { member: "Eb", label: "Eb" },
  { member: "E", label: "E" },
  { member: "F", label: "F" },
  { member: "FSharp", label: "F#" },
  { member: "G", label: "G" },
  { member: "GSharp", label: "G#" },
  { member: "A", label: "A" },
  { member: "Bb", label: "Bb" },
  { member: "B", label: "B" },
];

/** Frequency of a piano key, where key 46 is A4 (440 Hz) and key 40 is middle C. */
function keyFrequency(octave: number, semitone: number): number {
  const key = semitone + 1 + 12 * (octave - 1);
  return Math.round(440 * Math.pow(2, (key - 46) / 12));
}

function buildNotes(): NoteInfo[] {
  const out: NoteInfo[] = [];
  const octaves: { octave: number; suffix: string; prefix: string }[] = [
    { octave: 3, suffix: "3", prefix: "Low" },
    { octave: 4, suffix: "", prefix: "Middle" },
    { octave: 5, suffix: "5", prefix: "High" },
  ];
  for (const o of octaves) {
    PITCHES.forEach((p, i) => {
      out.push({ name: p.member + o.suffix, label: `${o.prefix} ${p.label}`, freq: keyFrequency(o.octave, i) });
    });
  }
  return out;
}

/** Note enum members C3..B5 including sharps/flats, low to high. Middle octave members have no suffix ("C" = Middle C = 262). */
export const NOTES: NoteInfo[] = buildNotes();

/** Frequency (Hz) -> note info. */
export const NOTE_BY_FREQ: Record<number, NoteInfo> = Object.fromEntries(NOTES.map((n) => [n.freq, n]));

/**
 * Runtime Note enum: every member name -> frequency. Includes octave-4 aliases ("C4", "CSharp4", ...)
 * next to the plain middle-octave names, like the editor's Note enum.
 */
export const NOTE_ENUM: Record<string, number> = (() => {
  const e: Record<string, number> = {};
  for (const n of NOTES) e[n.name] = n.freq;
  PITCHES.forEach((p, i) => {
    e[p.member + "4"] = keyFrequency(4, i);
  });
  return e;
})();

/** Frequency of a Note enum member ("C", "Note.C", "CSharp5", "C4"); 0 when unknown. */
export function noteFreq(name: string): number {
  const key = name.startsWith("Note.") ? name.slice(5) : name;
  return NOTE_ENUM[key] ?? 0;
}

/** Label for a frequency: the note label when it is a Note value, otherwise "<freq> Hz". */
export function noteLabel(freq: number): string {
  const n = NOTE_BY_FREQ[Math.round(freq)];
  return n ? n.label : `${freq} Hz`;
}

/* ------------------------------------------------------------------ */
/* Beats                                                               */
/* ------------------------------------------------------------------ */

/** BeatFraction members with their fraction labels. */
export const BEATS: { name: string; label: string }[] = [
  { name: "Whole", label: "1" },
  { name: "Half", label: "1/2" },
  { name: "Quarter", label: "1/4" },
  { name: "Eighth", label: "1/8" },
  { name: "Sixteenth", label: "1/16" },
  { name: "Double", label: "2" },
  { name: "Breve", label: "4" },
];

/** BeatFraction enum values. */
export const BEAT_FRACTION_ENUM: Record<string, number> = {
  Whole: 1,
  Half: 2,
  Quarter: 4,
  Eighth: 8,
  Sixteenth: 16,
  Double: 32,
  Breve: 64,
};

/* ------------------------------------------------------------------ */
/* Melodies                                                            */
/* ------------------------------------------------------------------ */

/** Melodies members in enum order (the enum value of a member is its index here). */
export const MELODY_NAMES: readonly string[] = [
  "Dadadadum", "Entertainer", "Prelude", "Ode", "Nyan", "Ringtone", "Funk", "Blues", "Birthday", "Wedding",
  "Funeral", "Punchline", "Baddy", "Chase", "BaDing", "Wawawawaa", "JumpUp", "JumpDown", "PowerUp", "PowerDown",
];

/**
 * Melodies member -> micro:bit melody notation: space separated NOTE[#|b][octave][:ticks],
 * R for a rest; octave and ticks carry over to the following notes; 4 ticks = 1 beat.
 */
export const MELODIES: Record<string, string> = {
  Dadadadum: "r4:2 g:2 g g eb:8 r:2 f:2 f f d:8",
  Entertainer: "d4:1 d# e c5:2 e4:1 c5:2 e4:1 c5:3 c:1 d d# e c d e:2 b4:1 d5:2 c:4",
  Prelude:
    "c4:1 e g c5 e g4 c5 e c4 e g c5 e g4 c5 e c4 d a d5 f a4 d5 f c4 d a d5 f a4 d5 f " +
    "b3 d4 g d5 f g4 d5 f b3 d4 g d5 f g4 d5 f c4 e g c5 e g4 c5 e c4 e g c5 e g4 c5 e",
  Ode: "e4 e f g g f e d c c d e e:6 d:2 d:8 e:4 e f g g f e d c c d e d:6 c:2 c:8",
  Nyan:
    "e5:2 f# b4:1 c#5:2 a4:1 c5:1 b4 a:2 a b c5 c5:1 b4 a b c#5 e f# c# e a4 b a b c#5:2 " +
    "e f#:1 c# e a4 c#5 b4 c5 c# c b4 a b c5:2 a4:1 b c#5 e a4 c5 b4 a b:2 a b",
  Ringtone: "c4:1 d e:2 g d:1 e f:2 a e:1 f g:2 b c5:4",
  Funk: "c2:2 c d# c:1 f:2 c:1 f:2 f# g c c g c:1 f#:2 c:1 f:2 f# f d#",
  Blues:
    "c2:2 e g a a# a g e c2:2 e g a a# a g e f a c3 d d# d c a2 c2:2 e g a a# a g e " +
    "g b d3 f f2 a c3 d# c2:2 e g e g f e d",
  Birthday: "c4:3 c:1 d:4 c:4 f e:8 c:3 c:1 d:4 c:4 g f:8 c:3 c:1 c5:4 a4 f e d a#:3 a#:1 a:4 f g f:8",
  Wedding: "c4:4 f:3 f:1 f:8 c:4 g:3 e:1 f:8 c:4 f:3 a:1 c5:4 a4:3 f:1 f:4 e:3 f:1 g:8",
  Funeral: "c3:4 c:3 c:1 c:4 d#:3 d:1 d:3 c:1 c:3 b2:1 c3:4",
  Punchline: "c4:3 g3:1 f# g g#:3 g r b c4",
  Baddy: "c3:3 r d:2 d# r c r f#:8",
  Chase: "a4:1 b c5 b4 a:2 r a:1 b c5 b4 a:2 r a:2 e5 d# e f e d# e b4:1 c5 d c b4 d5:2 r",
  BaDing: "b5:1 e6:3",
  Wawawawaa: "e3:3 r:1 d#:3 r:1 d:4 r:1 c#:8",
  JumpUp: "c5:1 d e f g",
  JumpDown: "g5:1 f e d c",
  PowerUp: "g4:1 c5 e g:2 e:1 g:3",
  PowerDown: "g5:1 d# c g4:2 b:1 c5:3",
};

/** Melodies member -> label shown in the melody dropdown. */
export const MELODY_LABELS: Record<string, string> = {
  Dadadadum: "dadadum",
  Entertainer: "entertainer",
  Prelude: "prelude",
  Ode: "ode",
  Nyan: "nyan",
  Ringtone: "ringtone",
  Funk: "funk",
  Blues: "blues",
  Birthday: "birthday",
  Wedding: "wedding",
  Funeral: "funeral",
  Punchline: "punchline",
  Baddy: "baddy",
  Chase: "chase",
  BaDing: "ba ding",
  Wawawawaa: "wawawawaa",
  JumpUp: "jump up",
  JumpDown: "jump down",
  PowerUp: "power up",
  PowerDown: "power down",
};

/* ------------------------------------------------------------------ */
/* Sounds and gestures                                                 */
/* ------------------------------------------------------------------ */

/** soundExpression members (micro:bit V2 built-in sounds). */
export const SOUNDS: string[] = [
  "giggle", "happy", "hello", "mysterious", "sad", "slide", "soaring", "spring", "twinkle", "yawn",
];

/** Gesture enum members with their block labels. */
export const GESTURES: { name: string; label: string }[] = [
  { name: "Shake", label: "shake" },
  { name: "LogoUp", label: "logo up" },
  { name: "LogoDown", label: "logo down" },
  { name: "ScreenUp", label: "screen up" },
  { name: "ScreenDown", label: "screen down" },
  { name: "TiltLeft", label: "tilt left" },
  { name: "TiltRight", label: "tilt right" },
  { name: "FreeFall", label: "free fall" },
  { name: "ThreeG", label: "3g" },
  { name: "SixG", label: "6g" },
  { name: "EightG", label: "8g" },
];

/** Gesture enum values (accelerometer event ids). */
export const GESTURE_ENUM: Record<string, number> = {
  Shake: 11,
  LogoUp: 1,
  LogoDown: 2,
  ScreenUp: 5,
  ScreenDown: 6,
  TiltLeft: 3,
  TiltRight: 4,
  FreeFall: 7,
  ThreeG: 8,
  SixG: 9,
  EightG: 10,
};
