import type { HTMLAttributes, Ref } from "react";
import type { SurfaceTexture, SurfaceTone, TextureIntensity } from "../../brand/textures";
import { cn } from "./cn";

export interface SurfaceProps extends HTMLAttributes<HTMLElement> {
  /** Element to render. Default "section". */
  as?: "section" | "div" | "header" | "footer" | "aside" | "article" | "main";
  /** Ami-world texture (see docs/brand/textures.md). "none" = flat tone only. Default "footprints". */
  texture?: SurfaceTexture | "none";
  /** subtle | standard (default) | bold. Text and text-2 pass 4.5:1 at every level. */
  intensity?: TextureIntensity;
  /** Ground: plain (default, transparent), canvas, paper, green (accent wash), ink (dark island in both themes). */
  tone?: SurfaceTone | "plain";
  /** Follow the app theme (default) or force a variant (video frames, marketing, plates). */
  mode?: "auto" | "light" | "dark";
  ref?: Ref<HTMLElement>;
}

/**
 * A section. v1 (clean): textures are retired, so `texture` and `intensity` are accepted but ignored;
 * the section is a flat ground (transparent by default). The texture follows <html data-theme> / prefers-color-scheme via the generated
 * classes in src/brand/surfaces.css; tone="ink" or mode="dark" re-scopes the semantic tokens, so
 * text-text, bg-surface and border-border inside read as the dark theme.
 * Put body copy longer than two lines, captions and controls on a content card (bg-surface + border).
 *
 *   <Surface texture="footprints" intensity="standard" tone="canvas" className="px-16 py-12">...</Surface>
 */
export function Surface({
  as: Tag = "section",
  texture: _texture,
  intensity: _intensity,
  tone = "plain",
  mode = "auto",
  className,
  children,
  ref,
  ...rest
}: SurfaceProps) {
  return (
    <Tag
      ref={ref as Ref<HTMLElement & HTMLDivElement>}
      {...rest}
      className={cn(
        "surface",
        `surface--${tone}`,
        mode !== "auto" && `surface--${mode}`,
        className,
      )}
    >
      {children}
    </Tag>
  );
}
