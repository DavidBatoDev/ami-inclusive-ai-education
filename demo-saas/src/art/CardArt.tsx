import { memo } from "react";
import { CARD_HEIGHT, CARD_MOTIFS, CARD_WIDTH, DEFAULT_MOTIF } from "./cards";
import { ArtFrame } from "./sketch";

export interface CardArtProps {
  /** Motif key (`Tutorial.art`), e.g. "flashing-heart". Unknown keys fall back to a plain micro:bit. */
  motif: string;
  className?: string;
}

function seedFor(motif: string): number {
  let h = 7;
  for (let i = 0; i < motif.length; i++) h = (h * 31 + motif.charCodeAt(i)) % 997;
  return h + 1;
}

/** 282 x 143 white card illustration; scales to its container. Decorative (aria-hidden). */
export const CardArt = memo(function CardArt({ motif, className }: CardArtProps) {
  const Draw = CARD_MOTIFS[motif] ?? CARD_MOTIFS[DEFAULT_MOTIF];
  return (
    <ArtFrame
      width={CARD_WIDTH}
      height={CARD_HEIGHT}
      wobble={2.2}
      seed={seedFor(motif)}
      className={className}
      preserveAspectRatio="xMidYMid slice"
      background={<rect width={CARD_WIDTH} height={CARD_HEIGHT} fill="#fff" />}
    >
      <Draw />
    </ArtFrame>
  );
});

/** True when a motif key has its own drawing. */
export function hasCardMotif(motif: string): boolean {
  return Object.prototype.hasOwnProperty.call(CARD_MOTIFS, motif);
}
