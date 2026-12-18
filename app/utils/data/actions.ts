"use server";

import { and, desc, eq, isNull } from "drizzle-orm";
import { database } from "../db";
import { diaryEntries, library, seasons } from "../db/schema";
import { airedSeasonCount, fetchShow } from "../tmdb/client";
import { ensureSeason } from "./catalog";
import { getCurrentUser } from "./db";
import { tickAiredEpisodes } from "./progress";
import { isBool, isId, isRating, prepareWrite } from "./write";

export type ActionResult = { ok: true } | { ok: false; reason: "signed-out" | "invalid" | "failed" | "review-failed" };

const MAX_COMMENT_LENGTH = 10_000;

/** A YYYY-MM-DD date no later than tomorrow (UTC), so every time zone's "today" passes. */
const isWatchDate = (value: unknown): value is string => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(value))) return false;
  return value >= "1900-01-01" && Date.parse(value) <= Date.now() + 24 * 60 * 60 * 1000;
};

const showLevel = (userId: string, showId: number) => and(eq(diaryEntries.userId, userId), eq(diaryEntries.showId, showId), isNull(diaryEntries.seasonId), isNull(diaryEntries.episodeId));

type Choices = { saved: boolean; watched: boolean; liked: boolean };

/**
 * Saves Save / Watched / Like for a show. Turning Watched on adds an undated entry;
 * turning it off removes the entries without a written review.
 */
export async function setShowChoices(showId: number, choices: Choices): Promise<ActionResult> {
  if (!isId(showId) || !isBool(choices.saved) || !isBool(choices.watched) || !isBool(choices.liked)) return { ok: false, reason: "invalid" };
  const user = await prepareWrite(showId);
  if (!user) return { ok: false, reason: "signed-out" };

  await database().transaction(async (tx) => {
    await tx
      .insert(library)
      .values({ userId: user.id, showId, saved: choices.saved, liked: choices.liked })
      .onConflictDoUpdate({ target: [library.userId, library.showId], set: { saved: choices.saved, liked: choices.liked } });

    const mine = and(eq(diaryEntries.userId, user.id), eq(diaryEntries.showId, showId));
    if (!choices.watched) {
      await tx.delete(diaryEntries).where(and(mine, isNull(diaryEntries.review)));
      return;
    }
    const existing = await tx.select({ id: diaryEntries.id }).from(diaryEntries).where(mine).limit(1);
    if (existing.length === 0) await tx.insert(diaryEntries).values({ userId: user.id, showId });
  });
  return { ok: true };
}

/** Sets the rating (1 to 10 half-stars) on the user's latest entry for the show, or adds an undated one. */
export async function rateShow(showId: number, rating: number): Promise<ActionResult> {
  if (!isId(showId) || !isRating(rating, 1)) return { ok: false, reason: "invalid" };
  const user = await prepareWrite(showId);
  if (!user) return { ok: false, reason: "signed-out" };

  const db = database();
  const latest = (await db.select({ id: diaryEntries.id }).from(diaryEntries).where(showLevel(user.id, showId)).orderBy(desc(diaryEntries.createdAt)).limit(1)).at(0);
  if (latest) await db.update(diaryEntries).set({ rating }).where(eq(diaryEntries.id, latest.id));
  else await db.insert(diaryEntries).values({ userId: user.id, showId, rating });
  return { ok: true };
}

/** Deletes one of the user's own diary entries, with its rating and review. */
export async function deleteEntry(entryId: number): Promise<ActionResult> {
  if (!isId(entryId)) return { ok: false, reason: "invalid" };
  const user = await getCurrentUser();
  if (!user) return { ok: false, reason: "signed-out" };

  await database().delete(diaryEntries).where(and(eq(diaryEntries.id, entryId), eq(diaryEntries.userId, user.id)));
  return { ok: true };
}

type WatchLog = {
  showId: number;
  saved: boolean;
  liked: boolean;
  rating: number;
  comment: string | null;
  watchedAt: string | null;
  seasonsWatched: number[] | null;
};

/**
 * Adds a new diary entry for a watch or rewatch. Watching only some seasons adds one entry
 * per season, with the rating and review on the last one. Finishing the show adds a show
 * entry with the rating and review, plus an entry per season. Either way, the logged
 * seasons' aired episodes are ticked off.
 */
export async function logWatch(log: WatchLog): Promise<ActionResult> {
  const valid =
    isId(log.showId) &&
    isBool(log.saved) &&
    isBool(log.liked) &&
    isRating(log.rating, 0) &&
    (log.comment === null || (typeof log.comment === "string" && log.comment.length <= MAX_COMMENT_LENGTH)) &&
    (log.watchedAt === null || isWatchDate(log.watchedAt)) &&
    (log.seasonsWatched === null || (Array.isArray(log.seasonsWatched) && log.seasonsWatched.length <= 100 && log.seasonsWatched.every(isId)));
  if (!valid) return { ok: false, reason: "invalid" };

  const user = await prepareWrite(log.showId);
  if (!user) return { ok: false, reason: "signed-out" };

  const airedSeasons = airedSeasonCount((await fetchShow(log.showId)).seasons);
  const picked = [...new Set(log.seasonsWatched ?? [])].filter((n) => n <= airedSeasons).sort((a, b) => a - b);
  const finished = picked.length > 0 && picked.length >= airedSeasons;
  const wholeShow = picked.length === 0 || finished;
  // Finishing the show counts every season toward progress; the rating and review stay on the show entry.
  if (picked.length > 0) await Promise.all(picked.map((n) => ensureSeason(log.showId, n)));

  const db = database();
  const seasonIds = picked.length === 0
    ? []
    : (await db.select({ id: seasons.tmdbId, number: seasons.number }).from(seasons).where(eq(seasons.showId, log.showId))).filter((s) => picked.includes(s.number)).sort((a, b) => a.number - b.number).map((s) => s.id);

  const base = { userId: user.id, showId: log.showId, watchedOn: log.watchedAt };
  const verdict = { rating: log.rating > 0 ? log.rating : null, review: log.comment?.trim() || null };
  const entries = finished
    ? [{ ...base, ...verdict }, ...seasonIds.map((seasonId) => ({ ...base, seasonId }))]
    : wholeShow
      ? [{ ...base, ...verdict }]
      : seasonIds.map((seasonId, i) => ({ ...base, seasonId, ...(i === seasonIds.length - 1 ? verdict : {}) }));

  await db.transaction(async (tx) => {
    await tx
      .insert(library)
      .values({ userId: user.id, showId: log.showId, saved: log.saved, liked: log.liked })
      .onConflictDoUpdate({ target: [library.userId, library.showId], set: { saved: log.saved, liked: log.liked } });
    await tx.insert(diaryEntries).values(entries);
  });
  // Logged seasons count toward progress through their episodes.
  if (picked.length > 0) await tickAiredEpisodes(user.id, log.showId, picked, base.watchedOn);
  return { ok: true };
}
