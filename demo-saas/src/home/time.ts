import { useEffect, useState } from "react";

/** "a few seconds ago", "3 minutes ago", "2 hours ago", "yesterday", "3 days ago", ... */
export function relativeTime(timestamp: number, now: number = Date.now()): string {
  const seconds = Math.max(0, (now - timestamp) / 1000);
  if (seconds < 45) return "a few seconds ago";
  if (seconds < 90) return "a minute ago";
  const minutes = seconds / 60;
  if (minutes < 45) return `${Math.round(minutes)} minutes ago`;
  if (minutes < 90) return "an hour ago";
  const hours = minutes / 60;
  if (hours < 22) return `${Math.round(hours)} hours ago`;
  if (hours < 36) return "yesterday";
  const days = hours / 24;
  if (days < 26) return `${Math.max(2, Math.round(days))} days ago`;
  if (days < 45) return "a month ago";
  if (days < 320) return `${Math.round(days / 30.4)} months ago`;
  if (days < 548) return "a year ago";
  return `${Math.round(days / 365)} years ago`;
}

/** Long date for tooltips and the list view, e.g. "3 Dec 2026, 14:05". */
export function fullDate(timestamp: number): string {
  try {
    return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(timestamp);
  } catch {
    return new Date(timestamp).toLocaleString();
  }
}

/** The current time, refreshed every `intervalMs` so relative times stay fresh. */
export function useNow(intervalMs = 30_000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(timer);
  }, [intervalMs]);
  return now;
}
