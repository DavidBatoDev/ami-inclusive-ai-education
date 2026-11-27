import type { HTMLAttributes, ReactNode } from "react";
import { Illustration, type IllustrationName } from "../../brand/illustrations";
import { cn } from "./cn";

export interface PageHeaderProps extends Omit<HTMLAttributes<HTMLElement>, "title"> {
  /** Optional section label (T.nav.*). Skip it when the title already says where you are. */
  eyebrow?: ReactNode;
  /** H1, sentence case, ≤ 6 words. */
  title: ReactNode;
  /** The screen's one primary action (a <Button>), top right. */
  action?: ReactNode;
  /** One line under the title. Truncates; never wraps to a second line. */
  hint?: ReactNode;
  /** Spot illustration beside the title (the screen's subject). */
  illustration?: IllustrationName;
}

/** Screen header for the main pane: title left, primary action right, 24px to the content. */
export function PageHeader({ eyebrow, title, action, hint, illustration, className, ...rest }: PageHeaderProps) {
  return (
    <header {...rest} className={cn("mb-6 flex items-center justify-between gap-6", className)}>
      <div className="flex min-w-0 items-center gap-4">
        {illustration && <Illustration name={illustration} size={72} className="-my-2 -ml-1" />}
        <div className="flex min-w-0 flex-col gap-0.5">
          {eyebrow && <p className="eyebrow">{eyebrow}</p>}
          <h1 className="text-h1 font-display text-text">{title}</h1>
          {hint && <p className="truncate text-body text-text-2">{hint}</p>}
        </div>
      </div>
      {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
    </header>
  );
}
