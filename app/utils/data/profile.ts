import "server-only";
import { cache } from "react";
import { and, desc, eq, max, sql } from "drizzle-orm";
import { database } from "../db";
import { diaryEntries, episodes, library, profiles, profileTopShows, seasons, shows } from "../db/schema";
import { airedEpisodeCount, fetchShow, imageUrl } from "../tmdb/client";
import { ensureProfile, getCurrentUser } from "./db";
import { getFollows } from "./follows";
import { countUserReviews, getUserReviews } from "./reviews";
import type { ShowCard } from "./shows";
import { USERNAME_MAX } from "../username";

export async function searchProfiles(query: string) {
  const term = query.replace(/^@/, "").trim().toLowerCase();
  if (!term || term.length > USERNAME_MAX) return [];

  const username = sql`lower(${profiles.username})`;
  return database()
    .select({ userId: profiles.userId, username: profiles.username, avatarUrl: profiles.avatarUrl })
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

/** Whether every aired episode is ticked, so caught up on a show still airing counts. TMDB failing counts as not finished. */
async function isFinished(showId: number, ticked: number) {
  try {
    const aired = airedEpisodeCount(await fetchShow(showId));
    return aired > 0 && ticked >= aired;
  } catch (error) {
    console.error(error);
    return false;
  }
}

export const getProfileData = cache(async (userId: string) => {
  const db = database();
  const viewer = await getCurrentUser();
  // Your own profile exists as soon as you look at it.
  if (viewer?.id === userId) await ensureProfile(viewer);

  const [profiles_, started, shelf, reviews, reviewCount, follows, topShows] = await Promise.all([
    db.select().from(profiles).where(eq(profiles.userId, userId)),
    // Shows with a ticked episode, and how many non-special episodes are ticked.
    db
      .select({ ...showColumns, ticked: sql<number>`count(distinct ${episodes.tmdbId}) filter (where ${seasons.number} > 0)`.mapWith(Number) })
      .from(diaryEntries)
      .innerJoin(shows, eq(shows.tmdbId, diaryEntries.showId))
      .innerJoin(episodes, eq(episodes.tmdbId, diaryEntries.episodeId))
      .innerJoin(seasons, eq(seasons.tmdbId, episodes.seasonId))
      .where(eq(diaryEntries.userId, userId))
      .groupBy(shows.tmdbId)
      .orderBy(desc(max(diaryEntries.createdAt))),
    db
      .select({ ...showColumns, saved: library.saved, liked: library.liked })
      .from(library)
      .innerJoin(shows, eq(shows.tmdbId, library.showId))
      .where(and(eq(library.userId, userId))),
    getUserReviews(userId, 6),
    countUserReviews(userId),
    getFollows(userId, viewer?.id ?? null),
    db.select({ ...showColumns, position: profileTopShows.position }).from(profileTopShows)
      .innerJoin(shows, eq(shows.tmdbId, profileTopShows.showId))
      .where(eq(profileTopShows.userId, userId))
      .orderBy(profileTopShows.position),
  ]);

  const finished = await Promise.all(started.map((s) => isFinished(s.id, s.ticked)));
  const profile = profiles_.at(0);
  const topShowsByPosition = new Map(topShows.map((show) => [show.position, card(show)]));
  return {
    viewerId: viewer?.id ?? null,
    profile: profile ? { username: profile.username, profile_picture: profile.avatarUrl, created_at: profile.createdAt.toISOString() } : null,
    watched: started.filter((_, i) => finished[i]).map(card),
    watching: started.filter((_, i) => !finished[i]).map(card),
    saved: shelf.filter((s) => s.saved).map(card),
    liked: shelf.filter((s) => s.liked).map(card),
    reviews,
    reviewCount,
    follows,
    topShows: Array.from({ length: 4 }, (_, index) => topShowsByPosition.get(index + 1) ?? null),
  };
});
