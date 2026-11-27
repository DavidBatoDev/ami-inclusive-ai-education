import {
  pilotSessionSchema,
  pilotTaskDraftSchema,
  type PilotSession,
  type PageObservation,
} from "./vendor/contracts";

export interface PendingTask {
  idempotency_key: string;
  message: string;
  observation: PageObservation;
}
export interface PilotSaved {
  session: PilotSession;
  executionId: string | null;
  consumed: string[];
  open: boolean;
  pending?: PendingTask;
}

/** Session-storage scope includes backend, deployment and host origin; no cross-customer resume. */
export class PilotState {
  private readonly key: string;
  constructor(
    private readonly storage: Pick<Storage, "getItem" | "setItem" | "removeItem"> | null,
    apiOrigin: string,
    publicId: string,
    origin: string,
    identity?: string,
  ) {
    // A different signed user on the same browser never resumes another user's session.
    this.key = `ami.pilot:${apiOrigin}:${publicId}:${origin}${identity ? `:${identity.slice(0, 16)}` : ""}`;
  }
  read(): PilotSaved | null {
    try {
      const raw = this.storage?.getItem(this.key);
      if (!raw) return null;
      const value: unknown = JSON.parse(raw);
      if (!value || typeof value !== "object" || !("session" in value)) return null;
      const session = pilotSessionSchema.parse(value.session);
      if (Date.parse(session.expires_at) <= Date.now()) {
        this.clear();
        return null;
      }
      const candidate = value as Record<string, unknown>;
      if (candidate.executionId !== null && typeof candidate.executionId !== "string") return null;
      if (
        !Array.isArray(candidate.consumed) ||
        !candidate.consumed.every((id) => typeof id === "string")
      )
        return null;
      return {
        session,
        executionId: candidate.executionId as string | null,
        consumed: candidate.consumed.slice(-200),
        open: candidate.open === true,
        ...(candidate.pending ? { pending: pilotTaskDraftSchema.parse(candidate.pending) } : {}),
      };
    } catch {
      return null;
    }
  }
  save(value: PilotSaved): boolean {
    try {
      if (!this.storage) return false;
      this.storage.setItem(
        this.key,
        JSON.stringify({ ...value, consumed: value.consumed.slice(-200) }),
      );
      return true;
    } catch {
      return false;
    }
  }
  clear(): void {
    try {
      this.storage?.removeItem(this.key);
    } catch {
      /* optional storage */
    }
  }
}
