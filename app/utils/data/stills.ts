import "server-only";
import { fetchSeason, originalImageUrl, textlessBackdrop } from "../tmdb/client";

// Stills are decoration, so a failed request leaves them out instead of breaking the page.

/** A show's wide image with no text on it. */
export async function getShowStill(showId: number) {
  const path = await textlessBackdrop(showId).catch(() => undefined);
  return path ? originalImageUrl(path) : null;
}

/** Episode stills of one season, in order. */
export async function getSeasonStills(showId: number, number: number) {
  const season = await fetchSeason(showId, number).catch(() => null);
  return season?.episodes.flatMap((e) => (e.still_path ? [originalImageUrl(e.still_path)] : [])) ?? [];
}

export const getFirstSeasonStills = (showId: number) => getSeasonStills(showId, 1);
