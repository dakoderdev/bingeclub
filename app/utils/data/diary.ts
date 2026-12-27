import "server-only";
import { and, desc, eq, or } from "drizzle-orm";
import { database } from "../db";
import { diaryEntries, episodes, seasons } from "../db/schema";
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
