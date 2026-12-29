"use server";

import { and, desc, eq, isNotNull, isNull, sql } from "drizzle-orm";
import { refresh, revalidatePath } from "next/cache";
import { database } from "../db";
import { diaryEntries, follows, library, notifications, reviewLikes } from "../db/schema";
import { airedSeasonNumbers } from "../tmdb/aired";
import { fetchShow } from "../tmdb/client";
import { ensureProfile, getCurrentUser, hasProfile } from "./db";
import { dropOrphanRatings, hasTicked, loadSeason, tickLoadedEpisodes, tickWholeShow } from "./progress";
import { onlySeasonNumber, seasonNumberOf, spreadRating, spreadRatingToSeason } from "./spread";
import { isBool, isId, isRating, isWatchDate, prepareWrite } from "./write";

export type ActionResult = { ok: true } | { ok: false; reason: "signed-out" | "invalid" | "failed" | "review-failed" | "not-watched" | "taken" };

const MAX_COMMENT_LENGTH = 10_000;

const showLevel = (userId: string, showId: number) => and(eq(diaryEntries.userId, userId), eq(diaryEntries.showId, showId), isNull(diaryEntries.seasonId), isNull(diaryEntries.episodeId));

type Choices = { saved: boolean; liked: boolean };

/** Set one library flag without changing the other. Repeated clicks are idempotent. */
export async function setPosterChoice(showId: number, key: unknown, value: boolean): Promise<ActionResult> {
  if (!isId(showId) || !isBool(value) || (key !== "liked" && key !== "saved")) return { ok: false, reason: "invalid" };
  const user = await prepareWrite(showId);
  if (!user) return { ok: false, reason: "signed-out" };
  const flag = key === "liked" ? { liked: value } : { saved: value };
  await database().insert(library).values({ userId: user.id, showId, ...flag })
    .onConflictDoUpdate({ target: [library.userId, library.showId], set: flag });
  return { ok: true };
}

/** Takes a show off the home page's shows in progress, or puts it back. What was logged stays. */
export async function setNotWatching(showId: number, notWatching: boolean): Promise<ActionResult> {
  if (!isId(showId) || !isBool(notWatching)) return { ok: false, reason: "invalid" };
  const user = await prepareWrite(showId);
  if (!user) return { ok: false, reason: "signed-out" };
  // The database's clock, since it's compared with when entries were created.
  const notWatchingAt = notWatching ? sql`now()` : null;
  await database().insert(library).values({ userId: user.id, showId, notWatchingAt })
    .onConflictDoUpdate({ target: [library.userId, library.showId], set: { notWatchingAt } });
  refresh();
  return { ok: true };
}

/** Saves Save and Like for a show. */
export async function setShowChoices(showId: number, choices: Choices): Promise<ActionResult> {
  if (!isId(showId) || !isBool(choices.saved) || !isBool(choices.liked)) return { ok: false, reason: "invalid" };
  const user = await prepareWrite(showId);
  if (!user) return { ok: false, reason: "signed-out" };

  await database()
    .insert(library)
    .values({ userId: user.id, showId, saved: choices.saved, liked: choices.liked })
    .onConflictDoUpdate({ target: [library.userId, library.showId], set: { saved: choices.saved, liked: choices.liked } });
  return { ok: true };
}

/**
 * Marks the show watched by ticking every aired episode, or unmarks it by removing
 * every entry for it that has no written review, ticks and ratings included.
 */
export async function setShowWatched(showId: number, watched: boolean): Promise<ActionResult> {
  if (!isId(showId) || !isBool(watched)) return { ok: false, reason: "invalid" };
  const user = await prepareWrite(showId);
  if (!user) return { ok: false, reason: "signed-out" };

  if (watched) await tickWholeShow(user.id, showId);
  else await database().delete(diaryEntries).where(and(eq(diaryEntries.userId, user.id), eq(diaryEntries.showId, showId), isNull(diaryEntries.review)));
  return { ok: true };
}

/** Sets the rating (1 to 10 half-stars) on the user's latest entry for the show, or adds an undated one. Needs a ticked episode. */
export async function rateShow(showId: number, rating: number): Promise<ActionResult> {
  if (!isId(showId) || !isRating(rating, 1)) return { ok: false, reason: "invalid" };
  const user = await prepareWrite(showId);
  if (!user) return { ok: false, reason: "signed-out" };
  if (!(await hasTicked(user.id, showId))) return { ok: false, reason: "not-watched" };

  const db = database();
  const latest = (await db.select({ id: diaryEntries.id }).from(diaryEntries).where(showLevel(user.id, showId)).orderBy(desc(diaryEntries.createdAt)).limit(1)).at(0);
  if (latest) await db.update(diaryEntries).set({ rating }).where(eq(diaryEntries.id, latest.id));
  else await db.insert(diaryEntries).values({ userId: user.id, showId, rating });
  await spreadRating(user.id, showId, null, rating);
  return { ok: true };
}

