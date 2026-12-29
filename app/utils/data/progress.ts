import "server-only";
import { and, eq, inArray, isNotNull, isNull, notInArray } from "drizzle-orm";
import { database, type DbQueries } from "../db";
import { diaryEntries, episodes, seasons } from "../db/schema";
import { airedSeasonNumbers, hasAired } from "../tmdb/aired";
import { fetchShow, type TmdbShow } from "../tmdb/client";
import { ensureSeason } from "./catalog";

/** Saves a season and returns its id, number and episodes. */
export async function loadSeason(showId: number, seasonNumber: number) {
  await ensureSeason(showId, seasonNumber);
  const rows = await database()
    .select({ id: seasons.tmdbId, episode: { id: episodes.tmdbId, number: episodes.number, airDate: episodes.airDate } })
    .from(seasons)
    .leftJoin(episodes, eq(episodes.seasonId, seasons.tmdbId))
    .where(and(eq(seasons.showId, showId), eq(seasons.number, seasonNumber)));
  const season = rows.at(0);
  return season ? { id: season.id, number: seasonNumber, episodes: rows.flatMap((row) => row.episode ? [row.episode] : []) } : null;
}

export type LoadedSeason = NonNullable<Awaited<ReturnType<typeof loadSeason>>>;

/** Ticks off every aired episode of the given seasons that the user hasn't ticked yet. Progress only counts ticked episodes. */
export async function tickAiredEpisodes(userId: string, showId: number, seasonNumbers: number[], watchedOn: string | null = null) {
  const [show, loaded] = await Promise.all([fetchShow(showId), Promise.all(seasonNumbers.map((n) => loadSeason(showId, n)))]);
  await tickLoadedEpisodes(database(), userId, show, loaded, watchedOn);
}

export async function tickLoadedEpisodes(db: DbQueries, userId: string, show: TmdbShow, loaded: (LoadedSeason | null)[], watchedOn: string | null) {
  const aired = loaded.flatMap((s) => s?.episodes.filter((e) => hasAired(show, s.number, e)) ?? []).map((e) => e.id);
  if (aired.length === 0) return;

  const seen = await db.select({ id: diaryEntries.episodeId }).from(diaryEntries).where(and(eq(diaryEntries.userId, userId), inArray(diaryEntries.episodeId, aired)));
  const seenIds = new Set(seen.map((s) => s.id));
  const missing = aired.filter((id) => !seenIds.has(id));
  if (missing.length > 0) await db.insert(diaryEntries).values(missing.map((episodeId) => ({ userId, showId: show.id, episodeId, watchedOn })));
}

/** Ticks off every aired episode of the show, specials aside. */
export async function tickWholeShow(userId: string, showId: number, watchedOn: string | null = null) {
  await tickAiredEpisodes(userId, showId, airedSeasonNumbers(await fetchShow(showId)), watchedOn);
}

/** Whether the user has ticked any episode of the show, or of one season when its id is given. Rating needs one. */
export async function hasTicked(userId: string, showId: number, seasonId: number | null = null, db: DbQueries = database()) {
  const rows = await db
    .select({ id: diaryEntries.id })
    .from(diaryEntries)
    .innerJoin(episodes, eq(episodes.tmdbId, diaryEntries.episodeId))
    .where(and(eq(diaryEntries.userId, userId), eq(diaryEntries.showId, showId), seasonId === null ? undefined : eq(episodes.seasonId, seasonId)))
    .limit(1);
  return rows.length > 0;
}

/**
 * Removes season and show ratings left without a ticked episode behind them. Entries with a written
 * review are kept as they are. A dated watch stays in the diary and only loses its rating.
 */
export async function dropOrphanRatings(userId: string, showId: number) {
  const db = database();
  const ticked = await db
    .selectDistinct({ seasonId: episodes.seasonId })
    .from(diaryEntries)
    .innerJoin(episodes, eq(episodes.tmdbId, diaryEntries.episodeId))
    .where(and(eq(diaryEntries.userId, userId), eq(diaryEntries.showId, showId)));
  const seasonIds = ticked.map((t) => t.seasonId);

  const rated = and(eq(diaryEntries.userId, userId), eq(diaryEntries.showId, showId), isNull(diaryEntries.episodeId), isNotNull(diaryEntries.rating), isNull(diaryEntries.review));
  // With nothing ticked, every rating goes. Otherwise only those of seasons with no ticks.
  const orphaned = seasonIds.length === 0 ? rated : and(rated, isNotNull(diaryEntries.seasonId), notInArray(diaryEntries.seasonId, seasonIds));
  await db.delete(diaryEntries).where(and(orphaned, isNull(diaryEntries.watchedOn)));
  await db.update(diaryEntries).set({ rating: null }).where(orphaned);
}
