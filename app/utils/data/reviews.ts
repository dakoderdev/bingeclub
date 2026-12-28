import "server-only";
import { cache } from "react";
import { and, count, desc, eq, inArray, isNotNull, type SQL, type SQLWrapper, or } from "drizzle-orm";
import { database } from "../db";
import { diaryEntries, episodes, profiles, reviewLikes, seasons, shows } from "../db/schema";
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
      containsSpoilers: diaryEntries.containsSpoilers,
      createdAt: diaryEntries.createdAt,
      username: profiles.username,
      avatarUrl: profiles.avatarUrl,
      showId: shows.tmdbId,
      showName: shows.name,
      posterPath: shows.posterPath,
      firstAirDate: shows.firstAirDate,
      season: seasons.number,
    })
    .from(diaryEntries)
    .innerJoin(profiles, eq(profiles.userId, diaryEntries.userId))
    .innerJoin(shows, eq(shows.tmdbId, diaryEntries.showId))
    .leftJoin(episodes, eq(episodes.tmdbId, diaryEntries.episodeId))
    .leftJoin(seasons, or(eq(seasons.tmdbId, diaryEntries.seasonId), eq(seasons.tmdbId, episodes.seasonId)))
    .where(and(isNotNull(diaryEntries.review), where))
    .orderBy(desc(diaryEntries.createdAt));
  const rows = limit === undefined ? await query : await query.limit(limit);

  return rows.map((r) => ({
    id: r.id,
    show_id: r.showId,
    /** Empty for a review of the whole show. */
    season: r.season,
    user_id: r.userId,
    rating: r.rating ?? 0,
    comment: r.comment,
    contains_spoilers: r.containsSpoilers,
    created_at: r.createdAt.toISOString(),
    users: { username: r.username, profile_picture: r.avatarUrl },
    shows: { show_id: r.showId, name: r.showName, img_vertical: imageUrl(r.posterPath), release_year: r.firstAirDate ? Number(r.firstAirDate.slice(0, 4)) : null },
  }));
}

export type Review = Awaited<ReturnType<typeof selectReviews>>[number];

/** Newest reviews across all shows, optionally one per user. */
export const getReviews = cache(async ({ limit, uniquePerUser = false, excludeSpoilers = false }: { limit: number; uniquePerUser?: boolean; excludeSpoilers?: boolean }) => {
  const rows = await selectReviews(excludeSpoilers ? eq(diaryEntries.containsSpoilers, false) : undefined, uniquePerUser ? limit * 4 : limit);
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

/** A user's reviews, newest first. */
export function getUserReviews(userId: string, limit?: number) {
  return selectReviews(eq(diaryEntries.userId, userId), limit);
}

/** Newest reviews by any of the given users. */
export function getReviewsByUsers(userIds: SQLWrapper, limit: number) {
  return selectReviews(inArray(diaryEntries.userId, userIds), limit);
}

export async function countUserReviews(userId: string) {
  const rows = await database().select({ count: count() }).from(diaryEntries).where(and(eq(diaryEntries.userId, userId), isNotNull(diaryEntries.review)));
  return rows[0]?.count ?? 0;
}

export const getReviewById = cache(async (id: number) => {
  if (!validId(id)) return null;
  return (await selectReviews(eq(diaryEntries.id, id))).at(0) ?? null;
});

export async function getReviewLikes(reviewId: number, userId: string | null) {
  const db = database();
  const [totals, own] = await Promise.all([
    db.select({ count: count() }).from(reviewLikes).where(eq(reviewLikes.reviewId, reviewId)),
    userId ? db.select({ reviewId: reviewLikes.reviewId }).from(reviewLikes).where(and(eq(reviewLikes.reviewId, reviewId), eq(reviewLikes.userId, userId))).limit(1) : [],
  ]);
  return { count: totals[0]?.count ?? 0, liked: own.length > 0 };
}

export async function getReviewsLikes(reviewIds: number[], userId: string | null) {
  if (reviewIds.length === 0) return new Map<number, { count: number; liked: boolean }>();
  const db = database();
  const [totals, own] = await Promise.all([
    db.select({ reviewId: reviewLikes.reviewId, count: count() }).from(reviewLikes).where(inArray(reviewLikes.reviewId, reviewIds)).groupBy(reviewLikes.reviewId),
    userId ? db.select({ reviewId: reviewLikes.reviewId }).from(reviewLikes).where(and(inArray(reviewLikes.reviewId, reviewIds), eq(reviewLikes.userId, userId))) : [],
  ]);
  const liked = new Set(own.map((row) => row.reviewId));
  return new Map(totals.map((row) => [row.reviewId, { count: row.count, liked: liked.has(row.reviewId) }]));
}
