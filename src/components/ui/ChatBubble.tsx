import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "./cn";

export interface ChatBubbleProps extends HTMLAttributes<HTMLDivElement> {
  /** ami = inverse bubble (tail toward the mascot). user = surface-2, right aligned. */
  from: "ami" | "user";
  /** Which bottom corner is the tail. Default: left for Ami, right for the user. */
  tail?: "left" | "right";
  children: ReactNode;
}

/** Chat bubble. Ami: inverse bg, text-answer (16/1.55), radius 18 18 18 4. User: surface-2, 18 18 4 18. */
export function ChatBubble({ from, tail, className, children, ...rest }: ChatBubbleProps) {
  const t = tail ?? (from === "ami" ? "left" : "right");
  return (
    <div
      {...rest}
      className={cn(
        "ami-page-in w-fit max-w-[60ch] px-3.5 py-2.5 text-answer",
        t === "left" ? "rounded-bubble rounded-bl-md" : "rounded-bubble rounded-br-md",
        from === "ami" ? "bg-accent-wash text-text" : "self-end bg-surface-2 text-text",
        className,
      )}
    >
      {children}
    </div>
  );
}
