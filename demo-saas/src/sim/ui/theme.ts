/**
 * Board accent colours. Every run picks a new colour for each board (never the same one twice in a row),
 * and the stopped / restarting board is drawn in greys.
 */

export const THEME_COLORS: readonly string[] = ["#3ADCFE", "#FFD43A", "#3AFFB3", "#FF3A54", "#B76BFF"];

/** Accent colour of a stopped or restarting board (triangles, logo, A/B labels). */
export const ACCENT_GREY = "#c8c8c8";

/**
 * Picks one accent per board. Board `i` never gets `previous[i]` again and two boards never share a colour.
 */
export function pickThemes(previous: readonly string[], count: number, random: () => number = Math.random): string[] {
  const picked: string[] = [];
  for (let i = 0; i < count; i++) {
    const options = THEME_COLORS.filter((c) => c !== previous[i] && !picked.includes(c));
    const pool = options.length > 0 ? options : THEME_COLORS.filter((c) => !picked.includes(c));
    const choice = pool[Math.floor(random() * pool.length)] ?? THEME_COLORS[i % THEME_COLORS.length];
    picked.push(choice);
  }
  return picked;
}
