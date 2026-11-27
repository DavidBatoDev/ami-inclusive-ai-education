import type { HTMLAttributes } from "react";
import { T } from "../../brand/lexicon";
import { AmiHeadMark } from "../../brand/mascot";
import { cn } from "./cn";

export type WordmarkSize = "sm" | "md" | "lg";

export interface WordmarkProps extends HTMLAttributes<HTMLSpanElement> {
  /** sm = sidebar footer / dialogs, md = app sidebar (default), lg = onboarding, about. */
  size?: WordmarkSize;
  /** default = theme text, chrome = on the ink session bar or a tone="ink" Surface. */
  tone?: "default" | "chrome";
}

/** Head-mark tile px per size. Whole-number sprite scale inside (1, 1, 2). */
const MARK: Record<WordmarkSize, number> = { sm: 24, md: 28, lg: 48 };
const TEXT: Record<WordmarkSize, string> = { sm: "text-title", md: "text-h2", lg: "text-h1" };
const GAP: Record<WordmarkSize, string> = { sm: "gap-2", md: "gap-2", lg: "gap-3" };

/**
 * The Ami lockup: ink head-mark tile + "Ami" in Geist semibold (font-brand). One per screen, top left.
 * The tile stays ink in both themes; dark mode gives it a 1px border so it does not sink into night.
 */
export function Wordmark({ size = "md", tone = "default", className, ...rest }: WordmarkProps) {
  return (
    <span {...rest} className={cn("inline-flex shrink-0 items-center", GAP[size], className)}>
      <AmiHeadMark size={MARK[size]} tile="ink" label="" style={{ border: "1px solid var(--ami-chrome-border)", borderRadius: 8 }} />
      <span
        className={cn(
          "font-brand font-semibold tracking-wordmark",
          TEXT[size],
          tone === "chrome" ? "text-chrome-text" : "text-text",
        )}
      >
        {T.product.name}
      </span>
    </span>
  );
}
