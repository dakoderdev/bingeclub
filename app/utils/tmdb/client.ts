import "server-only";
import type { Locale } from "../i18n";
import { getTranslations } from "../i18n/server";
import { withFamiliarName } from "./titles";

const API = "https://api.themoviedb.org/3";
const HOUR = 60 * 60;

/** Country used for age ratings, and for streaming providers when the visitor's country is unknown. */
export const REGION = "US";

export type TmdbShowSummary = {
  id: number;
  name: string;
  original_name?: string;
  poster_path: string | null;
  backdrop_path?: string | null;
  first_air_date?: string;
  genre_ids?: number[];
  vote_average?: number;
};

export type TmdbSeasonSummary = { id: number; name: string; season_number: number; episode_count: number; air_date: string | null };

type Provider = { provider_id: number; provider_name: string; logo_path: string };

export type TmdbShow = TmdbShowSummary & {
  overview: string;
  genres: { id: number; name: string }[];
  status: string;
  in_production: boolean;
  number_of_seasons: number;
  number_of_episodes: number;
  last_episode_to_air: { season_number: number; episode_number: number } | null;
  seasons: TmdbSeasonSummary[];
  credits: { cast: { name: string }[]; crew: { name: string; job: string }[] };
  content_ratings: { results: { iso_3166_1: string; rating: string }[] };
  "watch/providers": { results: Partial<Record<string, { flatrate?: Provider[] }>> };
};

export type TmdbSeason = {
  id: number;
  name: string;
  season_number: number;
  episodes: { id: number; name: string; episode_number: number; air_date: string | null; still_path?: string | null }[];
};

type Page = { results: TmdbShowSummary[]; total_pages: number };

// TMDB refuses page numbers above this.
export const MAX_PAGE = 500;

// The site suggests series, not talk, news, reality, soap, kids or documentary programmes.
// Search and shows people have logged are not filtered.
const HIDDEN_GENRES = [10767, 10763, 10764, 10766, 10762, 99];

/** Thrown when TMDB answers with an error status. */
export class TmdbError extends Error {
  constructor(
    readonly path: string,
    readonly status: number,
  ) {
    super(`TMDB ${path} failed with ${status.toString()}`);
  }
}

async function get<T>(path: string, revalidate: number, params: Record<string, string> = {}, locale?: Locale): Promise<T> {
  const token = process.env.TMDB_TOKEN;
  if (!token) throw new Error("TMDB_TOKEN is not set");

  const url = new URL(API + path);
  url.search = new URLSearchParams({ ...params, language: (locale ?? (await getTranslations()).locale) === "es" ? "es-MX" : "en-US" }).toString();
  const response = await fetch(url, { headers: { Authorization: `Bearer ${token}`, Accept: "application/json" }, next: { revalidate } });
  if (!response.ok) throw new TmdbError(path, response.status);
  // Trusted to match TMDB's documented shape; not validated at runtime.
  // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
  const body: T = await response.json();
  return body;
}

/** A page of shows, with the names people know them by. */
async function getPage(path: string, revalidate: number, params: Record<string, string>, locale?: Locale) {
  const page = await get<Page>(path, revalidate, params, locale);
  return { ...page, results: page.results.map(withFamiliarName) };
}

export function searchShows(query: string, page = 1) {
  return getPage("/search/tv", HOUR, { query, page: page.toString() });
}

/** This week's trending series. Takes three pages so enough are left after filtering. */
export async function trendingShows(locale?: Locale) {
  const pages = await Promise.all(["1", "2", "3"].map((page) => getPage("/trending/tv/week", 6 * HOUR, { page }, locale)));
  const unique = new Map(pages.flatMap((p) => p.results).map((s) => [s.id, s]));
  return [...unique.values()].filter((s) => !s.genre_ids?.some((genre) => HIDDEN_GENRES.includes(genre)));
}

type DiscoverFilters = { airedFrom?: string; airedTo?: string; fromDate?: string; toDate?: string; minScore?: number; genreId?: number; page?: number;
  /** Fewest TMDB votes, 100 unless given. */
  minVotes?: number;
  /** Genres to leave out, on top of the hidden ones. */
  withoutGenres?: number[];
  /** Language the show was made in, like "ja". */
  madeIn?: string;
  /** Only shows included with a streaming subscription in this country, like "AR". */
  streamingIn?: string;
};

