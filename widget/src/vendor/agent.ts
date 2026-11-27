/**
 * Protocol types shared with the widget Edge Function.
 * The widget never parses these frames, so they are plain types (no zod at runtime). They are the
 * `z.infer` shapes of surfaceInfoSchema, surfaceContentSchema, targetInfoSchema and the
 * `surface.call` / `surface.result` / `point` messages, written out by hand.
 */
export interface SurfaceInfo {
  kind: "desktop" | "web";
  url?: string;
  title?: string;
  app?: string;
}

export type SurfaceContent =
  | { type: "text"; text: string }
  | { type: "image"; media_type: "image/png" | "image/jpeg"; data: string };

/** What is under the pointer, read deterministically by the surface rather than told by the model. */
export interface TargetInfo {
  label: string;
  role: string;
  is_password: boolean;
}

export interface SurfaceCall {
  type: "surface.call";
  call_id: string;
  name: string;
  input: Record<string, unknown>;
  /** Abort without acting unless the target still reads this label: the screen changed. */
  guard_label?: string;
}

export interface SurfaceResult {
  type: "surface.result";
  call_id: string;
  ok: boolean;
  content: SurfaceContent[];
  error?: string;
  target?: TargetInfo;
}

export type PointTarget = { kind: "coordinate"; x: number; y: number } | { kind: "ref"; ref: string };

export interface PointMessage {
  type: "point";
  target: PointTarget;
  label: string;
  instruction: string;
}

/** A place the agent can work. The desktop app and the website embed each implement this. */
export interface Surface {
  info(): SurfaceInfo | Promise<SurfaceInfo>;
  /** Carries out one call. Failures are returned as `ok: false`, never thrown. */
  execute(call: SurfaceCall): Promise<SurfaceResult>;
  showPoint?(point: PointMessage): void;
  clearPoint?(): void;
}
