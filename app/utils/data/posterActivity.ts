import "server-only";
import { and, eq, inArray, sql } from "drizzle-orm";
import { database } from "../db";
import { diaryEntries, episodes, library, seasons } from "../db/schema";
import { airedEpisodeCount } from "../tmdb/aired";
import { fetchShow } from "../tmdb/client";
import { getCurrentUser } from "./db";

export type PosterActivity = { liked: boolean; started: boolean; ticked: number; aired: number };

const emptyActivity: PosterActivity = { liked: false, started: false, ticked: 0, aired: 0 };

export async function getPosterActivity(showIds: number[]): Promise<Record<number, PosterActivity>> {
  if (showIds.length === 0) return {};
  const user = await getCurrentUser();
  if (!user) return {};
  const db = database();
  const [choices, ticks] = await Promise.all([
    db.select({ showId: library.showId, liked: library.liked }).from(library)
      .where(and(eq(library.userId, user.id), inArray(library.showId, showIds))),
    db.select({
      showId: diaryEntries.showId,
      ticked: sql<number>`count(distinct ${episodes.tmdbId}) filter (where ${seasons.number} > 0)`.mapWith(Number),
    }).from(diaryEntries)
      .innerJoin(episodes, eq(episodes.tmdbId, diaryEntries.episodeId))
      .innerJoin(seasons, eq(seasons.tmdbId, episodes.seasonId))
      .where(and(eq(diaryEntries.userId, user.id), inArray(diaryEntries.showId, showIds)))
      .groupBy(diaryEntries.showId),
  ]);
  const likedById = new Map(choices.map(row => [row.showId, row.liked]));
  const ticksById = new Map(ticks.map(row => [row.showId, row.ticked]));

  return Object.fromEntries(await Promise.all(showIds.map(async (id): Promise<[number, PosterActivity]> => {
    const liked = likedById.get(id) ?? false;
    const ticked = ticksById.get(id);
    if (ticked === undefined) return [id, { ...emptyActivity, liked }];
    const aired = await fetchShow(id).then(airedEpisodeCount).catch(() => 0);
    return [id, { liked, started: true, ticked: aired > 0 ? Math.min(ticked, aired) : ticked, aired }];
  })));
}
