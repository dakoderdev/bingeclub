import "server-only";
import { and, desc, eq, isNull, type SQL } from "drizzle-orm";
import { database } from "../db";
import { diaryEntries, seasons } from "../db/schema";
import { fetchShow } from "../tmdb/client";
import { hasTicked, loadSeason } from "./progress";

async function latestEntry(userId: string, target: SQL | undefined) {
  return (await database().select({ id: diaryEntries.id }).from(diaryEntries).where(and(eq(diaryEntries.userId, userId), target)).orderBy(desc(diaryEntries.createdAt)).limit(1)).at(0);
}

/**
 * Copies a rating down where there's only one thing to rate: a show's only season gets the show's
 * rating, and a season's only episode gets the season's. Pass null as the season for a show rating.
 * Only what the user has ticked is rated.
 */
export async function spreadRating(userId: string, showId: number, seasonNumber: number | null, rating: number) {
  let number = seasonNumber;
  if (number === null) {
    const listed = (await fetchShow(showId)).seasons.filter((s) => s.season_number > 0 && s.episode_count > 0);
    if (listed.length !== 1) return;
    number = listed[0].season_number;
  }
  const season = await loadSeason(showId, number);
  if (!season || !(await hasTicked(userId, showId, season.id))) return;

  const db = database();
  if (seasonNumber === null) {
    const entry = await latestEntry(userId, and(eq(diaryEntries.seasonId, season.id), isNull(diaryEntries.episodeId)));
    if (entry) await db.update(diaryEntries).set({ rating }).where(eq(diaryEntries.id, entry.id));
    else await db.insert(diaryEntries).values({ userId, showId, seasonId: season.id, rating });
  }
  if (season.episodes.length !== 1) return;
  // An episode has an entry only once it's ticked.
  const tick = await latestEntry(userId, eq(diaryEntries.episodeId, season.episodes[0].id));
  if (tick) await db.update(diaryEntries).set({ rating }).where(eq(diaryEntries.id, tick.id));
}

/** The number of a saved season. */
export async function seasonNumberOf(seasonId: number) {
  return (await database().select({ number: seasons.number }).from(seasons).where(eq(seasons.tmdbId, seasonId))).at(0)?.number;
}
