import "server-only";
import { cache } from "react";
import { and, countDistinct, desc, eq, gte, isNotNull, isNull, sql } from "drizzle-orm";
import { database } from "../db";
import { diaryEntries, library, shows } from "../db/schema";
import { REGION, TmdbError, discoverShows, fetchShow, imageUrl, searchShows, trendingShows, type TmdbShowSummary, airedSeasonCount } from "../tmdb/client";
import { getCurrentUser } from "./db";
import { MAX_ID } from "../show";

export type ShowCard = { show_id: number; name: string; img_vertical: string | null; release_year: number | null };

const year = (date: string | null | undefined) => (date ? Number(date.slice(0, 4)) : null);

const fromTmdb = (s: TmdbShowSummary): ShowCard => ({ show_id: s.id, name: s.name, img_vertical: imageUrl(s.poster_path), release_year: year(s.first_air_date) });

/** A pool of trending shows that have posters, for the home page hero. */
export const getShows = cache(async (limit: number = 10) =>
  (await trendingShows())
    .filter((s) => s.poster_path)
    .slice(0, limit)
    .map(fromTmdb),
);

/** Shows logged by the most people since a date, topped up from TMDB when there are too few. */
export const getPopularShows = cache(async (limit: number, since: Date | null = null, fill: "trending" | "all-time" = "trending") => {
  const logged = await database()
    .select({ id: shows.tmdbId, name: shows.name, posterPath: shows.posterPath, firstAirDate: shows.firstAirDate })
    .from(diaryEntries)
    .innerJoin(shows, eq(shows.tmdbId, diaryEntries.showId))
    .where(since ? gte(diaryEntries.createdAt, since) : undefined)
    .groupBy(shows.tmdbId)
    .orderBy(desc(countDistinct(diaryEntries.userId)))
    .limit(limit);

  const result: ShowCard[] = logged.map((s) => ({ show_id: s.id, name: s.name, img_vertical: imageUrl(s.posterPath), release_year: year(s.firstAirDate) }));
  if (result.length >= limit) return result;

  const seen = new Set(result.map((s) => s.show_id));
  const suggestions = fill === "trending" ? await trendingShows() : await discoverShows({});
  const rest = suggestions.filter((s) => !seen.has(s.id)).map(fromTmdb);
  return [...result, ...rest].slice(0, limit);
});

export type BrowseFilters = { q: string | null; decade: number | null; minStars: number | null; since: Date | null; popular: boolean };

/** Shows for the browse page: a search, a filtered list, or the most popular. */
export async function getBrowseShows({ q, decade, minStars, since, popular }: BrowseFilters) {
  const inDecade = (s: ShowCard) => decade === null || (s.release_year !== null && s.release_year >= decade && s.release_year < decade + 10);
  if (q) return (await searchShows(q.slice(0, 100))).map(fromTmdb).filter(inDecade);
  if (popular && decade === null && minStars === null) return getPopularShows(40, since, since ? "trending" : "all-time");
  const results = await discoverShows({
    fromYear: decade ?? undefined,
    toYear: decade === null ? undefined : decade + 9,
    minScore: minStars === null ? undefined : minStars * 2,
  });
  return results.map(fromTmdb);
}

/** Episodes aired so far, not counting specials (season 0). */
function airedEpisodes(show: Awaited<ReturnType<typeof fetchShow>>) {
  const last = show.last_episode_to_air;
  if (!last || last.season_number === 0) return show.number_of_episodes;
  const before = show.seasons.filter((s) => s.season_number > 0 && s.season_number < last.season_number).reduce((sum, s) => sum + s.episode_count, 0);
  return before + last.episode_number;
}

/** Full show details from TMDB, or null when TMDB doesn't know the id. */
export const getShowById = cache(async (id: number) => {
  if (!Number.isInteger(id) || id <= 0 || id > MAX_ID) return null;
  let show;
  try {
    show = await fetchShow(id);
  } catch (error) {
    if (error instanceof TmdbError && error.status === 404) return null;
    throw error;
  }
  const directors = show.credits.crew.filter((c) => ["Director", "Executive Producer", "Creator"].includes(c.job));
  return {
    show_id: show.id,
    name: show.name,
    img_vertical: imageUrl(show.poster_path, 500),
    release_year: year(show.first_air_date),
    description: show.overview || null,
    seasons: show.number_of_seasons,
    airedSeasons: airedSeasonCount(show.seasons),
    ongoing: show.in_production,
    age_rating: show.content_ratings.results.find((r) => r.iso_3166_1 === REGION)?.rating ?? null,
    cast: show.credits.cast.slice(0, 20).map((c) => c.name),
    crew: [...new Set(directors.map((c) => c.name))].slice(0, 20),
    seasonList: [...show.seasons.filter((s) => s.season_number > 0), ...show.seasons.filter((s) => s.season_number === 0)].map((s) => ({ number: s.season_number, name: s.name, episodeCount: s.episode_count })),
    airedEpisodes: airedEpisodes(show),
    providers: (show["watch/providers"].results[REGION]?.flatrate ?? []).map((p) => ({ name: p.provider_name, logo: imageUrl(p.logo_path, 92) })),
  };
});

/** Community counts for a show, plus the signed-in user's own choices and latest rating. */
export async function getShowActivity(showId: number) {
  const db = database();
  const user = await getCurrentUser();
  const showLevel = and(eq(diaryEntries.showId, showId), isNull(diaryEntries.seasonId), isNull(diaryEntries.episodeId), isNotNull(diaryEntries.rating));

  const latestRatings = db
    .selectDistinctOn([diaryEntries.userId], { rating: diaryEntries.rating })
    .from(diaryEntries)
    .where(showLevel)
    .orderBy(diaryEntries.userId, desc(diaryEntries.createdAt))
    .as("latest");

  const [libraryRows, watchedRows, averageRows, own, ownWatch, ownRating] = await Promise.all([
    db
      .select({ saved: sql<number>`count(*) filter (where ${library.saved})`.mapWith(Number), liked: sql<number>`count(*) filter (where ${library.liked})`.mapWith(Number) })
      .from(library)
      .where(eq(library.showId, showId)),
    db.select({ count: countDistinct(diaryEntries.userId) }).from(diaryEntries).where(eq(diaryEntries.showId, showId)),
    db.select({ value: sql<number | null>`avg(${latestRatings.rating})`.mapWith((v: string | null) => (v === null ? null : Number(v))) }).from(latestRatings),
    user ? db.select({ saved: library.saved, liked: library.liked }).from(library).where(and(eq(library.userId, user.id), eq(library.showId, showId))) : [],
    user ? db.select({ id: diaryEntries.id }).from(diaryEntries).where(and(eq(diaryEntries.userId, user.id), eq(diaryEntries.showId, showId))).limit(1) : [],
    user ? db.select({ rating: diaryEntries.rating }).from(diaryEntries).where(and(showLevel, eq(diaryEntries.userId, user.id))).orderBy(desc(diaryEntries.createdAt)).limit(1) : [],
  ]);

  const libraryCounts = libraryRows.at(0);
  const watched = watchedRows.at(0);
  const average = averageRows.at(0);
  return {
    counts: { saved: libraryCounts?.saved ?? 0, watched: watched?.count ?? 0, liked: libraryCounts?.liked ?? 0 },
    averageRating: average?.value ?? 0,
    choices: { saved: own[0]?.saved ?? false, watched: ownWatch.length > 0, liked: own[0]?.liked ?? false },
    rating: ownRating[0]?.rating ?? null,
  };
}
