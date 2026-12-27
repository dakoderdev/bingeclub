"use server";

import { and, desc, eq, inArray, isNull } from "drizzle-orm";
import { database } from "../db";
import { diaryEntries } from "../db/schema";
import type { ActionResult } from "./actions";
import { getCurrentUser } from "./db";
import { dropOrphanRatings, hasTicked, loadSeason, tickAiredEpisodes } from "./progress";
import { spreadRating } from "./spread";
import { isBool, isId, isRating, isSeasonNumber, isWatchDate, prepareWrite } from "./write";

async function start(showId: number, seasonNumber: number) {
  if (!isId(showId) || !isSeasonNumber(seasonNumber)) return { error: "invalid" as const };
  const user = await prepareWrite(showId);
  if (!user) return { error: "signed-out" as const };
  const season = await loadSeason(showId, seasonNumber);
  if (!season) return { error: "invalid" as const };
  return { error: null, user, season };
}

/** Ticks an episode off, undated unless told when, or removes its watches that have no written review. */
export async function setEpisodeWatched(showId: number, seasonNumber: number, episodeId: number, watched: boolean, watchedOn: string | null = null): Promise<ActionResult> {
  if (!isId(episodeId) || !isBool(watched) || (watchedOn !== null && !isWatchDate(watchedOn))) return { ok: false, reason: "invalid" };
  const ready = await start(showId, seasonNumber);
  if (ready.error) return { ok: false, reason: ready.error };
  if (!ready.season.episodes.some((e) => e.id === episodeId)) return { ok: false, reason: "invalid" };

  const db = database();
  const mine = and(eq(diaryEntries.userId, ready.user.id), eq(diaryEntries.episodeId, episodeId));
  if (!watched) {
    await db.delete(diaryEntries).where(and(mine, isNull(diaryEntries.review)));
    await dropOrphanRatings(ready.user.id, showId);
  } else if ((await db.select({ id: diaryEntries.id }).from(diaryEntries).where(mine).limit(1)).length === 0) await db.insert(diaryEntries).values({ userId: ready.user.id, showId, episodeId, watchedOn });
  return { ok: true };
}

/** Changes when the user's latest watch of an episode was. */
export async function setEpisodeDate(episodeId: number, watchedOn: string): Promise<ActionResult> {
  if (!isId(episodeId) || !isWatchDate(watchedOn)) return { ok: false, reason: "invalid" };
  const user = await getCurrentUser();
  if (!user) return { ok: false, reason: "signed-out" };

  const db = database();
  const latest = (await db.select({ id: diaryEntries.id }).from(diaryEntries).where(and(eq(diaryEntries.userId, user.id), eq(diaryEntries.episodeId, episodeId))).orderBy(desc(diaryEntries.createdAt)).limit(1)).at(0);
  if (!latest) return { ok: false, reason: "not-watched" };
  await db.update(diaryEntries).set({ watchedOn }).where(eq(diaryEntries.id, latest.id));
  return { ok: true };
}

/** Ticks off every aired episode of a season, or unticks its episodes that have no written review. */
export async function setSeasonWatched(showId: number, seasonNumber: number, watched: boolean): Promise<ActionResult> {
  if (!isBool(watched)) return { ok: false, reason: "invalid" };
  const ready = await start(showId, seasonNumber);
  if (ready.error) return { ok: false, reason: ready.error };
  const { user, season } = ready;
  const ids = season.episodes.map((e) => e.id);

  if (watched) {
    await tickAiredEpisodes(user.id, showId, [seasonNumber]);
    return { ok: true };
  }
  if (ids.length > 0) await database().delete(diaryEntries).where(and(eq(diaryEntries.userId, user.id), inArray(diaryEntries.episodeId, ids), isNull(diaryEntries.review)));
  await dropOrphanRatings(user.id, showId);
  return { ok: true };
}

/**
 * Rates a season, or one episode of it when episodeId is given, on the latest entry for it or a new undated one.
 * A season needs one of its episodes ticked; an episode needs to be ticked itself.
 */
export async function rateSeasonOrEpisode(showId: number, seasonNumber: number, episodeId: number | null, rating: number): Promise<ActionResult> {
  if (!isRating(rating, 1) || (episodeId !== null && !isId(episodeId))) return { ok: false, reason: "invalid" };
  const ready = await start(showId, seasonNumber);
  if (ready.error) return { ok: false, reason: ready.error };
  const { user, season } = ready;
  if (episodeId !== null && !season.episodes.some((e) => e.id === episodeId)) return { ok: false, reason: "invalid" };

  const db = database();
  const target = episodeId === null ? and(eq(diaryEntries.seasonId, season.id), isNull(diaryEntries.episodeId)) : eq(diaryEntries.episodeId, episodeId);
  const latest = (await db.select({ id: diaryEntries.id }).from(diaryEntries).where(and(eq(diaryEntries.userId, user.id), target)).orderBy(desc(diaryEntries.createdAt)).limit(1)).at(0);
  if (latest) await db.update(diaryEntries).set({ rating }).where(eq(diaryEntries.id, latest.id));
  // Every episode entry is a tick, so an episode without one hasn't been watched.
  else if (episodeId !== null || !(await hasTicked(user.id, showId, season.id))) return { ok: false, reason: "not-watched" };
  else await db.insert(diaryEntries).values({ userId: user.id, showId, seasonId: season.id, rating });
  if (episodeId === null) await spreadRating(user.id, showId, seasonNumber, rating);
  return { ok: true };
}
