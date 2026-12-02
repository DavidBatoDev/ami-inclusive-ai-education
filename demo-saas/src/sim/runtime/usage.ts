/** Which sensors / peripherals a program uses, so the simulator shows the matching controls. */
import { simple } from "acorn-walk";
import type { Node as AcornNode } from "acorn";
import type { SensorUsage } from "./types";
import { parseProgram, type AstNode } from "./compile";

const ORIENTATION_GESTURES = new Set(["LogoUp", "LogoDown", "ScreenUp", "ScreenDown", "TiltLeft", "TiltRight"]);

function emptyUsage(): SensorUsage {
  return {
    buttons: false,
    shake: false,
    gestures: false,
    lightLevel: false,
    temperature: false,
    compass: false,
    acceleration: false,
    soundLevel: false,
    pins: false,
    logo: false,
    radio: false,
    serial: false,
    music: false,
  };
}

/** Collects "object.member" references (e.g. "input.lightLevel", "Gesture.Shake"). */
function memberRefs(ts: string): Set<string> {
  const refs = new Set<string>();
  const parsed = parseProgram(ts);
  if (parsed.ok) {
    simple(parsed.ast as unknown as AcornNode, {
      MemberExpression(node) {
        const n = node as unknown as AstNode;
        const obj = n.object as AstNode;
        const prop = n.property as AstNode;
        if (obj.type === "Identifier" && !n.computed && prop.type === "Identifier") {
          refs.add(`${String(obj.name)}.${String(prop.name)}`);
        }
      },
    });
    return refs;
  }
  const re = /\b([A-Za-z_$][\w$]*)\s*\.\s*([A-Za-z_$][\w$]*)/g;
  for (let m = re.exec(ts); m; m = re.exec(ts)) refs.add(`${m[1]}.${m[2]}`);
  return refs;
}

export function analyzeUsage(ts: string): SensorUsage {
  const u = emptyUsage();
  let refs: Set<string>;
  try {
    refs = memberRefs(ts);
  } catch {
    return u;
  }
  const namespaces = new Set<string>();
  for (const r of refs) namespaces.add(r.slice(0, r.indexOf(".")));
  const has = (...names: string[]) => names.some((n) => refs.has(n));

  u.buttons = has("input.onButtonPressed", "input.buttonIsPressed") || namespaces.has("Button");
  u.shake = refs.has("Gesture.Shake");
  u.gestures = has("input.onGesture", "input.isGesture") || namespaces.has("Gesture");
  u.lightLevel = has("input.lightLevel");
  u.temperature = has("input.temperature");
  u.compass = has("input.compassHeading", "input.magneticForce", "input.calibrateCompass");
  u.acceleration =
    has("input.acceleration", "input.rotation", "input.setAccelerometerRange") ||
    [...refs].some((r) => r.startsWith("Gesture.") && ORIENTATION_GESTURES.has(r.slice(8)));
  u.soundLevel = has("input.soundLevel", "input.onSound", "input.setSoundThreshold");
  u.pins =
    has("input.onPinPressed", "input.onPinReleased", "input.pinIsPressed") ||
    namespaces.has("pins") ||
    namespaces.has("TouchPin");
  u.logo = has("input.onLogoEvent", "input.logoIsPressed");
  u.radio = namespaces.has("radio");
  u.serial = namespaces.has("serial") || has("console.log", "led.plotBarGraph");
  u.music = namespaces.has("music") || namespaces.has("soundExpression") || has("pins.analogPitch");
  return u;
}
