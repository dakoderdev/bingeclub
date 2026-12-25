import type { Locale } from "./i18n";

/** Today's date (YYYY-MM-DD) in the browser's own time zone. */
export function localToday() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

/** A short age for a feed: "now", "12m", "5h", "3d", then a date. */
export function timeAgo(iso: string, now = Date.now(), locale: Locale = "en") {
  const minutes = Math.floor((now - new Date(iso).getTime()) / 60_000);
  if (minutes < 1) return locale === "es" ? "ahora" : "now";
  if (minutes < 60) return `${minutes.toString()}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours.toString()}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days.toString()}d`;
  const date = new Date(iso);
  const sameYear = date.getUTCFullYear() === new Date(now).getUTCFullYear();
  return date.toLocaleDateString(locale, { month: "short", day: "numeric", year: sameYear ? undefined : "numeric", timeZone: "UTC" });
}
