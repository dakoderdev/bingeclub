import "server-only";
import { cache } from "react";
import { and, desc, eq, sql } from "drizzle-orm";
import { database } from "../db";
import { diaryEntries } from "../db/schema";
import { hasAired } from "../tmdb/aired";
import { TmdbError, fetchSeason, fetchShow, originalImageUrl } from "../tmdb/client";
import { getCurrentUser } from "./db";

/** A season's episodes from TMDB, with the signed-in user's watches and ratings. Null when TMDB has no such season. */
export const getSeasonView = cache(async (showId: number, seasonNumber: number) => {
  let show, season;
  try {
    [show, season] = await Promise.all([fetchShow(showId), fetchSeason(showId, seasonNumber)]);
  } catch (error) {
    if (error instanceof TmdbError && error.status === 404) return null;
    throw error;
  }

  const user = await getCurrentUser();
  const rows = user
    ? await database()
        .select({ seasonId: diaryEntries.seasonId, episodeId: diaryEntries.episodeId, rating: diaryEntries.rating })
        .from(diaryEntries)
        .where(and(eq(diaryEntries.userId, user.id), eq(diaryEntries.showId, showId)))
        .orderBy(desc(diaryEntries.createdAt))
    : [];

  const watched = new Set(rows.flatMap((r) => (r.episodeId === null ? [] : [r.episodeId])));
  // Rows are newest first, so the first rating seen for a target is the latest.
  const ratings = new Map<number, number>();
  for (const r of rows) if (r.episodeId !== null && r.rating !== null && !ratings.has(r.episodeId)) ratings.set(r.episodeId, r.rating);
  const seasonRating = rows.find((r) => r.seasonId === season.id && r.episodeId === null && r.rating !== null)?.rating ?? null;

  return {
    id: season.id,
    number: season.season_number,
    name: season.name,
    seasonRating,
    episodes: season.episodes.map((e) => ({
      id: e.id,
      number: e.episode_number,
      name: e.name,
      still: e.still_path ? originalImageUrl(e.still_path) : null,
      airDate: e.air_date,
      aired: hasAired(show, season.season_number, { number: e.episode_number, airDate: e.air_date }),
      watched: watched.has(e.id),
      rating: ratings.get(e.id) ?? null,
    })),
  };
});

export type SeasonView = NonNullable<Awaited<ReturnType<typeof getSeasonView>>>;

/** How many episodes the signed-in user has ticked in each season, by season number; empty when signed out. */
export async function getTickedPerSeason(showId: number) {
  const user = await getCurrentUser();
  if (!user) return {};
  const result = await database().execute<{ number: number; count: string }>(sql`
    select s.number, count(distinct e.tmdb_id) as count from diary_entries d
      join episodes e on e.tmdb_id = d.episode_id
      join seasons s on s.tmdb_id = e.season_id
      where d.user_id = ${user.id} and d.show_id = ${showId}
      group by s.number`);
  return Object.fromEntries(result.rows.map((r) => [r.number, Number(r.count)])) as Record<number, number>;
}

/** How many aired, non-special episodes the signed-in user has ticked off; null when signed out. */
export async function getWatchedEpisodeCount(showId: number, airedEpisodes: number) {
  const user = await getCurrentUser();
  if (!user) return null;
  const result = await database().execute<{ count: string }>(sql`
    select
      (select count(distinct e.tmdb_id) from diary_entries d
        join episodes e on e.tmdb_id = d.episode_id
        join seasons s on s.tmdb_id = e.season_id
        where d.user_id = ${user.id} and d.show_id = ${showId} and s.number > 0) as count`);
  const row = result.rows.at(0);
  if (!row) return 0;
  return Math.min(Number(row.count), airedEpisodes);
}
