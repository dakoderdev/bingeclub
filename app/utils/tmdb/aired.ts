import type { TmdbShow } from "./client";

/**
 * The one place that decides what has aired: everything up to the last episode TMDB says has aired.
 * It comes with the show, so counting needs no request per season, and episodes without a date still count.
 */
type Airing = Pick<TmdbShow, "seasons" | "last_episode_to_air">;

const isPast = (date: string | null) => date !== null && date !== "" && date <= new Date().toISOString().slice(0, 10);

/** Seasons with episodes, specials aside. */
const listed = (show: Airing) => show.seasons.filter((s) => s.season_number > 0 && s.episode_count > 0);

/** The last aired episode, specials aside, or null when nothing has aired. */
function lastAired(show: Airing) {
  const last = show.last_episode_to_air;
  if (last && last.season_number > 0) return { season: last.season_number, episode: last.episode_number };
  // TMDB names no episode, or a special: go by when the seasons started.
  const started = listed(show).filter((s) => isPast(s.air_date)).map((s) => s.season_number);
  return started.length > 0 ? { season: Math.max(...started), episode: Infinity } : null;
}

/** Whether an episode has aired. Specials go by their date, since they fall outside a show's order. */
export function hasAired(show: Airing, season: number, episode: { number: number; airDate: string | null }) {
  if (season === 0) return isPast(episode.airDate);
  const last = lastAired(show);
  return last !== null && (season < last.season || (season === last.season && episode.number <= last.episode));
}

/** How many episodes of a season have aired. All specials count once the show has started. */
export function airedInSeason(show: Airing, number: number) {
  const total = show.seasons.find((s) => s.season_number === number)?.episode_count ?? 0;
  const last = lastAired(show);
  if (!last || number > last.season) return 0;
  if (number < last.season) return total;
  if (last.episode <= total) return last.episode;
  // Some shows, like One Piece, keep counting from one season to the next.
  const before = listed(show).filter((s) => s.season_number < number).reduce((sum, s) => sum + s.episode_count, 0);
  const position = last.episode - before;
  return position > 0 && position <= total ? position : total;
}

/** Numbers of the seasons that have started airing, specials aside. */
export function airedSeasonNumbers(show: Airing) {
  return listed(show).map((s) => s.season_number).filter((number) => airedInSeason(show, number) > 0);
}

/** Episodes aired so far, specials aside. */
export function airedEpisodeCount(show: Airing) {
  return listed(show).reduce((sum, s) => sum + airedInSeason(show, s.season_number), 0);
}
