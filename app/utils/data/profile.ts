import "server-only";
import { cache } from "react";
import { and, countDistinct, desc, eq, gt, isNotNull, isNull, max, sql } from "drizzle-orm";
import { database } from "../db";
import { diaryEntries, episodes, library, profileBanners, profiles, profileTopShows, seasons, shows } from "../db/schema";
import { airedEpisodeCount } from "../tmdb/aired";
import { fetchShow, imageUrl } from "../tmdb/client";
import { ensureProfile, getCurrentUser } from "./db";
import { getFollows } from "./follows";
import { getShowStill } from "./stills";
import { countUserReviews, getUserReviews } from "./reviews";
import type { ShowCard } from "./shows";
import { USERNAME_MAX } from "../username";

/** Profiles whose username contains the search, best match first. "@*" lists everyone, by name. */
export async function searchProfiles(query: string) {
  const everyone = query.trim() === "@*";
  const term = query.replace(/^@/, "").trim().toLowerCase();
  if (!term || term.length > USERNAME_MAX) return [];

  const username = sql`lower(${profiles.username})`;
  const columns = { userId: profiles.userId, username: profiles.username, avatarUrl: profiles.avatarUrl };
  if (everyone) return database().select(columns).from(profiles).orderBy(username);

  return database()
    .select(columns)
    .from(profiles)
    .where(sql`strpos(${username}, ${term}) > 0`)
    .orderBy(sql`case when ${username} = ${term} then 0 when strpos(${username}, ${term}) = 1 then 1 else 2 end`, profiles.username)
    .limit(12);
}

const card = (s: { id: number; name: string; posterPath: string | null; firstAirDate: string | null }): ShowCard => ({
  show_id: s.id,
  name: s.name,
  img_vertical: imageUrl(s.posterPath),
  release_year: s.firstAirDate ? Number(s.firstAirDate.slice(0, 4)) : null,
});

const showColumns = { id: shows.tmdbId, name: shows.name, posterPath: shows.posterPath, firstAirDate: shows.firstAirDate };

type Ticks = { season: number; count: number; furthest: number };
/** `at` is the furthest episode ticked; `aired` is 0 when TMDB can't be reached. */
export type WatchingShow = ShowCard & { ticked: number; aired: number; at: { season: number; episode: number } | null };

/** How far someone is in a show, from its seasons in order. Caught up on a show still airing counts as finished. */
async function getProgress(showId: number, ticks: Ticks[]) {
  const aired = await fetchShow(showId).then(airedEpisodeCount).catch((error: unknown) => {
    console.error(error);
    return 0;
  });
  const ticked = ticks.reduce((sum, season) => sum + season.count, 0);
  const last = ticks.at(-1);
  return { finished: aired > 0 && ticked >= aired, ticked, aired, at: last ? { season: last.season, episode: last.furthest } : null };
}

/** Who a profile belongs to, and the counts its pages share. */
export const getProfileHeader = cache(async (userId: string) => {
  const viewer = await getCurrentUser();
  // Your own profile exists as soon as you look at it.
  if (viewer?.id === userId) await ensureProfile(viewer);

  const [rows, reviewCount, follows] = await Promise.all([
    database().select().from(profiles).where(eq(profiles.userId, userId)),
    countUserReviews(userId),
    getFollows(userId, viewer?.id ?? null),
  ]);
  const profile = rows.at(0);
  return {
    viewerId: viewer?.id ?? null,
    profile: profile ? { username: profile.username, profile_picture: profile.avatarUrl, created_at: profile.createdAt.toISOString() } : null,
    reviewCount,
    follows,
  };
});

/** The show a profile's banner comes from, and its image. Decoration, so a failure leaves it out. */
export const getBanner = cache(async (userId: string) => {
  try {
    const row = (await database().select({ showId: profileBanners.showId }).from(profileBanners).where(eq(profileBanners.userId, userId))).at(0);
    return row ? { showId: row.showId, image: await getShowStill(row.showId) } : null;
  } catch (error) {
    console.error(error);
    return null;
  }
});

export const getProfileData = cache(async (userId: string) => {
  const db = database();
  const [header, started, ticks, shelf, reviews, rated, topShows, banner] = await Promise.all([
    getProfileHeader(userId),
    // Shows with a ticked episode, the latest ticked first.
    db
      .select(showColumns)
      .from(diaryEntries)
      .innerJoin(shows, eq(shows.tmdbId, diaryEntries.showId))
      .where(and(eq(diaryEntries.userId, userId), isNotNull(diaryEntries.episodeId)))
      .groupBy(shows.tmdbId)
      .orderBy(desc(max(diaryEntries.createdAt))),
    // How many episodes of each season are ticked, and the furthest, specials aside.
    db
      .select({ showId: diaryEntries.showId, season: seasons.number, count: countDistinct(episodes.tmdbId), furthest: sql<number>`max(${episodes.number})`.mapWith(Number) })
      .from(diaryEntries)
      .innerJoin(episodes, eq(episodes.tmdbId, diaryEntries.episodeId))
      .innerJoin(seasons, eq(seasons.tmdbId, episodes.seasonId))
      .where(and(eq(diaryEntries.userId, userId), gt(seasons.number, 0)))
      .groupBy(diaryEntries.showId, seasons.number)
      .orderBy(seasons.number),
    db
      .select({ ...showColumns, saved: library.saved, liked: library.liked })
      .from(library)
      .innerJoin(shows, eq(shows.tmdbId, library.showId))
      .where(and(eq(library.userId, userId))),
    getUserReviews(userId, 3),
    // The latest rating of each show as a whole.
    db
      .selectDistinctOn([diaryEntries.showId], { showId: diaryEntries.showId, rating: diaryEntries.rating })
      .from(diaryEntries)
      .where(and(eq(diaryEntries.userId, userId), isNull(diaryEntries.seasonId), isNull(diaryEntries.episodeId), isNotNull(diaryEntries.rating)))
      .orderBy(diaryEntries.showId, desc(diaryEntries.createdAt)),
    db.select({ ...showColumns, position: profileTopShows.position }).from(profileTopShows)
      .innerJoin(shows, eq(shows.tmdbId, profileTopShows.showId))
      .where(eq(profileTopShows.userId, userId))
      .orderBy(profileTopShows.position),
    getBanner(userId),
  ]);

  const progress = await Promise.all(started.map((s) => getProgress(s.id, ticks.filter((tick) => tick.showId === s.id))));
  const topShowsByPosition = new Map(topShows.map((show) => [show.position, card(show)]));
  return {
    ...header,
    banner,
    watched: started.filter((_, i) => progress[i].finished).map(card),
    watching: started.flatMap((s, i): WatchingShow[] => {
      const { finished, ...rest } = progress[i];
      return finished ? [] : [{ ...card(s), ...rest }];
    }),
    saved: shelf.filter((s) => s.saved).map(card),
    liked: shelf.filter((s) => s.liked).map(card),
    reviews,
    episodeCount: ticks.reduce((sum, season) => sum + season.count, 0),
    /** Half stars by show id. */
    ratings: new Map(rated.flatMap((row) => (row.rating === null ? [] : [[row.showId, row.rating] as const]))),
    topShows: Array.from({ length: 4 }, (_, index) => topShowsByPosition.get(index + 1) ?? null),
  };
});
