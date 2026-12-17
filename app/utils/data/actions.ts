"use server";

import { db, getCurrentUser } from "./db";

export type ActionResult = { ok: true } | { ok: false; reason: "signed-out" | "invalid" | "failed" | "review-failed" };

const MAX_COMMENT_LENGTH = 10_000;

const isId = (value: unknown): value is number => typeof value === "number" && Number.isInteger(value) && value > 0;
const isRating = (value: unknown, min: number): value is number => typeof value === "number" && Number.isInteger(value) && value >= min && value <= 10;
const isBool = (value: unknown): value is boolean => typeof value === "boolean";
const isDate = (value: unknown) => typeof value === "string" && !Number.isNaN(Date.parse(value));

type Choices = { saved: boolean; watched: boolean; liked: boolean };

/** Saves the signed-in user's Save / Watched / Like choices for a show. */
export async function setShowChoices(showId: number, choices: Choices): Promise<ActionResult> {
  if (!isId(showId) || !isBool(choices.saved) || !isBool(choices.watched) || !isBool(choices.liked)) return { ok: false, reason: "invalid" };
  const user = await getCurrentUser();
  if (!user) return { ok: false, reason: "signed-out" };

  const supabase = await db();
  const { error } = await supabase
    .from("show_interaction")
    .upsert({ show_id: showId, user_id: user.id, saved: choices.saved, watched: choices.watched, liked: choices.liked }, { onConflict: "show_id,user_id" });
  if (error) {
    console.error("setShowChoices:", error.message);
    return { ok: false, reason: "failed" };
  }
  return { ok: true };
}

/** Saves the signed-in user's star rating (1 to 10 half-stars) for a show. */
export async function rateShow(showId: number, rating: number): Promise<ActionResult> {
  if (!isId(showId) || !isRating(rating, 1)) return { ok: false, reason: "invalid" };
  const user = await getCurrentUser();
  if (!user) return { ok: false, reason: "signed-out" };

  const supabase = await db();
  const { error } = await supabase.from("reviews").upsert({ show_id: showId, user_id: user.id, rating }, { onConflict: "show_id,user_id" });
  if (error) {
    console.error("rateShow:", error.message);
    return { ok: false, reason: "failed" };
  }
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

/** Marks a show watched and, when there is a rating or comment, saves the review. */
export async function logWatch(log: WatchLog): Promise<ActionResult> {
  const valid =
    isId(log.showId) &&
    isBool(log.saved) &&
    isBool(log.liked) &&
    isRating(log.rating, 0) &&
    (log.comment === null || (typeof log.comment === "string" && log.comment.length <= MAX_COMMENT_LENGTH)) &&
    (log.watchedAt === null || isDate(log.watchedAt)) &&
    (log.seasonsWatched === null || (Array.isArray(log.seasonsWatched) && log.seasonsWatched.every(isId)));
  if (!valid) return { ok: false, reason: "invalid" };

  const user = await getCurrentUser();
  if (!user) return { ok: false, reason: "signed-out" };

  const supabase = await db();
  const { error: interactionError } = await supabase
    .from("show_interaction")
    .upsert({ show_id: log.showId, user_id: user.id, saved: log.saved, watched: true, liked: log.liked }, { onConflict: "show_id,user_id" });
  if (interactionError) {
    console.error("logWatch:", interactionError.message);
    return { ok: false, reason: "failed" };
  }

  if (log.rating > 0 || log.comment !== null) {
    const { error: reviewError } = await supabase.from("reviews").upsert(
      {
        show_id: log.showId,
        user_id: user.id,
        rating: log.rating,
        comment: log.comment,
        watched_at: log.watchedAt,
        seasons_watched: log.seasonsWatched,
      },
      { onConflict: "show_id,user_id" },
    );
    if (reviewError) {
      console.error("logWatch:", reviewError.message);
      return { ok: false, reason: "review-failed" };
    }
  }
  return { ok: true };
}
