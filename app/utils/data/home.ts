import "server-only";
import { getTranslations } from "../i18n/server";
import { and, desc, eq, gt, inArray, isNull, max, or, sql } from "drizzle-orm";
import { database } from "../db";
import { diaryEntries, episodes, follows, library, profiles, seasons, shows } from "../db/schema";
import { airedEpisodeCount, fetchSeason, fetchShow, imageUrl, originalImageUrl, textlessBackdrop, type TmdbShow } from "../tmdb/client";
import { getReviews, getReviewsByUsers, type Review } from "./reviews";
import { timeAgo } from "../date";

/** The user's username, or null before their profile exists. */
export async function getUsername(userId: string) {
  return (await database().select({ username: profiles.username }).from(profiles).where(eq(profiles.userId, userId))).at(0)?.username ?? null;
}

const followedBy = (userId: string) => database().select({ id: follows.followedId }).from(follows).where(eq(follows.followerId, userId));

/** Where an entry sits in a show: the whole show, a season, or one episode. */
export type Scope = { season: number | null; episode: number | null };

export type FriendActivity = {
  key: string;
  user: { id: string; username: string; avatar: string | null };
  show: { show_id: number; name: string; img_vertical: string | null };
  at: string;
  /** How long ago, short: "5h". */
  ago: string;
  /** The newest rating in this burst of activity, and what it rated. */
  rating: { value: number; scope: Scope } | null;
  review: { id: number; spoilers: boolean } | null;
  /** The furthest episode ticked in this burst, and how many were ticked. */
  furthest: { season: number; episode: number } | null;
  episodes: number;
};

/**
 * What the people the user follows have done lately, one item per person and show, newest first.
 * Ticking a season writes a row per episode, so those rows fold into one item.
 */
export async function getFriendActivity(userId: string, limit = 6): Promise<FriendActivity[]> {
  const rows = await database()
    .select({
      id: diaryEntries.id,
      userId: diaryEntries.userId,
      showId: diaryEntries.showId,
      rating: diaryEntries.rating,
      review: diaryEntries.review,
      spoilers: diaryEntries.containsSpoilers,
      episodeId: diaryEntries.episodeId,
      createdAt: diaryEntries.createdAt,
      username: profiles.username,
      avatar: profiles.avatarUrl,
      showName: shows.name,
      posterPath: shows.posterPath,
      season: seasons.number,
      episode: episodes.number,
    })
    .from(diaryEntries)
    .innerJoin(profiles, eq(profiles.userId, diaryEntries.userId))
    .innerJoin(shows, eq(shows.tmdbId, diaryEntries.showId))
    .leftJoin(episodes, eq(episodes.tmdbId, diaryEntries.episodeId))
    .leftJoin(seasons, or(eq(seasons.tmdbId, diaryEntries.seasonId), eq(seasons.tmdbId, episodes.seasonId)))
    .where(inArray(diaryEntries.userId, followedBy(userId)))
    .orderBy(desc(diaryEntries.createdAt))
    .limit(400);

  const now = Date.now();
  const { locale } = await getTranslations();
  const items = new Map<string, FriendActivity>();
  for (const row of rows) {
    const key = `${row.userId}:${row.showId.toString()}`;
    let item = items.get(key);
    if (!item) {
      if (items.size >= limit) continue;
      item = {
        key,
        user: { id: row.userId, username: row.username, avatar: row.avatar },
        show: { show_id: row.showId, name: row.showName, img_vertical: imageUrl(row.posterPath, 342) },
        at: row.createdAt.toISOString(),
        ago: timeAgo(row.createdAt.toISOString(), now, locale),
        rating: null,
        review: null,
        furthest: null,
        episodes: 0,
      };
      items.set(key, item);
    }
    // Rows come newest first, so the first rating and review seen are the latest.
    if (row.rating !== null && !item.rating) item.rating = { value: row.rating, scope: { season: row.season, episode: row.episode } };
    if (row.review && !item.review) item.review = { id: row.id, spoilers: row.spoilers };
    if (row.episodeId !== null && row.season !== null && row.episode !== null && row.season > 0) {
      item.episodes++;
      const f = item.furthest;
      if (!f || row.season > f.season || (row.season === f.season && row.episode > f.episode)) item.furthest = { season: row.season, episode: row.episode };
    }
  }
  return [...items.values()];
}

/** Reviews by the people the user follows, newest first, one per person. */
export async function getFriendReviews(userId: string, limit = 3) {
  const reviews = await getReviewsByUsers(followedBy(userId), limit * 4);
  const seen = new Set<string>();
  return reviews.filter((r) => {
    if (seen.has(r.user_id)) return false;
    seen.add(r.user_id);
    return true;
  }).slice(0, limit);
}

export type ContinueItem = {
  show: { show_id: number; name: string; img_vertical: string | null };
  ticked: number;
  aired: number;
  /** The episode after the furthest one ticked, or null when caught up on what has aired. */
  next: { season: number; episode: number; id: number | null; name: string | null } | null;
  /** A wide frame from the next episode, or of the show when that episode has none. */
  still: string | null;
};

/** A wide image of a show without text on it, or null when TMDB has none or can't be reached. */
async function showStill(id: number) {
  try {
    const path = await textlessBackdrop(id);
    return path ? originalImageUrl(path) : null;
  } catch (error) {
    console.error(error);
    return null;
  }
}