/** Deletes one of the user's own diary entries, with its rating and review. */
export async function deleteEntry(entryId: number): Promise<ActionResult> {
  if (!isId(entryId)) return { ok: false, reason: "invalid" };
  const user = await getCurrentUser();
  if (!user) return { ok: false, reason: "signed-out" };

  const removed = await database()
    .delete(diaryEntries)
    .where(and(eq(diaryEntries.id, entryId), eq(diaryEntries.userId, user.id)))
    .returning({ showId: diaryEntries.showId, episodeId: diaryEntries.episodeId });
  // Deleting a rated episode unticks it.
  const gone = removed.at(0);
  if (gone && gone.episodeId !== null) await dropOrphanRatings(user.id, gone.showId);
  revalidatePath("/");
  return { ok: true };
}

/**
 * Changes the text and rating of one of the user's own reviews; 0 removes the rating.
 * Adding a rating to a review that had none needs a ticked episode.
 */
export async function editReview(entryId: number, text: string, rating: number, containsSpoilers: boolean): Promise<ActionResult> {
  if (!isId(entryId) || !isRating(rating, 0) || !isBool(containsSpoilers) || typeof text !== "string" || !text.trim() || text.length > MAX_COMMENT_LENGTH) return { ok: false, reason: "invalid" };
  const user = await getCurrentUser();
  if (!user) return { ok: false, reason: "signed-out" };

  const db = database();
  const mine = and(eq(diaryEntries.id, entryId), eq(diaryEntries.userId, user.id), isNotNull(diaryEntries.review));
  const entry = (await db.select({ showId: diaryEntries.showId, seasonId: diaryEntries.seasonId, episodeId: diaryEntries.episodeId, rating: diaryEntries.rating }).from(diaryEntries).where(mine)).at(0);
  if (!entry) return { ok: false, reason: "invalid" };
  if (rating > 0 && entry.rating === null && !(await hasTicked(user.id, entry.showId, entry.seasonId))) return { ok: false, reason: "not-watched" };

  await db.update(diaryEntries).set({ review: text.trim(), rating: rating > 0 ? rating : null, containsSpoilers }).where(mine);
  revalidatePath("/");
  if (rating > 0 && entry.episodeId === null) {
    const number = entry.seasonId === null ? null : await seasonNumberOf(entry.seasonId);
    if (number !== undefined) await spreadRating(user.id, entry.showId, number, rating);
  }
  return { ok: true };
}

export async function setReviewLiked(reviewId: number, liked: boolean): Promise<ActionResult> {
  if (!isId(reviewId) || !isBool(liked)) return { ok: false, reason: "invalid" };
  const user = await getCurrentUser();
  if (!user) return { ok: false, reason: "signed-out" };
  await ensureProfile(user);
  const db = database();
  return db.transaction(async (tx) => {
    const review = (await tx.select({ authorId: diaryEntries.userId }).from(diaryEntries)
      .where(and(eq(diaryEntries.id, reviewId), isNotNull(diaryEntries.review))).for("key share")).at(0);
    if (!review) return { ok: false, reason: "invalid" };

    if (liked) {
      const inserted = await tx.insert(reviewLikes).values({ userId: user.id, reviewId })
        .onConflictDoNothing().returning({ reviewId: reviewLikes.reviewId });
      if (inserted.length > 0 && review.authorId !== user.id) {
        await tx.insert(notifications).values({ recipientId: review.authorId, actorId: user.id, reviewId });
      }
    } else {
      await tx.delete(reviewLikes).where(and(eq(reviewLikes.userId, user.id), eq(reviewLikes.reviewId, reviewId)));
    }
    return { ok: true };
  });
}

