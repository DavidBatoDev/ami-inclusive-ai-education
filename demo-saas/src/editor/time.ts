const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

let relativeFormat: Intl.RelativeTimeFormat | null = null;

function rtf(): Intl.RelativeTimeFormat {
  relativeFormat ??= new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  return relativeFormat;
}

/** "just now", "6 minutes ago", "3 hours ago", "yesterday", "4 days ago", or a date for older times. */
export function formatRelative(time: number, now: number = Date.now()): string {
  const diff = Math.max(0, now - time);
  if (diff < MINUTE) return "just now";
  if (diff < HOUR) return rtf().format(-Math.floor(diff / MINUTE), "minute");
  if (diff < DAY) return rtf().format(-Math.floor(diff / HOUR), "hour");
  if (diff < 7 * DAY) return rtf().format(-Math.floor(diff / DAY), "day");
  return new Date(time).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

/** Full local date and time, for tooltips. */
export function formatDateTime(time: number): string {
  return new Date(time).toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}
