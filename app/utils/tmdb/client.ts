import "server-only";

const API = "https://api.themoviedb.org/3";

const HOUR = 60 * 60;

export type TmdbShowSummary = {
  id: number;
  name: string;
  poster_path: string | null;
  first_air_date?: string;
};

export type TmdbSeasonSummary = { id: number; name: string; season_number: number; episode_count: number };

export type TmdbShow = TmdbShowSummary & {
  overview: string;
  status: string;
  genres: { id: number; name: string }[];
  seasons: TmdbSeasonSummary[];
};

export type TmdbSeason = {
  id: number;
  name: string;
  season_number: number;
  episodes: { id: number; name: string; episode_number: number; air_date: string | null }[];
};

type Page = { results: TmdbShowSummary[] };

async function get<T>(path: string, revalidate: number, params: Record<string, string> = {}): Promise<T> {
  const token = process.env.TMDB_TOKEN;
  if (!token) throw new Error("TMDB_TOKEN is not set");

  const url = new URL(API + path);
  url.search = new URLSearchParams(params).toString();
  const response = await fetch(url, { headers: { Authorization: `Bearer ${token}`, Accept: "application/json" }, next: { revalidate } });
  if (!response.ok) throw new Error(`TMDB ${path} failed with ${response.status.toString()}`);
  // Trusted to match TMDB's documented shape; not validated at runtime.
  // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
  const body: T = await response.json();
  return body;
}

export async function searchShows(query: string) {
  return (await get<Page>("/search/tv", HOUR, { query })).results;
}

export async function popularShows() {
  return (await get<Page>("/tv/popular", 6 * HOUR)).results;
}

export function fetchShow(id: number) {
  return get<TmdbShow>(`/tv/${id.toString()}`, HOUR);
}

export function fetchSeason(showId: number, seasonNumber: number) {
  return get<TmdbSeason>(`/tv/${showId.toString()}/season/${seasonNumber.toString()}`, HOUR);
}

export function posterUrl(path: string | null, width: 185 | 342 | 500 = 342) {
  return path ? `https://image.tmdb.org/t/p/w${width.toString()}${path}` : null;
}
