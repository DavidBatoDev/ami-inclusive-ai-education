/** Music category (#e63022). */
import type { CategoryId, ShadowSpec } from "../../contracts";
import { MELODIES, SOUNDS } from "../../shared/microbit";
import {
  type CatalogBlockSpec,
  type DropdownOptions,
  camelToWords,
  customField,
  def,
  dropdown,
  eventJson,
  input,
  num,
  reporterJson,
  slider,
  statementJson,
} from "./helpers";

const C: CategoryId = "music";
const MELODY = "Melody";
const TONE = "Tone";
const VOLUME = "Volume";
const TEMPO = "Tempo";
const MELODY_ADVANCED = "Melody Advanced";
const V2 = "micro:bit (V2)";

/** Middle C, the default note of every note picker. */
const MIDDLE_C = "262";
/** An empty 8-step melody (all rests), as shown in the flyout's melody editor. */
const EMPTY_MELODY = "- - - - - - - -";

const PLAYBACK_MODES: DropdownOptions = [
  ["until done", "music.PlaybackMode.UntilDone"],
  ["in background", "music.PlaybackMode.InBackground"],
  ["looping in background", "music.PlaybackMode.LoopingInBackground"],
];

function melodyLabel(member: string): string {
  return member === "Dadadadum" ? "dadadum" : camelToWords(member);
}

const MELODY_OPTIONS: DropdownOptions = Object.keys(MELODIES).map((m) => [melodyLabel(m), `Melodies.${m}`]);
const SOUND_OPTIONS: DropdownOptions = SOUNDS.map((s) => [s, `soundExpression.${s}`]);

const note = (): ShadowSpec => ({ type: "music_note", fields: { NOTE: MIDDLE_C } });
const beat = (): ShadowSpec => ({ type: "music_beat", fields: { BEAT: "BeatFraction.Whole" } });

/** "play [playable] [mode]": one block type, listed four times with different playables. */
const PLAY_JSON = statementJson("play %1 %2", [input("TO_PLAY", "Playable"), dropdown("PLAYBACK_MODE", PLAYBACK_MODES)]);