/** A frame from the first season, so it's candid and spoils little. `seed` picks which episode. Falls back to the show's own image. */
async function firstSeasonStill(id: number, seed: number) {
  const season = await fetchSeason(id, 1).catch(() => null);
  const paths = season?.episodes.flatMap((e) => e.still_path ?? []) ?? [];
  return paths.length > 0 ? originalImageUrl(paths[seed % paths.length]) : showStill(id);
}

/** Pairs each review with a wide still of its show. */
export function withStills(reviews: Review[]) {
  return Promise.all(reviews.map(async (review) => ({ ...review, still: await firstSeasonStill(review.show_id, review.id) })));
}

export type QuotedReview = Awaited<ReturnType<typeof withStills>>[number];

/** The episode after season s, episode e, if it has aired. */
function nextEpisode(show: TmdbShow, season: number, episode: number) {
  const last = show.last_episode_to_air;
  const aired = (s: number, e: number) => !!last && (s < last.season_number || (s === last.season_number && e <= last.episode_number));
  const current = show.seasons.find((s) => s.season_number === season);
  const candidate = current && episode < current.episode_count ? { season, episode: episode + 1 } : { season: season + 1, episode: 1 };
  return aired(candidate.season, candidate.episode) ? candidate : null;
}

/** Shows the user has started and not finished, most recently watched first. Leaves out those marked as not watching, until another episode is logged. */
export async function getContinueWatching(userId: string, limit = 6): Promise<ContinueItem[]> {
  const db = database();
  const ticked = sql<number>`count(distinct ${episodes.tmdbId})`.mapWith(Number);
  const started = await db
    .select({ id: shows.tmdbId, name: shows.name, posterPath: shows.posterPath, ticked, last: max(diaryEntries.createdAt) })
    .from(diaryEntries)
    .innerJoin(shows, eq(shows.tmdbId, diaryEntries.showId))
    .innerJoin(episodes, eq(episodes.tmdbId, diaryEntries.episodeId))
    .innerJoin(seasons, eq(seasons.tmdbId, episodes.seasonId))
    .leftJoin(library, and(eq(library.userId, diaryEntries.userId), eq(library.showId, diaryEntries.showId)))
    .where(and(eq(diaryEntries.userId, userId), gt(seasons.number, 0)))
    .groupBy(shows.tmdbId, library.notWatchingAt)
    .having(or(isNull(library.notWatchingAt), gt(max(diaryEntries.createdAt), library.notWatchingAt)))
    .orderBy(desc(max(diaryEntries.createdAt)));
  if (started.length === 0) return [];

  // The furthest episode ticked in each show.
  const furthest = await db
    .selectDistinctOn([diaryEntries.showId], { showId: diaryEntries.showId, season: seasons.number, episode: episodes.number })
    .from(diaryEntries)
    .innerJoin(episodes, eq(episodes.tmdbId, diaryEntries.episodeId))
    .innerJoin(seasons, eq(seasons.tmdbId, episodes.seasonId))
    .where(and(eq(diaryEntries.userId, userId), gt(seasons.number, 0), inArray(diaryEntries.showId, started.map((s) => s.id))))
    .orderBy(diaryEntries.showId, desc(seasons.number), desc(episodes.number));
  const furthestById = new Map(furthest.map((f) => [f.showId, f]));

  const unfinished = async (s: (typeof started)[number]): Promise<ContinueItem | null> => {
    let show: TmdbShow;
    try {
      show = await fetchShow(s.id);
    } catch (error) {
      console.error(error);
      return null;
    }
    const aired = airedEpisodeCount(show);
    if (aired > 0 && s.ticked >= aired) return null;
    const f = furthestById.get(s.id);
    const upcoming = f ? nextEpisode(show, f.season, f.episode) : null;
    // The episode's id and title, so it can be ticked and rated from the home page.
    const episode = upcoming ? await fetchSeason(s.id, upcoming.season).then((season) => season.episodes.find((e) => e.episode_number === upcoming.episode) ?? null).catch(() => null) : null;
    return {
      show: { show_id: s.id, name: show.name, img_vertical: imageUrl(show.poster_path ?? s.posterPath, 342) },
      ticked: Math.min(s.ticked, aired || s.ticked),
      aired,
      next: upcoming ? { ...upcoming, id: episode?.id ?? null, name: episode?.name ?? null } : null,
      still: episode?.still_path ? originalImageUrl(episode.still_path) : await showStill(s.id),
    };
  };

  // Which shows are finished is only known from TMDB, so look through them a batch at a time until the row is full.
  const items: ContinueItem[] = [];
  for (let i = 0; i < started.length && items.length < limit; i += limit) {
    const batch = await Promise.all(started.slice(i, i + limit).map(unfinished));
    items.push(...batch.filter((item) => item !== null));
  }
  return items.slice(0, limit);
}

/** Recent reviewers worth following: not the user, and not anyone they follow already. */
export async function getSuggestedPeople(userId: string, limit = 4) {
  const reviews = await getReviews({ limit: limit * 3, uniquePerUser: true, excludeSpoilers: true });
  const followed = new Set((await followedBy(userId)).map((f) => f.id));
  return reviews.filter((r) => r.user_id !== userId && !followed.has(r.user_id)).slice(0, limit);
}
