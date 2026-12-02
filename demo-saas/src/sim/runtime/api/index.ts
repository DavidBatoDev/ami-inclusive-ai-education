/** Builds the environment (namespaces, enums and globals) a program sees on one board. */
import type { BoardRuntime } from "../board";
import { GLOBAL_ENUMS } from "../enums";
import { createBasic } from "./basic";
import { createInput } from "./input";
import { createMusic } from "./music";
import { createLed } from "./led";
import { createRadio } from "./radio";
import { createControl } from "./control";
import { createGame } from "./game";
import { createImages } from "./images";
import { createPins } from "./pins";
import { createSerial } from "./serial";
import { MathEx, convertToText, randint } from "./lang";

/** Namespace objects and global functions available to programs. */
const NAMESPACE_NAMES = [
  "basic",
  "input",
  "music",
  "soundExpression",
  "led",
  "radio",
  "loops",
  "control",
  "game",
  "images",
  "pins",
  "serial",
  "console",
  "Math",
  "randint",
  "convertToText",
  "pauseUntil",
] as const;

/** Every name a program can reference that the runtime provides, in factory parameter order. */
export const ENV_NAMES: readonly string[] = [...NAMESPACE_NAMES, ...Object.keys(GLOBAL_ENUMS)];

export function buildEnv(board: BoardRuntime): Record<string, unknown> {
  const { music, soundExpression, engine } = createMusic(board);
  const { control, loops, pauseUntil } = createControl(board);
  const { serial, console } = createSerial(board);
  const env: Record<string, unknown> = {
    basic: createBasic(board),
    input: createInput(board),
    music,
    soundExpression,
    led: createLed(board),
    radio: createRadio(board),
    loops,
    control,
    game: createGame(board),
    images: createImages(board),
    pins: createPins(board, engine),
    serial,
    console,
    Math: MathEx,
    randint,
    convertToText,
    pauseUntil,
    ...GLOBAL_ENUMS,
  };
  return env;
}