export const MUSIC_BLOCKS: CatalogBlockSpec[] = [
  def({
    type: "music_play",
    category: C,
    group: MELODY,
    json: PLAY_JSON,
    shadows: { TO_PLAY: { type: "music_string_playable", fields: { MELODY: EMPTY_MELODY }, inputs: { TEMPO: num(120) } } },
    fields: { PLAYBACK_MODE: "music.PlaybackMode.UntilDone" },
    ts: "music.play($TO_PLAY, $PLAYBACK_MODE)",
    py: "music.play($TO_PLAY, $PLAYBACK_MODE)",
    description: "Play a melody from the melody editor at the given tempo.",
    snippet: "play melody mode",
  }),
  def({
    type: "music_play",
    category: C,
    group: TONE,
    json: PLAY_JSON,
    shadows: { TO_PLAY: { type: "music_tone_playable", inputs: { NOTE: note(), DURATION: beat() } } },
    fields: { PLAYBACK_MODE: "music.PlaybackMode.UntilDone" },
    ts: "music.play($TO_PLAY, $PLAYBACK_MODE)",
    py: "music.play($TO_PLAY, $PLAYBACK_MODE)",
    description: "Play a tone through pin P0 and the speaker for the given duration.",
    snippet: "play tone mode",
  }),
  def({
    type: "music_ring_tone",
    category: C,
    group: TONE,
    json: statementJson("ring tone (Hz) %1", [input("NOTE", "Number")]),
    shadows: { NOTE: note() },
    ts: "music.ringTone($NOTE)",
    py: "music.ring_tone($NOTE)",
    description: "Plays a tone through pin P0 and the speaker until a new tone is played or the sound is stopped.",
    snippet: "ring tone frequency",
  }),
  def({
    type: "music_rest",
    category: C,
    group: TONE,
    json: statementJson("rest for %1", [input("DURATION", "Number")]),
    shadows: { DURATION: beat() },
    ts: "music.rest($DURATION)",
    py: "music.rest($DURATION)",
    description: "Rests (plays nothing) for a specified time through pin P0.",
    snippet: "rest ms",
  }),
  def({
    type: "music_note",
    category: C,
    group: TONE,
    json: reporterJson("%1", [customField("field_note", "NOTE", MIDDLE_C)], "Number"),
    ts: "$NOTE",
    py: "$NOTE",
    order: "ATOMIC",
    description: "Get the frequency of a note.",
    snippet: "note frequency",
    code: MIDDLE_C,
  }),
  def({
    type: "music_set_volume",
    category: C,
    group: VOLUME,
    json: statementJson("set volume %1", [input("VOLUME", "Number")]),
    shadows: { VOLUME: slider(127, "0..255") },
    ts: "music.setVolume($VOLUME)",
    py: "music.set_volume($VOLUME)",
    description: "Set the default output volume of the sound synthesizer.",
    snippet: "set volume volume",
  }),
  def({
    type: "music_volume",
    category: C,
    group: VOLUME,
    json: reporterJson("volume", [], "Number"),
    ts: "music.volume()",
    py: "music.volume()",
    description: "Returns the current output volume of the sound synthesizer.",
    snippet: "volume",
  }),
  def({
    type: "music_stop_all_sounds",
    category: C,
    group: VOLUME,
    json: statementJson("stop all sounds"),
    ts: "music.stopAllSounds()",
    py: "music.stop_all_sounds()",
    description: "Stops all sounds from playing.",
    snippet: "stop all sounds",
  }),
  def({
    type: "music_change_tempo_by",
    category: C,
    group: TEMPO,
    json: statementJson("change tempo by (bpm) %1", [input("BPM", "Number")]),
    shadows: { BPM: num(20) },
    ts: "music.changeTempoBy($BPM)",
    py: "music.change_tempo_by($BPM)",
    description: "Change the tempo by the specified amount",
    snippet: "change tempo by bpm",
  }),
  def({
    type: "music_set_tempo",
    category: C,
    group: TEMPO,
    json: statementJson("set tempo to (bpm) %1", [input("BPM", "Number")]),
    shadows: { BPM: num(120) },
    ts: "music.setTempo($BPM)",
    py: "music.set_tempo($BPM)",
    description: "Sets the tempo to the specified amount",
    snippet: "set tempo bpm",
  }),
  def({
    type: "music_beat",
    category: C,
    group: TEMPO,
    json: reporterJson("%1 beat", [customField("field_beat", "BEAT", "BeatFraction.Whole")], "Number"),
    ts: "music.beat($BEAT)",
    py: "music.beat($BEAT)",
    description: "Returns the duration of a beat in milli-seconds",
    snippet: "beat fraction",
  }),
  def({
    type: "music_tempo",
    category: C,
    group: TEMPO,
    json: reporterJson("tempo (bpm)", [], "Number"),
    ts: "music.tempo()",
    py: "music.tempo()",
    description: "Returns the tempo in beats per minute. Tempo is the speed (bpm = beats per minute) at which notes play. The larger the tempo value, the faster the notes will play.",
    snippet: "tempo",
  }),
  def({
    type: "music_play",
    category: C,
    group: MELODY_ADVANCED,
    json: PLAY_JSON,
    shadows: { TO_PLAY: { type: "music_builtin_melody_playable", fields: { MELODY: "Melodies.Dadadadum" } } },
    fields: { PLAYBACK_MODE: "music.PlaybackMode.InBackground" },
    ts: "music.play($TO_PLAY, $PLAYBACK_MODE)",
    py: "music.play($TO_PLAY, $PLAYBACK_MODE)",
    description: "Play one of the built-in melodies.",
    snippet: "play builtInMelody mode",
  }),
  def({
    type: "music_stop_melody",
    category: C,
    group: MELODY_ADVANCED,
    json: statementJson("stop melody %1", [
      dropdown("OPTIONS", [
        ["all", "MelodyStopOptions.All"],
        ["foreground", "MelodyStopOptions.Foreground"],
        ["background", "MelodyStopOptions.Background"],
      ]),
    ]),
    ts: "music.stopMelody($OPTIONS)",
    py: "music.stop_melody($OPTIONS)",
    description: "Stops the melodies",
    snippet: "stop melody options",
  }),
  /*
   * py custom: handler name = "on_" + snake-case member (melody_note_played, background_melody_ended ...):
   *   def on_melody_note_played():
   *       <HANDLER>
   *   music.on_event(MusicEvent.MELODY_NOTE_PLAYED, on_melody_note_played)
   */
  def({
    type: "music_on_event",
    category: C,
    group: MELODY_ADVANCED,
    json: eventJson("music on %1", [
      dropdown("VALUE", [
        ["melody note played", "MusicEvent.MelodyNotePlayed"],
        ["melody started", "MusicEvent.MelodyStarted"],
        ["melody ended", "MusicEvent.MelodyEnded"],
        ["melody repeated", "MusicEvent.MelodyRepeated"],
        ["background melody note played", "MusicEvent.BackgroundMelodyNotePlayed"],
        ["background melody started", "MusicEvent.BackgroundMelodyStarted"],
        ["background melody ended", "MusicEvent.BackgroundMelodyEnded"],
        ["background melody repeated", "MusicEvent.BackgroundMelodyRepeated"],
        ["background melody paused", "MusicEvent.BackgroundMelodyPaused"],
        ["background melody resumed", "MusicEvent.BackgroundMelodyResumed"],
      ]),
    ]),
    ts: "music.onEvent($VALUE, function () {\n$HANDLER\n})",
    py: "custom",
    description: "Registers code to run on various melody events",
    snippet: "on event value",
    topLevel: true,
  }),
  def({
    type: "music_play",
    category: C,
    group: V2,
    json: PLAY_JSON,
    shadows: { TO_PLAY: { type: "music_sound_effect_playable", fields: { SOUND: "soundExpression.giggle" } } },
    fields: { PLAYBACK_MODE: "music.PlaybackMode.UntilDone" },
    ts: "music.play($TO_PLAY, $PLAYBACK_MODE)",
    py: "music.play($TO_PLAY, $PLAYBACK_MODE)",
    description: "Play a sound effect from the built-in sound library.",
    snippet: "play sound mode",
  }),
  def({
    type: "music_is_sound_playing",
    category: C,
    group: V2,
    json: reporterJson("sound is playing", [], "Boolean"),
    ts: "music.isSoundPlaying()",
    py: "music.is_sound_playing()",
    description: "Returns true if any sound is currently playing on the speaker or pin P0.",
    snippet: "is sound playing",
  }),
  def({
    type: "music_set_built_in_speaker_enabled",
    category: C,
    group: V2,
    json: statementJson("set built-in speaker %1", [
      dropdown("ENABLED", [
        ["ON", "true"],
        ["OFF", "false"],
      ]),
    ]),
    fields: { ENABLED: "false" },
    ts: "music.setBuiltInSpeakerEnabled($ENABLED)",
    py: "music.set_built_in_speaker_enabled($ENABLED)",
    description: "Turn the built-in speaker on or off. Disabling the speaker resets the sound pin to the default of P0.",
    snippet: "set built in speaker enabled enabled",
  }),

  /* ---------------- hidden helpers: the playables plugged into "play" ---------------- */

  /*
   * custom: the melody is a quoted string followed by a space, then the tempo:
   *   TS: music.stringPlayable("C D E F G A B C5 ", 120)
   *   Py: music.string_playable("C D E F G A B C5 ", 120)
   * The empty flyout melody is "- - - - - - - -" -> music.stringPlayable("- - - - - - - - ", 120).
   */
  def({
    type: "music_string_playable",
    category: C,
    json: reporterJson(
      "melody %1 at tempo %2 (bpm)",
      [customField("field_melody", "MELODY", EMPTY_MELODY), input("TEMPO", "Number")],
      "Playable",
    ),
    ts: "custom",
    py: "custom",
    description: "Create a melody from a list of notes played at a tempo.",
    hidden: true,
    code: `music.stringPlayable("${EMPTY_MELODY} ", 120)`,
  }),
  def({
    type: "music_tone_playable",
    category: C,
    json: reporterJson("tone %1 for %2", [input("NOTE", "Number"), input("DURATION", "Number")], "Playable"),
    ts: "music.tonePlayable($NOTE, $DURATION)",
    py: "music.tone_playable($NOTE, $DURATION)",
    description: "Create a tone of a given frequency and duration.",
    hidden: true,
  }),
  def({
    type: "music_builtin_melody_playable",
    category: C,
    json: reporterJson("%1", [dropdown("MELODY", MELODY_OPTIONS)], "Playable"),
    ts: "music.builtInPlayableMelody($MELODY)",
    py: "music.built_in_playable_melody($MELODY)",
    description: "One of the built-in melodies.",
    hidden: true,
  }),
  def({
    type: "music_sound_effect_playable",
    category: C,
    json: reporterJson("sound %1", [dropdown("SOUND", SOUND_OPTIONS)], "Playable"),
    ts: "music.builtinPlayableSoundEffect($SOUND)",
    py: "music.builtin_playable_sound_effect($SOUND)",
    description: "One of the built-in sound effects.",
    hidden: true,
  }),
];