/** Follows or unfollows someone. Repeated clicks are idempotent. */
export async function setFollowing(userId: string, following: boolean): Promise<ActionResult> {
  if (typeof userId !== "string" || !isBool(following)) return { ok: false, reason: "invalid" };
  const user = await getCurrentUser();
  if (!user) return { ok: false, reason: "signed-out" };
  if (user.id === userId || !(await hasProfile(userId))) return { ok: false, reason: "invalid" };
  await ensureProfile(user);
  const db = database();
  if (following) {
    await db.transaction(async (tx) => {
      const inserted = await tx.insert(follows).values({ followerId: user.id, followedId: userId })
        .onConflictDoNothing().returning({ followedId: follows.followedId });
      if (inserted.length > 0) {
        await tx.insert(notifications).values({ recipientId: userId, actorId: user.id });
      }
    });
  } else {
    await db.delete(follows).where(and(eq(follows.followerId, user.id), eq(follows.followedId, userId)));
  }
  refresh();
  return { ok: true };
}

export async function markNotificationsRead(accountId: string): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user || user.id !== accountId) return { ok: false, reason: "signed-out" };
  await database().update(notifications).set({ readAt: new Date() })
    .where(and(eq(notifications.recipientId, user.id), isNull(notifications.readAt)));
  return { ok: true };
}

type WatchLog = {
  showId: number;
  saved: boolean;
  liked: boolean;
  rating: number;
  comment: string | null;
  containsSpoilers: boolean;
  watchedAt: string | null;
  seasonsWatched: number[] | null;
};

/**
 * Adds a new diary entry for a watch or rewatch. Watching only some seasons adds one entry
 * per season, with the rating and review on the last one, and ticks their aired episodes.
 * Finishing the show adds a show entry and ticks every aired episode. Logging the show
 * without naming seasons needs an episode ticked already.
 */
export async function logWatch(log: WatchLog): Promise<ActionResult> {
  const valid =
    isId(log.showId) &&
    isBool(log.saved) &&
    isBool(log.liked) &&
    isRating(log.rating, 0) &&
    isBool(log.containsSpoilers) &&
    (log.comment === null || (typeof log.comment === "string" && log.comment.length <= MAX_COMMENT_LENGTH)) &&
    (log.watchedAt === null || isWatchDate(log.watchedAt)) &&
    (log.seasonsWatched === null || (Array.isArray(log.seasonsWatched) && log.seasonsWatched.length <= 100 && log.seasonsWatched.every(isId)));
  if (!valid) return { ok: false, reason: "invalid" };

  const user = await prepareWrite(log.showId);
  if (!user) return { ok: false, reason: "signed-out" };

  const requested = log.seasonsWatched ?? [];
  const show = requested.length > 0 || log.rating > 0 ? await fetchShow(log.showId) : null;
  const aired = show ? airedSeasonNumbers(show) : [];
  const picked = [...new Set(requested)].filter((n) => aired.includes(n)).sort((a, b) => a - b);
  if (picked.length === 0 && !(await hasTicked(user.id, log.showId))) return { ok: false, reason: "not-watched" };

  const loaded = await Promise.all(picked.map(async (number) => {
    const season = await loadSeason(log.showId, number);
    if (!season) throw new Error(`Could not load season ${number.toString()} for show ${log.showId.toString()}`);
    return season;
  }));
  const seasonLog = picked.length > 0 && picked.length < aired.length;
  const seasonIds = seasonLog ? loaded.map((season) => season.id) : [];

  const base = { userId: user.id, showId: log.showId, watchedOn: log.watchedAt };
  const verdict = { rating: log.rating > 0 ? log.rating : null, review: log.comment?.trim() || null, containsSpoilers: Boolean(log.comment?.trim()) && log.containsSpoilers };
  const entries = seasonIds.length === 0 ? [{ ...base, ...verdict }] : seasonIds.map((seasonId, i) => ({ ...base, seasonId, ...(i === seasonIds.length - 1 ? verdict : {}) }));
  const ratingSeasonNumber = seasonLog ? picked.at(-1) : onlySeasonNumber(show?.seasons ?? []);
  const ratingSeason = verdict.rating !== null && ratingSeasonNumber != null
    ? loaded[picked.indexOf(ratingSeasonNumber)] ?? await loadSeason(log.showId, ratingSeasonNumber)
    : null;

  await database().transaction(async (tx) => {
    await tx
      .insert(library)
      .values({ userId: user.id, showId: log.showId, saved: log.saved, liked: log.liked })
      .onConflictDoUpdate({ target: [library.userId, library.showId], set: { saved: log.saved, liked: log.liked } });
    await tx.insert(diaryEntries).values(entries);
    if (show) await tickLoadedEpisodes(tx, user.id, show, loaded, base.watchedOn);
    if (ratingSeason && verdict.rating !== null) await spreadRatingToSeason(tx, user.id, log.showId, ratingSeason, !seasonLog, verdict.rating);
  });
  revalidatePath("/");
  return { ok: true };
}
