import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { headers } from "next/headers";
import { and, count, countDistinct, desc, eq, gte, isNotNull, isNull, sql } from "drizzle-orm";
import { database } from "../db";
import { diaryEntries, episodes, library, seasons, shows } from "../db/schema";
import { REGION, TmdbError, MAX_PAGE, discoverShows, fetchShow, imageUrl, searchShows, trendingShows, type TmdbShowSummary } from "../tmdb/client";
import { airedEpisodeCount, airedInSeason, airedSeasonNumbers } from "../tmdb/aired";
import { getCurrentUser } from "./db";
import { MAX_ID } from "../show";
import { BROWSABLE_GENRES } from "../genres";

export type ShowCard = { show_id: number; name: string; img_vertical: string | null; release_year: number | null };

/** How long what the community logs and writes is saved for on the home page. Actions that revalidate "/" refresh it sooner. */
export const COMMUNITY_SECONDS = 5 * 60;

const year = (date: string | null | undefined) => (date ? Number(date.slice(0, 4)) : null);

export const fromTmdb = (s: TmdbShowSummary): ShowCard => ({ show_id: s.id, name: s.name, img_vertical: imageUrl(s.poster_path), release_year: year(s.first_air_date) });

/** Shows logged by the most people, optionally since a date. */
const mostLogged = (limit: number, since: Date | null) =>
  database()
    .select({ id: shows.tmdbId, name: shows.name, posterPath: shows.posterPath, firstAirDate: shows.firstAirDate })
    .from(diaryEntries)
    .innerJoin(shows, eq(shows.tmdbId, diaryEntries.showId))
    .where(since ? gte(diaryEntries.createdAt, since) : undefined)
    .groupBy(shows.tmdbId)
    .orderBy(desc(countDistinct(diaryEntries.userId)), shows.tmdbId)
    .limit(limit);

const HALF_LIFE_DAYS = 14;
/** While few people use the site, the last week's logs count extra. */
const NEW_LOG = { days: 7, weight: 2 };

/**
 * Shows people logged lately. Each person counts once per show, from the last time they logged it,
 * and that counts for half as much every two weeks, so what nobody logs any more sinks.
 * The newest logs get a boost on top.
 */
function recentlyPopular(limit: number) {
  const latest = database()
    .select({ showId: diaryEntries.showId, loggedAt: sql`max(${diaryEntries.createdAt})`.as("logged_at") })
    .from(diaryEntries)
    .groupBy(diaryEntries.showId, diaryEntries.userId)
    .as("latest");
  const age = sql`extract(epoch from now() - ${latest.loggedAt}) / ${24 * 60 * 60}`;
  const boost = sql`case when ${age} < ${NEW_LOG.days} then ${sql.raw(NEW_LOG.weight.toString())} else 1 end`;
  const score = sql`sum(${boost} * power(0.5, ${age} / ${HALF_LIFE_DAYS}))`;
  return database()
    .select({ id: shows.tmdbId, name: shows.name, posterPath: shows.posterPath, firstAirDate: shows.firstAirDate })
    .from(latest)
    .innerJoin(shows, eq(shows.tmdbId, latest.showId))
    .groupBy(shows.tmdbId)
    .orderBy(desc(score), shows.tmdbId)
    .limit(limit);
}

// These two are saved for a few minutes.
const savedRecentlyPopular = unstable_cache(recentlyPopular, ["recently-popular"], { revalidate: COMMUNITY_SECONDS });
const savedMostLoggedEver = unstable_cache((limit: number) => mostLogged(limit, null), ["most-logged-ever"], { revalidate: COMMUNITY_SECONDS });

/**
 * Popular shows, topped up from TMDB when there are too few: lately, of all time,
 * or by how many people logged them since a date.
 */
export const getPopularShows = cache(async (limit: number, period: "recent" | "all-time" | Date = "recent") => {
  const logged = await (period === "recent" ? savedRecentlyPopular(limit) : period === "all-time" ? savedMostLoggedEver(limit) : mostLogged(limit, period));

  const result: ShowCard[] = logged.map((s) => ({ show_id: s.id, name: s.name, img_vertical: imageUrl(s.posterPath), release_year: year(s.firstAirDate) }));
  if (result.length >= limit) return result;

  const seen = new Set(result.map((s) => s.show_id));
  const suggestions = period === "all-time" ? (await discoverShows({})).results : await trendingShows();
  const rest = suggestions.filter((s) => !seen.has(s.id)).map(fromTmdb);
  return [...result, ...rest].slice(0, limit);
});

