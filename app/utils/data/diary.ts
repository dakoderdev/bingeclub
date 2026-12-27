import "server-only";
import { and, desc, eq, isNotNull, or, sql } from "drizzle-orm";
import { database } from "../db";
import { diaryEntries, episodes, seasons, shows } from "../db/schema";
import { imageUrl } from "../tmdb/client";
import { getCurrentUser } from "./db";

/** The signed-in user's entries for a show, newest first; empty when signed out. */
export async function getShowDiary(showId: number) {
  const user = await getCurrentUser();
  if (!user) return [];
  return database()
    .select({
      id: diaryEntries.id,
      season: seasons.number,
      episode: episodes.number,
      episodeName: episodes.name,
      watchedOn: diaryEntries.watchedOn,
      rating: diaryEntries.rating,
      review: diaryEntries.review,
    })
    .from(diaryEntries)
    .leftJoin(episodes, eq(episodes.tmdbId, diaryEntries.episodeId))
    // An entry names a season or an episode, so the season number comes from whichever it has.
    .leftJoin(seasons, or(eq(seasons.tmdbId, diaryEntries.seasonId), eq(seasons.tmdbId, episodes.seasonId)))
    .where(and(eq(diaryEntries.userId, user.id), eq(diaryEntries.showId, showId)))
    .orderBy(desc(diaryEntries.createdAt), desc(seasons.number), desc(episodes.number));
}

export type DiaryEntry = Awaited<ReturnType<typeof getShowDiary>>[number];

/** What a user logged of one show on one day. */
export type DiaryRow = {
  show: { show_id: number; name: string; img_vertical: string | null };
  /** In watching order, each once. */
  episodes: { season: number; episode: number }[];
  /** Seasons logged as a whole. */
  seasons: number[];
  /** The rating of the whole log, or of its only episode. */
  rating: number | null;
  reviewId: number | null;
  rewatch: boolean;
};

/** Everything a user has logged, one row per show and day, newest day first. Entries without a date come last. */
export async function getUserDiary(userId: string) {
  const entries = await database()
    .select({
      id: diaryEntries.id,
      showId: diaryEntries.showId,
      showName: shows.name,
      posterPath: shows.posterPath,
      seasonId: diaryEntries.seasonId,
      episodeId: diaryEntries.episodeId,
      season: seasons.number,
      episode: episodes.number,
      watchedOn: diaryEntries.watchedOn,
      rating: diaryEntries.rating,
      hasReview: isNotNull(diaryEntries.review).mapWith(Boolean),
    })
    .from(diaryEntries)
    .innerJoin(shows, eq(shows.tmdbId, diaryEntries.showId))
    .leftJoin(episodes, eq(episodes.tmdbId, diaryEntries.episodeId))
    .leftJoin(seasons, or(eq(seasons.tmdbId, diaryEntries.seasonId), eq(seasons.tmdbId, episodes.seasonId)))
    .where(eq(diaryEntries.userId, userId))
    .orderBy(sql`${diaryEntries.watchedOn} desc nulls last`, desc(diaryEntries.createdAt));

  // The first day each show, season or episode was logged; a later day is a rewatch.
  // Undated entries may only be ratings, so they don't count.
  const target = (e: (typeof entries)[number]) => `${e.showId.toString()}:${e.seasonId?.toString() ?? ""}:${e.episodeId?.toString() ?? ""}`;
  const firstDay = new Map<string, string>();
  for (const e of entries) if (e.watchedOn) firstDay.set(target(e), e.watchedOn);

  const days = new Map<string | null, Map<number, typeof entries>>();
  for (const e of entries) {
    const day = days.get(e.watchedOn) ?? new Map<number, typeof entries>();
    days.set(e.watchedOn, day);
    day.set(e.showId, [...(day.get(e.showId) ?? []), e]);
  }

  return [...days].map(([date, byShow]) => ({
    date,
    rows: [...byShow.values()].map((logs): DiaryRow => {
      const ticked = new Map(logs.flatMap((e) => (e.episodeId !== null && e.season !== null && e.episode !== null ? [[e.episodeId, { season: e.season, episode: e.episode }] as const] : [])));
      const whole = logs.filter((e) => e.episodeId === null);
      const rated = whole.find((e) => e.rating !== null) ?? (ticked.size === 1 ? logs.find((e) => e.rating !== null) : undefined);
      return {
        show: { show_id: logs[0].showId, name: logs[0].showName, img_vertical: imageUrl(logs[0].posterPath, 185) },
        episodes: [...ticked.values()].sort((a, b) => a.season - b.season || a.episode - b.episode),
        seasons: [...new Set(whole.flatMap((e) => e.season ?? []))].sort((a, b) => a - b),
        rating: rated?.rating ?? null,
        reviewId: logs.find((e) => e.hasReview)?.id ?? null,
        rewatch: date !== null && logs.some((e) => firstDay.get(target(e)) !== date),
      };
    }),
  }));
}
