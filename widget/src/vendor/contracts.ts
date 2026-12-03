import { z } from "zod";

/**
 * Protocol types shared with the widget Edge Function.
 * the widget speaks. The Ami `widget` edge function must accept and return exactly these shapes.
 * Keep field names, limits and enums in sync with the server; do not edit them here alone.
 */
const id = z.string().min(1).max(128);
const date = z.string();
export const knowledgeCategorySchema = z.enum(["domain", "interface", "procedural"]);
export const knowledgeCitationSchema = z.object({
  document_id: id,
  version_id: id,
  chunk_id: id,
  title: z.string(),
  url: z.string().nullable(),
  location: z.string(),
  quote: z.string(),
  category: knowledgeCategorySchema,
  score: z.number(),
});
export const pageObservationSchema = z.object({
  url: z.url().max(2000),
  title: z.string().max(500),
  text: z.string().max(50_000),
  revision: z.string().min(1).max(100),
  targets: z
    .array(
      z.object({
        ref: z.string().min(1).max(32),
        label: z.string().max(500),
        role: z.string().max(64),
        value: z.string().max(5000).optional(),
        // Structural hints for the server's risk tiers; they can only raise a tier.
        tag: z.string().max(20).optional(),
        type: z.string().max(30).optional(),
        in_form: z.boolean().optional(),
        in_list: z.boolean().optional(),
        // A search or method="get" form: submitting it only filters what is shown.
        in_search: z.boolean().optional(),
        href_path: z.string().max(500).optional(),
        hint: z.string().max(120).optional(),
        // ARIA state the planner reads, e.g. "expanded, current" or "value 50" (a slider).
        state: z.string().max(120).optional(),
      }),
    )
    .max(200),
});
export const pilotVerificationSchema = z.object({
  kind: z.enum(["text_present", "value_equals", "url_equals"]),
  value: z.string(),
  target_ref: z.string().nullable().optional(),
});
export const pilotCommandSchema = z.object({
  id,
  name: z.string(),
  input: z.record(z.string(), z.unknown()),
  guard_label: z.string().nullable().optional(),
  kind: z.enum(["read", "action", "point", "handoff"]),
  verification: pilotVerificationSchema.nullable().optional(),
  risk_class: z.enum(["safe", "consequential", "critical"]).nullable().optional(),
});
export const pilotStepSchema = z.object({
  id,
  name: z.string(),
  kind: z.string(),
  status: z.string(),
  risk_class: z.string().nullable().optional(),
  guard_label: z.string().nullable().optional(),
  verified: z.boolean(),
});
export const pilotApprovalSchema = z.object({
  id,
  action_digest: z.string(),
  description: z.string(),
  expires_at: date,
  status: z.string(),
  decided_by: z.enum(["visitor", "policy"]).nullable().optional(),
});
export const pilotEventSchema = z.object({
  id: z.union([id, z.number().int()]),
  type: z.string(),
  message: z.string(),
  created_at: date,
});
/**
 * Guide protocol this widget speaks, sent with task, observe and replan requests. 2 = chunked plans
 * (continues + the "continue" replan) with drag and observe steps. Servers that don't know it plan
 * whole paths of click/type steps, which this widget still walks.
 */
export const GUIDE_VERSION = 2;
export const guideTargetSchema = z.object({
  label: z.string().min(1).max(200),
  role: z.string().max(32).optional(),
  near: z.string().max(120).optional(),
});
/**
 * What the visitor does at a step. Absent: "type" when the step has a value, else "click". "edit"
 * changes several parts of one control (draw on a grid, set options) and completes when they pause.
 */
export const guideActionSchema = z.enum(["click", "edit", "type", "choose", "drag", "observe"]);
// New optional fields fall back to "absent" on unexpected values instead of failing the response.
export const guideStepSchema = z.object({
  ref: z.string().max(100).optional(),
  action: guideActionSchema.optional().catch(undefined),
  target: guideTargetSchema,
  /** Where a drag step's item goes (required by the server when action is "drag"). */
  drop: guideTargetSchema.optional().catch(undefined),
  say: z.string().max(200),
  /** One short reason shown under the instruction. */
  why: z.string().max(160).optional().catch(undefined),
  value: z.string().max(500).optional(),
});
/** Guide mode: the answer plus pointing steps, walked on the page without further model calls. */
export const guidePlanSchema = z.object({
  message: z.string(),
  steps: z.array(guideStepSchema).max(12),
  version: z.number().int(),
  index: z.number().int(),
  /** The task goes on after these steps: the widget asks for the next chunk ("continue" replan). */
  continues: z.boolean().optional().catch(undefined),
  /** Last chunk only: shown when the visitor finishes; message then just introduces the chunk. */
  recap: z.string().optional().catch(undefined),
});
/** Why the widget asks for a new guide plan: a target is missing, or the chunk is done. */
export type GuideReplanReason = "not_found" | "continue" | "check";
export const pilotExecutionSchema = z.object({
  id,
  status: z.enum([
    "queued",
    "planning",
    "waiting_approval",
    "awaiting_surface",
    "verifying",
    "waiting_user",
    "guiding",
    "succeeded",
    "failed",
    "cancelled",
    "needs_assistance",
    "declined",
    "handed_back",
  ]),
  summary: z.string().nullable().optional(),
  citations: z.array(knowledgeCitationSchema),
  events: z.array(pilotEventSchema),
  command: pilotCommandSchema.nullable().optional(),
  steps: z.array(pilotStepSchema).optional(),
  approval: pilotApprovalSchema.nullable().optional(),
  guide: guidePlanSchema.nullable().optional(),
  deployment_id: id.optional(),
  session_id: id.optional(),
  created_at: date.optional(),
  updated_at: date.optional(),
});
export const pilotSessionSchema = z.object({
  session_id: id,
  token: z.string().min(20),
  expires_at: date,
  mode: z.enum(["guide", "act"]),
  identity: z.enum(["anonymous", "signed"]).optional(),
});
export const pilotTaskDraftSchema = z.object({
  idempotency_key: z.string().min(1).max(80),
  message: z.string().min(1).max(8000),
  observation: pageObservationSchema,
  guide_version: z.number().int().optional(),
});
export const pilotResultDraftSchema = z.object({
  idempotency_key: z.string().min(1).max(80),
  ok: z.boolean(),
  observation: pageObservationSchema,
  error: z.string().max(1000).optional(),
});

export type KnowledgeCitation = z.infer<typeof knowledgeCitationSchema>;
export type PageObservation = z.infer<typeof pageObservationSchema>;
export type PilotExecution = z.infer<typeof pilotExecutionSchema>;
export type PilotCommand = z.infer<typeof pilotCommandSchema>;
export type PilotSession = z.infer<typeof pilotSessionSchema>;
export type PilotStep = z.infer<typeof pilotStepSchema>;
export type GuideStep = z.infer<typeof guideStepSchema>;
export type GuideTarget = z.infer<typeof guideTargetSchema>;
export type GuideAction = z.infer<typeof guideActionSchema>;
export type GuidePlan = z.infer<typeof guidePlanSchema>;
