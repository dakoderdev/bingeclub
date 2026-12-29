/** Who is signed in. */
export const session: { user: { id: string; name: string } | null } = { user: null };

export function signIn(id: string) {
  session.user = { id, name: id };
}

type FakeSeason = { number: number; airDate: string; episodes: { number: number; airDate: string | null }[] };
type FakeShow = { last: { season_number: number; episode_number: number }; seasons: FakeSeason[] };

const PAST = "2020-01-01";
const FUTURE = "2999-01-01";

/** Two seasons in, with a third announced. One old episode has no date, and one is dated in the past but TMDB hasn't aired it yet. */
export const AIRING = 100;
/** Numbers its episodes straight through, like One Piece. */
export const CONTINUOUS = 200;

const shows: Partial<Record<number, FakeShow>> = {
  [AIRING]: {
    last: { season_number: 2, episode_number: 1 },
    seasons: [
      { number: 0, airDate: PAST, episodes: [{ number: 1, airDate: PAST }] },
      { number: 1, airDate: PAST, episodes: [{ number: 1, airDate: PAST }, { number: 2, airDate: null }] },
      { number: 2, airDate: PAST, episodes: [{ number: 1, airDate: PAST }, { number: 2, airDate: PAST }, { number: 3, airDate: FUTURE }] },
      { number: 3, airDate: FUTURE, episodes: [{ number: 1, airDate: FUTURE }] },
    ],
  },
  [CONTINUOUS]: {
    last: { season_number: 2, episode_number: 5 },
    seasons: [
      { number: 1, airDate: PAST, episodes: [1, 2, 3].map((number) => ({ number, airDate: PAST })) },
      { number: 2, airDate: PAST, episodes: [4, 5].map((number) => ({ number, airDate: PAST })) },
    ],
  },
};

const seasonId = (showId: number, season: number) => showId * 10 + season;
/** Show 100, season 2, episode 1 is 100201. */
export const episodeId = (showId: number, season: number, episode: number) => showId * 1000 + season * 100 + episode;

/** Answers like TMDB, for the shows above. */
export function tmdb(url: URL): Promise<Response> {
  const [, showId, , seasonNumber] = /\/tv\/(\d+)(\/season\/(\d+))?$/.exec(url.pathname) ?? [];
  const id = Number(showId);
  const show = shows[id];
  if (!show) return Promise.resolve(new Response(null, { status: 404 }));
  if (!seasonNumber) {
    return Promise.resolve(Response.json({
      id, name: `Show ${showId}`, poster_path: null, first_air_date: PAST, status: "Returning Series", last_episode_to_air: show.last,
      seasons: show.seasons.map((s) => ({ id: seasonId(id, s.number), name: `Season ${s.number.toString()}`, season_number: s.number, episode_count: s.episodes.length, air_date: s.airDate })),
    }));
  }
  const season = show.seasons.find((s) => s.number === Number(seasonNumber));
  if (!season) return Promise.resolve(new Response(null, { status: 404 }));
  return Promise.resolve(Response.json({
    id: seasonId(id, season.number), name: `Season ${seasonNumber}`, season_number: season.number,
    episodes: season.episodes.map((e) => ({ id: episodeId(id, season.number, e.number), name: `Episode ${e.number.toString()}`, episode_number: e.number, air_date: e.airDate })),
  }));
}
