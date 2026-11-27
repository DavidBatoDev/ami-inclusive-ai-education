import type { HTMLAttributes, ReactNode } from "react";
import { ICON_PROPS, Icon, type IconComponent } from "../../brand/icons";
import { Illustration, type IllustrationName } from "../../brand/illustrations";
import { T } from "../../brand/lexicon";
import { AmiSprite, MOMENT_POSE, type Moment } from "../../brand/mascot";
import { AmiMascot } from "../../brand/mascot/AmiMascot";
import { Button } from "./Button";
import { cn } from "./cn";

export interface EmptyStateAction {
  label: string;
  onClick?: () => void;
  icon?: IconComponent;
}

export interface EmptyStateProps extends Omit<HTMLAttributes<HTMLElement>, "title"> {
  /** What is missing, plain: "No documents yet." */
  title: ReactNode;
  /** Why it matters, one line. */
  body?: ReactNode;
  /** The primary action. */
  action?: EmptyStateAction;
  /** A quieter second action. */
  secondary?: EmptyStateAction;
  /** Caption under the actions. */
  caption?: ReactNode;
  /** Spot illustration (default: the mascot in Ami's moment). */
  illustration?: IllustrationName;
  /** Show the mascot when no illustration is given (default true). */
  mascot?: boolean;
  /** Ami's moment (MOMENT_POSE) when the mascot is shown. */
  moment?: Moment;
  /** compact = inside a panel; default = a full section. */
  size?: "default" | "compact";
  /** Draw the dashed frame (default true). */
  framed?: boolean;
  /** @deprecated v1: kept for compatibility; ignored. */
  scale?: number;
  /** @deprecated v1: kept for compatibility; ignored. */
  texture?: boolean;
  /** @deprecated v1: kept for compatibility; ignored. */
  halo?: boolean;
}

/**
 * Empty state (v1): centered illustration, title, one line, then the actions. Sits in a soft dashed
 * frame so it reads as "a place waiting for something", not an error.
 */
export function EmptyState({
  title,
  body,
  action,
  secondary,
  caption,
  illustration,
  mascot = true,
  moment,
  size = "default",
  framed = true,
  scale: _scale,
  texture: _texture,
  halo: _halo,
  className,
  ...rest
}: EmptyStateProps) {
  const compact = size === "compact";
  const pose = MOMENT_POSE[moment ?? (action ? "screenHelp" : "empty")];
  return (
    <section
      {...rest}
      className={cn(
        "ami-page-in flex flex-col items-center text-center",
        compact ? "gap-3 px-6 py-8" : "gap-4 px-8 py-12",
        framed && "rounded-panel border border-dashed border-border-strong bg-surface",
        className,
      )}
    >
      {illustration ? (
        <Illustration name={illustration} size={compact ? 120 : 168} float={!compact} />
      ) : mascot ? (
        <span className={compact ? undefined : "ami-float"}>
          <AmiMascot pose={pose} height={compact ? 72 : 96} label="" />
        </span>
      ) : null}
      <div className="flex max-w-md flex-col items-center gap-1">
        <h2 className={cn(compact ? "text-title" : "text-h2", "font-display text-text")}>{title}</h2>
        {body && <p className="text-body text-text-2">{body}</p>}
      </div>
      {(action || secondary) && (
        <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
          {action && (
            <Button icon={action.icon} onClick={action.onClick}>
              {action.label}
            </Button>
          )}
          {secondary && (
            <Button variant="secondary" icon={secondary.icon} onClick={secondary.onClick}>
              {secondary.label}
            </Button>
          )}
        </div>
      )}
      {caption && <p className="text-caption text-text-3">{caption}</p>}
    </section>
  );
}

export interface ErrorNoticeProps extends Omit<HTMLAttributes<HTMLDivElement>, "title"> {
  /** What happened, in danger color: "Hindi ko mabasa ang PDF na ito." */
  title: ReactNode;
  /** What to do, in text color. */
  children?: ReactNode;
  onRetry?: () => void;
  retryLabel?: string;
  /** Show Ami at 3x, posed for the moment. Never a happy Ami next to an error. */
  mascot?: boolean;
  /** "failed" (confused, default) or "offline" (holding the unplugged plug). */
  moment?: Extract<Moment, "failed" | "offline">;
}

/** Inline error block: danger-wash, radius 14, p16. Never a full-screen takeover, never "Oops". */
export function ErrorNotice({
  title,
  children,
  onRetry,
  retryLabel = T.actions.tryAgain,
  mascot,
  moment = "failed",
  className,
  ...rest
}: ErrorNoticeProps) {
  return (
    <div role="alert" {...rest} className={cn("ami-fade-in flex items-start gap-3 rounded-panel border border-danger/25 bg-danger-wash px-4 py-3", className)}>
      {mascot && (
        <AmiSprite
          pose={MOMENT_POSE[moment]}
          scale={3}
          label={T.mascot.moment(T.moments[moment])}
          className="shrink-0"
        />
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="flex items-start gap-2 text-row text-danger">
          {/* The confused ami already says "failed"; the icon only stands in when he is not shown. */}
          {!mascot && <Icon.failed {...ICON_PROPS} size={16} className="mt-0.5" />}
          <span>{title}</span>
        </p>
        {children && <div className={cn("text-label text-text-2", !mascot && "pl-6")}>{children}</div>}
        {onRetry && (
          <div className={cn("pt-2", !mascot && "pl-6")}>
            <Button variant="secondary" size="sm" icon={Icon.retry} onClick={onRetry}>
              {retryLabel}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
