import "server-only";
import { and, avg, desc, inArray, isNotNull } from "drizzle-orm";
import { database } from "../db";
import { diaryEntries } from "../db/schema";
import { getSeasonView } from "./seasons";

/** A season with each episode's average by episode id, counting only everyone's latest rating. Null when TMDB fails. */
export async function getSeasonWithAverages(showId: number, seasonNumber: number) {
  const view = await getSeasonView(showId, seasonNumber).catch(() => null);
  const ids = view?.episodes.map((e) => e.id) ?? [];
  if (!view || ids.length === 0) return null;
  const db = database();
  const latest = db
    .selectDistinctOn([diaryEntries.episodeId, diaryEntries.userId], { episodeId: diaryEntries.episodeId, rating: diaryEntries.rating })
    .from(diaryEntries)
    .where(and(inArray(diaryEntries.episodeId, ids), isNotNull(diaryEntries.rating)))
    .orderBy(diaryEntries.episodeId, diaryEntries.userId, desc(diaryEntries.createdAt))
    .as("latest");
  const rows = await db.select({ episodeId: latest.episodeId, average: avg(latest.rating).mapWith(Number) }).from(latest).groupBy(latest.episodeId);
  const averages: Partial<Record<number, number>> = Object.fromEntries(rows.flatMap((row) => (row.episodeId === null ? [] : [[row.episodeId, row.average] as const])));
  return { view, averages };
}
