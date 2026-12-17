import type { Json } from "@/database.types";

export const POSTER_FALLBACK = "/placeholder.svg";

/** Reads a JSON column that should hold a list of names. */
export function toStringArray(value: Json | null): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}
