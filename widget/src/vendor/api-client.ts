import { z } from "zod";
import {
  pageObservationSchema,
  pilotCommandSchema,
  pilotExecutionSchema,
  pilotResultDraftSchema,
  pilotSessionSchema,
  pilotTaskDraftSchema,
  GUIDE_VERSION,
  type GuideReplanReason,
  type PageObservation,
} from "./contracts";

/**
 * Protocol types shared with the widget Edge Function.
 * createPilotClient). Protocol logic is unchanged: same paths, methods, bodies and validation.
 */
export class SaasApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "SaasApiError";
  }
}

type Options = { baseUrl?: string; fetch?: typeof globalThis.fetch };
const segment = encodeURIComponent;
function transport(
  { baseUrl = "", fetch: fetcher = globalThis.fetch }: Options,
  token?: () => string,
) {
  return async function request<T>(
    path: string,
    schema: z.ZodType<T>,
    method = "GET",
    body?: unknown,
  ): Promise<T> {
    const multipart = body instanceof FormData;
    const response = await fetcher(`${baseUrl.replace(/\/+$/, "")}${path}`, {
      method,
      credentials: token ? "omit" : "same-origin",
      cache: "no-store",
      redirect: "error",
      headers: {
        Accept: "application/json",
        ...(token ? { Authorization: `Bearer ${token()}` } : {}),
        ...(body !== undefined && !multipart ? { "Content-Type": "application/json" } : {}),
      },
      ...(body !== undefined ? { body: multipart ? body : JSON.stringify(body) } : {}),
      signal: AbortSignal.timeout(30_000),
    });
    if (!response.ok) {
      const value: unknown = await response.json().catch(() => null);
      const detail = value && typeof value === "object" && "detail" in value ? value.detail : null;
      throw new SaasApiError(
        typeof detail === "string" ? detail : `Request failed (${response.status}).`,
        response.status,
      );
    }
    return schema.parse(response.status === 204 ? undefined : await response.json());
  };
}

/** Public identifier is not a business key. Token is scoped to one visitor session and origin. */
export function createPilotClient(options: Options & { publicId: string; token?: () => string }) {
  const path = `/api/public/v1/deployments/${segment(options.publicId)}`;
  const bootstrap = transport(options);
  const request = transport(options, options.token ?? (() => ""));
  const execution = (session: string, id: string) =>
    `${path}/sessions/${segment(session)}/executions/${segment(id)}`;
  return {
    start: (
      mode: "guide" | "act",
      consent: boolean,
      user?: { userId: string; userHash: string } | null,
    ) =>
      bootstrap(`${path}/sessions`, pilotSessionSchema, "POST", {
        mode,
        consent,
        ...(user ? { user_id: user.userId, user_hash: user.userHash } : {}),
      }),
    task: (session: string, message: string, observation: PageObservation, key: string) =>
      request(
        `${path}/sessions/${segment(session)}/tasks`,
        pilotExecutionSchema,
        "POST",
        pilotTaskDraftSchema.parse({
          message,
          observation,
          idempotency_key: key,
          guide_version: GUIDE_VERSION,
        }),
      ),
    execution: (session: string, id: string) =>
      request(`${execution(session, id)}/poll`, pilotExecutionSchema, "POST", {}),
    cancel: (session: string, id: string) =>
      request(`${execution(session, id)}/cancel`, pilotExecutionSchema, "POST"),
    observe: (session: string, id: string, observation: PageObservation) =>
      request(`${execution(session, id)}/observe`, pilotExecutionSchema, "POST", {
        observation: pageObservationSchema.parse(observation),
        guide_version: GUIDE_VERSION,
      }),
    /** Done or Skip on a hand back; the backend only observes, it never presses the control. */
    handoff: (session: string, id: string, command: string, observation: PageObservation) =>
      request(
        `${execution(session, id)}/handoff/${segment(command)}`,
        pilotExecutionSchema,
        "POST",
        { observation: pageObservationSchema.parse(observation) },
      ),
    claim: (session: string, id: string, command: string) =>
      request(
        `${execution(session, id)}/commands/${segment(command)}/claim`,
        pilotCommandSchema,
        "POST",
        {},
      ),
    result: (
      session: string,
      id: string,
      command: string,
      ok: boolean,
      observation: PageObservation,
      key: string,
      error?: string,
    ) =>
      request(
        `${execution(session, id)}/commands/${segment(command)}/result`,
        pilotExecutionSchema,
        "POST",
        pilotResultDraftSchema.parse({
          idempotency_key: key,
          ok,
          observation,
          ...(error ? { error } : {}),
        }),
      ),
    /**
     * Guide-mode progress: step_done is a cheap write; replan asks the model once for a new plan,
     * either because a target is missing ("not_found") or the chunk is done ("continue").
     */
    guideStepDone: (session: string, id: string, index: number, version: number, skipped = false) =>
      request(`${execution(session, id)}/guide`, z.object({ ok: z.boolean() }), "POST", {
        event: "step_done",
        index,
        version,
        ...(skipped ? { skipped: true } : {}),
      }),
    guideFinished: (session: string, id: string) =>
      request(`${execution(session, id)}/guide`, pilotExecutionSchema, "POST", { event: "finished" }),
    guideReplan: (
      session: string,
      id: string,
      index: number,
      version: number,
      observation: PageObservation,
      reason: GuideReplanReason = "not_found",
    ) =>
      request(`${execution(session, id)}/guide`, pilotExecutionSchema, "POST", {
        event: "replan",
        reason,
        index,
        version,
        observation: pageObservationSchema.parse(observation),
        guide_version: GUIDE_VERSION,
      }),
    decide: (
      session: string,
      id: string,
      approval: string,
      digest: string,
      decision: "approve" | "reject",
    ) =>
      request(
        `${execution(session, id)}/approvals/${segment(approval)}`,
        pilotExecutionSchema,
        "POST",
        { decision, action_digest: digest },
      ),
  };
}
