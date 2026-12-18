import "server-only";
import { cache } from "react";
import { and, desc, eq, isNotNull, type SQL } from "drizzle-orm";
import { database } from "../db";
import { diaryEntries, profiles, shows } from "../db/schema";
import { imageUrl } from "../tmdb/client";
import { MAX_ID } from "../show";

const validId = (id: number) => Number.isInteger(id) && id > 0 && id <= MAX_ID;

// A review is a diary entry with written text.

async function selectReviews(where: SQL | undefined, limit?: number) {
  const query = database()
    .select({
      id: diaryEntries.id,
      userId: diaryEntries.userId,
      rating: diaryEntries.rating,
      comment: diaryEntries.review,
      createdAt: diaryEntries.createdAt,
      username: profiles.username,
      avatarUrl: profiles.avatarUrl,
      showId: shows.tmdbId,
      showName: shows.name,
      posterPath: shows.posterPath,
      firstAirDate: shows.firstAirDate,
    })
    .from(diaryEntries)
    .innerJoin(profiles, eq(profiles.userId, diaryEntries.userId))
    .innerJoin(shows, eq(shows.tmdbId, diaryEntries.showId))
    .where(and(isNotNull(diaryEntries.review), where))
    .orderBy(desc(diaryEntries.createdAt));
  const rows = limit === undefined ? await query : await query.limit(limit);

  return rows.map((r) => ({
    id: r.id,
    show_id: r.showId,
    user_id: r.userId,
    rating: r.rating ?? 0,
    comment: r.comment,
    created_at: r.createdAt.toISOString(),
    users: { username: r.username, profile_picture: r.avatarUrl },
    shows: { show_id: r.showId, name: r.showName, img_vertical: imageUrl(r.posterPath), release_year: r.firstAirDate ? Number(r.firstAirDate.slice(0, 4)) : null },
  }));
}

export type Review = Awaited<ReturnType<typeof selectReviews>>[number];

/** Newest reviews across all shows, optionally one per user. */
export const getReviews = cache(async ({ limit, uniquePerUser = false }: { limit: number; uniquePerUser?: boolean }) => {
  const rows = await selectReviews(undefined, uniquePerUser ? limit * 4 : limit);
  if (!uniquePerUser) return rows;
  const seen = new Set<string>();
  return rows
    .filter((r) => {
      if (seen.has(r.user_id)) return false;
      seen.add(r.user_id);
      return true;
    })
    .slice(0, limit);
});

/** The few newest reviews shown on a show's page. */
export async function getShowReviewsPreview(showId: number) {
  if (!validId(showId)) return [];
  return selectReviews(eq(diaryEntries.showId, showId), 4);
}

/** Every review of a show, newest first. */
export async function getShowReviews(showId: number) {
  if (!validId(showId)) return [];
  return selectReviews(eq(diaryEntries.showId, showId));
}

/** A user's newest reviews. */
export function getUserReviews(userId: string, limit: number) {
  return selectReviews(eq(diaryEntries.userId, userId), limit);
}

export async function getReviewById(id: number) {
  if (!validId(id)) return null;
  return (await selectReviews(eq(diaryEntries.id, id))).at(0) ?? null;
}