export type BrowseFilters = {
  q?: string | null;
  decade?: number | null;
  minStars?: number | null;
  genreId?: number | null;
  /** Only shows that first aired in the past year. */
  isNew?: boolean;
  popular?: boolean;
  /** Counts popularity over the past number of days. */
  popularDays?: number | null;
  page?: number;
  perPage?: 20 | 40;
};

const SEARCH_PAGES = 10;

/**
 * The first 200 or so search results. TMDB repeats shows across its search pages and can't filter by decade,
 * so they are collected before being split into pages. Otherwise pages would come out uneven.
 */
async function searchAll(query: string) {
  const first = await searchShows(query);
  const others = Math.max(Math.min(first.total_pages, SEARCH_PAGES) - 1, 0);
  const rest = await Promise.all(Array.from({ length: others }, (_, i) => searchShows(query, i + 2)));
  const unique = new Map([first, ...rest].flatMap((p) => p.results).map((s) => [s.id, s]));
  return [...unique.values()];
}

const YEAR = 365 * 24 * 60 * 60 * 1000;

/** Shows for the browse page and the rows that link to it: a search, a filtered list, or the most popular. */
export const WEEKLY_POPULAR_DAYS = 7;

export async function getBrowseShows({ q = null, decade = null, minStars = null, genreId = null, isNew = false, popular = false, popularDays = null, page = 1, perPage = 20 }: BrowseFilters) {
  const inDecade = (s: ShowCard) => decade === null || (s.release_year !== null && s.release_year >= decade && s.release_year < decade + 10);
  // TMDB pages hold 20 shows, so a page of 40 joins two of them.
  const perRequest = perPage / 20;
  const first = (Math.min(page, MAX_PAGE / perRequest) - 1) * perRequest + 1;
  const paged = async (fetchPage: (page: number) => ReturnType<typeof searchShows>) => {
    const pages = await Promise.all(Array.from({ length: perRequest }, (_, i) => fetchPage(first + i)));
    // A show can move between TMDB pages and turn up twice.
    const unique = new Map(pages.flatMap((p) => p.results).map((s) => [s.id, fromTmdb(s)]));
    return { shows: [...unique.values()], totalPages: Math.ceil(Math.min(pages[0].total_pages, MAX_PAGE) / perRequest) };
  };
  if (q) {
    const recentStart = new Date(Date.now() - YEAR).toISOString().slice(0, 10);
    const found = (await searchAll(q.slice(0, 100)))
      .filter((show) =>
        (genreId === null || show.genre_ids?.includes(genreId)) &&
        (minStars === null || (show.vote_average ?? 0) >= minStars * 2) &&
        (!isNew || (show.first_air_date ?? "") >= recentStart),
      )
      .map(fromTmdb)
      .filter(inDecade);
    const totalPages = Math.ceil(found.length / perPage);
    return { shows: found.slice((page - 1) * perPage, page * perPage), totalPages };
  }
  const unfiltered = decade === null && minStars === null && genreId === null && !isNew;
  if (popular && unfiltered) {
    const since = popularDays === null ? null : new Date(Date.now() - popularDays * 24 * 60 * 60 * 1000);
    return { shows: await getPopularShows(40, since ?? "all-time"), totalPages: 1 };
  }
  const decadeStart = decade === null ? undefined : `${decade.toString()}-01-01`;
  const decadeEnd = decade === null ? undefined : `${(decade + 9).toString()}-12-31`;
  const recentStart = new Date(Date.now() - YEAR).toISOString().slice(0, 10);
  if (isNew && decadeEnd && decadeEnd < recentStart) return { shows: [], totalPages: 0 };
  const discover = {
    fromDate: isNew && (!decadeStart || decadeStart < recentStart) ? recentStart : decadeStart,
    toDate: decadeEnd,
    minScore: minStars === null ? undefined : minStars * 2,
    genreId: genreId ?? undefined,
  };
  return paged((n) => discoverShows({ ...discover, page: n }));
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
  // Vercel adds the visitor's country to each request. Elsewhere, such as in development, REGION is used.
  const country = (await headers()).get("x-vercel-ip-country") ?? REGION;
  // Announced seasons with no episodes yet are left out.
  const listed = show.seasons.filter((s) => s.episode_count > 0);
  const directors = show.credits.crew.filter((c) => ["Director", "Executive Producer", "Creator"].includes(c.job));
  return {
    show_id: show.id,
    name: show.name,
    img_vertical: imageUrl(show.poster_path, 500),
    release_year: year(show.first_air_date),
    description: show.overview || null,
    seasons: listed.filter((s) => s.season_number > 0).length,
    airedSeasons: airedSeasonNumbers(show).length,
    ongoing: show.in_production,
    // A genre without a browse page has no slug.
    genres: show.genres.map((g) => ({ name: g.name, slug: BROWSABLE_GENRES.find((b) => b.id === g.id)?.slug ?? null })),
    age_rating: show.content_ratings.results.find((r) => r.iso_3166_1 === REGION)?.rating ?? null,
    cast: show.credits.cast.slice(0, 20).map((c) => c.name),
    crew: [...new Set(directors.map((c) => c.name))].slice(0, 20),
    seasonList: [...listed.filter((s) => s.season_number > 0), ...listed.filter((s) => s.season_number === 0)].map((s) => ({ number: s.season_number, name: s.name, episodeCount: s.episode_count, aired: airedInSeason(show, s.season_number) })),
    airedEpisodes: airedEpisodeCount(show),
    providers: (show["watch/providers"].results[country]?.flatrate ?? []).map((p) => ({ name: p.provider_name, logo: imageUrl(p.logo_path, 92) })),
  };
});

