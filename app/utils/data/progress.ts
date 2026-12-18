import "server-only";
import { and, eq, inArray, isNotNull, isNull, notInArray } from "drizzle-orm";
import { database } from "../db";
import { diaryEntries, episodes, seasons } from "../db/schema";
import { airedSeasonNumbers, fetchShow } from "../tmdb/client";
import { ensureSeason } from "./catalog";

const today = () => new Date().toISOString().slice(0, 10);

/** Saves a season and returns its id and episodes, or null if TMDB has no such season. */
export async function loadSeason(showId: number, seasonNumber: number) {
  await ensureSeason(showId, seasonNumber);
  const db = database();
  const season = (await db.select({ id: seasons.tmdbId }).from(seasons).where(and(eq(seasons.showId, showId), eq(seasons.number, seasonNumber)))).at(0);
  if (!season) return null;
  const list = await db.select({ id: episodes.tmdbId, airDate: episodes.airDate }).from(episodes).where(eq(episodes.seasonId, season.id));
  return { id: season.id, episodes: list };
}

/** Ticks off every aired episode of the given seasons that the user hasn't ticked yet. Progress only counts ticked episodes. */
export async function tickAiredEpisodes(userId: string, showId: number, seasonNumbers: number[], watchedOn: string | null = null) {
  const loaded = await Promise.all(seasonNumbers.map((n) => loadSeason(showId, n)));
  const now = today();
  const aired = loaded.flatMap((s) => s?.episodes ?? []).filter((e) => e.airDate !== null && e.airDate <= now).map((e) => e.id);
  if (aired.length === 0) return;

  const db = database();
  const seen = await db.select({ id: diaryEntries.episodeId }).from(diaryEntries).where(and(eq(diaryEntries.userId, userId), inArray(diaryEntries.episodeId, aired)));
  const seenIds = new Set(seen.map((s) => s.id));
  const missing = aired.filter((id) => !seenIds.has(id));
  if (missing.length > 0) await db.insert(diaryEntries).values(missing.map((episodeId) => ({ userId, showId, episodeId, watchedOn })));
}

/** Ticks off every aired episode of the show, specials aside. */
export async function tickWholeShow(userId: string, showId: number, watchedOn: string | null = null) {
  await tickAiredEpisodes(userId, showId, airedSeasonNumbers((await fetchShow(showId)).seasons), watchedOn);
}

/** Whether the user has ticked any episode of the show, or of one season when its id is given. Rating needs one. */
export async function hasTicked(userId: string, showId: number, seasonId: number | null = null) {
  const rows = await database()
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
