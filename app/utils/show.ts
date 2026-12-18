export const POSTER_FALLBACK = "/placeholder.svg";

/** Largest id Postgres `integer` columns hold. */
export const MAX_ID = 2_147_483_647;

/** Reads a positive whole-number id from a URL segment, or null. */
export function parseId(value: string) {
  if (!/^\d{1,10}$/.test(value)) return null;
  const id = Number(value);
  return id > 0 && id <= MAX_ID ? id : null;
}