/**
 * Community counts for a show, plus the signed-in user's own choices, latest rating and whether they've ticked an episode.
 * Watched counts people who have ticked every aired episode, so being caught up on a show still airing counts.
 * Watching counts everyone else who has ticked an episode.
 */
export async function getShowActivity(showId: number, airedEpisodes: number) {
  const db = database();
  const user = await getCurrentUser();
  const showLevel = and(eq(diaryEntries.showId, showId), isNull(diaryEntries.seasonId), isNull(diaryEntries.episodeId), isNotNull(diaryEntries.rating));

  const latestRatings = db
    .selectDistinctOn([diaryEntries.userId], { rating: diaryEntries.rating })
    .from(diaryEntries)
    .where(showLevel)
    .orderBy(diaryEntries.userId, desc(diaryEntries.createdAt))
    .as("latest");

  // Each viewer with a tick, and how many non-special episodes they've ticked.
  const viewers = db
    .select({ userId: diaryEntries.userId, ticked: sql<number>`count(distinct ${episodes.tmdbId}) filter (where ${seasons.number} > 0)`.as("ticked") })
    .from(diaryEntries)
    .innerJoin(episodes, eq(episodes.tmdbId, diaryEntries.episodeId))
    .innerJoin(seasons, eq(seasons.tmdbId, episodes.seasonId))
    .where(eq(diaryEntries.showId, showId))
    .groupBy(diaryEntries.userId)
    .as("viewers");
  const canFinish = airedEpisodes > 0;

  const [libraryRows, viewerRows, averageRows, own, ownTick, ownRating] = await Promise.all([
    db
      .select({ saved: sql<number>`count(*) filter (where ${library.saved})`.mapWith(Number), liked: sql<number>`count(*) filter (where ${library.liked})`.mapWith(Number) })
      .from(library)
      .where(eq(library.showId, showId)),
    db
      .select({
        started: count(),
        finished: (canFinish ? sql<number>`count(*) filter (where ${viewers.ticked} >= ${airedEpisodes})` : sql<number>`0`).mapWith(Number),
      })
      .from(viewers),
    db.select({ value: sql<number | null>`avg(${latestRatings.rating})`.mapWith((v: string | null) => (v === null ? null : Number(v))) }).from(latestRatings),
    user ? db.select({ saved: library.saved, liked: library.liked }).from(library).where(and(eq(library.userId, user.id), eq(library.showId, showId))) : [],
    user ? db.select({ id: diaryEntries.id }).from(diaryEntries).where(and(eq(diaryEntries.userId, user.id), eq(diaryEntries.showId, showId), isNotNull(diaryEntries.episodeId))).limit(1) : [],
    user ? db.select({ rating: diaryEntries.rating }).from(diaryEntries).where(and(showLevel, eq(diaryEntries.userId, user.id))).orderBy(desc(diaryEntries.createdAt)).limit(1) : [],
  ]);

  const libraryCounts = libraryRows.at(0);
  const viewerCounts = viewerRows.at(0);
  const finished = viewerCounts?.finished ?? 0;
  const average = averageRows.at(0);
  return {
    counts: { saved: libraryCounts?.saved ?? 0, watching: (viewerCounts?.started ?? 0) - finished, watched: finished, liked: libraryCounts?.liked ?? 0 },
    averageRating: average?.value ?? 0,
    choices: { saved: own[0]?.saved ?? false, liked: own[0]?.liked ?? false },
    ticked: ownTick.length > 0,
    rating: ownRating[0]?.rating ?? null,
  };
}
