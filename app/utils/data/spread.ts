import "server-only";
import { and, desc, eq, isNull, type SQL } from "drizzle-orm";
import { database, type DbQueries } from "../db";
import { diaryEntries, seasons } from "../db/schema";
import { fetchShow, type TmdbSeasonSummary } from "../tmdb/client";
import { hasTicked, loadSeason, type LoadedSeason } from "./progress";

async function latestEntry(db: DbQueries, userId: string, target: SQL | undefined) {
  return (await db.select({ id: diaryEntries.id }).from(diaryEntries).where(and(eq(diaryEntries.userId, userId), target)).orderBy(desc(diaryEntries.createdAt)).limit(1)).at(0);
}

export function onlySeasonNumber(seasons: TmdbSeasonSummary[]) {
  const listed = seasons.filter((s) => s.season_number > 0 && s.episode_count > 0);
  return listed.length === 1 ? listed[0].season_number : null;
}

/**
 * Copies a rating down where there's only one thing to rate: a show's only season gets the show's
 * rating, and a season's only episode gets the season's. Pass null as the season for a show rating.
 * Only what the user has ticked is rated.
 */
export async function spreadRating(userId: string, showId: number, seasonNumber: number | null, rating: number) {
  const number = seasonNumber ?? onlySeasonNumber((await fetchShow(showId)).seasons);
  if (number === null) return;
  const season = await loadSeason(showId, number);
  if (season) await spreadRatingToSeason(database(), userId, showId, season, seasonNumber === null, rating);
}

export async function spreadRatingToSeason(db: DbQueries, userId: string, showId: number, season: LoadedSeason, fromShow: boolean, rating: number) {
  if ((!fromShow && season.episodes.length !== 1) || !(await hasTicked(userId, showId, season.id, db))) return;

  if (fromShow) {
    const entry = await latestEntry(db, userId, and(eq(diaryEntries.seasonId, season.id), isNull(diaryEntries.episodeId)));
    if (entry) await db.update(diaryEntries).set({ rating }).where(eq(diaryEntries.id, entry.id));
    else await db.insert(diaryEntries).values({ userId, showId, seasonId: season.id, rating });
  }
  if (season.episodes.length !== 1) return;
  // An episode has an entry only once it's ticked.
  const tick = await latestEntry(db, userId, eq(diaryEntries.episodeId, season.episodes[0].id));
  if (tick) await db.update(diaryEntries).set({ rating }).where(eq(diaryEntries.id, tick.id));
}

/** The number of a saved season. */
export async function seasonNumberOf(seasonId: number) {
  return (await database().select({ number: seasons.number }).from(seasons).where(eq(seasons.tmdbId, seasonId))).at(0)?.number;
}