/** Popular scripted series and miniseries, filtered by first-air date (YYYY-MM-DD), minimum TMDB score (0 to 10) and genre. */
export async function discoverShows({ airedFrom, airedTo, fromDate, toDate, minScore, genreId, page = 1, minVotes = 100, withoutGenres = [], madeIn, streamingIn }: DiscoverFilters, locale?: Locale) {
  const params: Record<string, string> = { sort_by: "popularity.desc", with_type: "4|2", without_genres: [...HIDDEN_GENRES, ...withoutGenres].join(","), "vote_count.gte": minVotes.toString(), page: page.toString() };
  if (airedFrom !== undefined) params["air_date.gte"] = airedFrom;
  if (airedTo !== undefined) params["air_date.lte"] = airedTo;
  if (fromDate !== undefined) params["first_air_date.gte"] = fromDate;
  if (toDate !== undefined) params["first_air_date.lte"] = toDate;
  if (minScore !== undefined) params["vote_average.gte"] = minScore.toString();
  if (genreId !== undefined) params.with_genres = genreId.toString();
  if (madeIn !== undefined) params.with_original_language = madeIn;
  if (streamingIn !== undefined) {
    params.watch_region = streamingIn;
    params.with_watch_monetization_types = "flatrate";
  }
  return getPage("/discover/tv", 6 * HOUR, params, locale);
}

/** Acclaimed shows (TMDB score 8 or higher): the 5 most popular with episodes in the last month, then 3 from the last year that aren't already among them. */
export async function featuredShows() {
  const daysAgo = (days: number) => new Date(Date.now() - days * 24 * HOUR * 1000).toISOString().slice(0, 10);
  const [month, year] = await Promise.all([30, 365].map((days) => discoverShows({ airedFrom: daysAgo(days), airedTo: daysAgo(0), minScore: 8 }, "en")));
  const featured = month.results.filter((s) => s.backdrop_path).slice(0, 5);
  const taken = new Set(featured.map((s) => s.id));
  return [...featured, ...year.results.filter((s) => s.backdrop_path && !taken.has(s.id)).slice(0, 3)];
}

/** A show's top wide image without text on it, if it has one. */
export async function textlessBackdrop(id: number) {
  const { backdrops } = await get<{ backdrops: { file_path: string }[] }>(`/tv/${id.toString()}/images`, 6 * HOUR, { include_image_language: "null" }, "en");
  return backdrops.at(0)?.file_path;
}

/** Show details with cast, crew, age ratings and streaming providers. */
export async function fetchShow(id: number, locale?: Locale) {
  return withFamiliarName(await get<TmdbShow>(`/tv/${id.toString()}`, HOUR, { append_to_response: "credits,content_ratings,watch/providers" }, locale));
}

/** Numbers of the seasons that have started airing, not counting specials. TMDB's number_of_seasons includes announced ones. */
export function airedSeasonNumbers(seasons: TmdbSeasonSummary[]) {
  const today = new Date().toISOString().slice(0, 10);
  return seasons.filter((s) => s.season_number > 0 && s.episode_count > 0 && s.air_date !== null && s.air_date <= today).map((s) => s.season_number);
}

/** Episodes aired so far, not counting specials (season 0). */
export function airedEpisodeCount(show: TmdbShow) {
  const last = show.last_episode_to_air;
  if (!last || last.season_number === 0) return show.number_of_episodes;
  const before = show.seasons.filter((s) => s.season_number > 0 && s.season_number < last.season_number).reduce((sum, s) => sum + s.episode_count, 0);
  return before + last.episode_number;
}

export function fetchSeason(showId: number, seasonNumber: number, locale?: Locale) {
  return get<TmdbSeason>(`/tv/${showId.toString()}/season/${seasonNumber.toString()}`, HOUR, {}, locale);
}

/** The full-size image, for next/image to scale down. */
export function originalImageUrl(path: string) {
  return `https://image.tmdb.org/t/p/original${path}`;
}

export function imageUrl(path: string | null, width: 92 | 185 | 342 | 500 | 780 = 500) {
  return path ? `https://image.tmdb.org/t/p/w${width.toString()}${path}` : null;
}
