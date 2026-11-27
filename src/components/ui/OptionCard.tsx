import type { ButtonHTMLAttributes, ReactNode } from "react";
import { ICON_PROPS, Icon } from "../../brand/icons";
import { Illustration, type IllustrationName } from "../../brand/illustrations";
import { cn } from "./cn";

export interface OptionCardProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "title"> {
  /** Spot illustration that shows the choice (instead of an icon). */
  illustration: IllustrationName;
  title: ReactNode;
  description?: ReactNode;
  /** Selected choice in a group (radio). Omit for a plain action card. */
  selected?: boolean;
  /** horizontal = illustration left (lists); vertical = illustration on top (2–3 up grids). */
  layout?: "horizontal" | "vertical";
}

/**
 * Illustrated choice card for dialogs and setup flows: "Upload documents / Crawl a website / Write
 * text", "OpenAI / Anthropic". Acts as a radio when `selected` is set (role="radio").
 */
export function OptionCard({
  illustration,
  title,
  description,
  selected,
  layout = "vertical",
  className,
  type = "button",
  ...rest
}: OptionCardProps) {
  const radio = selected !== undefined;
  return (
    <button
      type={type}
      role={radio ? "radio" : undefined}
      aria-checked={radio ? selected : undefined}
      {...rest}
      className={cn(
        "ami-lift group relative flex rounded-panel border bg-surface text-left shadow-card",
        layout === "vertical" ? "flex-col items-stretch gap-2 p-2.5 pb-3.5" : "items-center gap-3 p-2.5 pr-4",
        selected ? "border-accent ring-2 ring-accent-wash" : "border-border",
        "disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0",
        className,
      )}
    >
      <span
        className={cn(
          "grid shrink-0 place-items-center overflow-hidden rounded-tile bg-surface-2 transition-colors",
          layout === "vertical" ? "h-24" : "size-16",
          selected && "bg-accent-wash",
        )}
      >
        <Illustration name={illustration} size={layout === "vertical" ? 124 : 84} />
      </span>
      <span className={cn("flex min-w-0 flex-col gap-0.5", layout === "vertical" && "px-1.5")}>
        <span className="text-row text-text">{title}</span>
        {description && <span className="text-caption text-text-2">{description}</span>}
      </span>
      {radio && (
        <span
          aria-hidden="true"
          className={cn(
            "absolute top-2 right-2 grid size-5 place-items-center rounded-full border transition-[background-color,border-color,opacity]",
            selected ? "border-accent bg-accent text-paper opacity-100" : "border-border-strong bg-surface opacity-0 group-hover:opacity-100",
          )}
        >
          {selected && <Icon.check {...ICON_PROPS} size={12} strokeWidth={2.75} />}
        </span>
      )}
    </button>
  );
}

export interface StatCardProps {
  label: ReactNode;
  value: ReactNode;
  /** One short line under the value. */
  hint?: ReactNode;
  illustration?: IllustrationName;
  className?: string;
}

/** A real workspace number on a card: label, big value, hint. Honest numbers only. */
export function StatCard({ label, value, hint, illustration, className }: StatCardProps) {
  return (
    <div className={cn("relative flex flex-col gap-1 overflow-hidden rounded-panel border border-border bg-surface p-4 shadow-card", className)}>
      <span className="text-caption font-medium text-text-3">{label}</span>
      <span className="text-h1 nums text-text">{value}</span>
      {hint && <span className="text-caption text-text-2">{hint}</span>}
      {illustration && (
        <span className="pointer-events-none absolute -right-3 -bottom-3 opacity-90">
          <Illustration name={illustration} size={88} />
        </span>
      )}
    </div>
  );
}
