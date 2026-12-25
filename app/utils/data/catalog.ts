import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { database } from "../db";
import { episodes, seasons, shows } from "../db/schema";
import { fetchSeason, fetchShow } from "../tmdb/client";

// Shows, seasons and episodes are copied from TMDB the first time someone saves or logs them.

const DAY = 24 * 60 * 60 * 1000;
const ENDED = new Set(["Ended", "Canceled"]);

/** Airing shows go stale after a day, finished ones after a month. */
function isFresh(fetchedAt: Date, status: string | null) {
  const maxAge = status !== null && ENDED.has(status) ? 30 * DAY : DAY;
  return Date.now() - fetchedAt.getTime() < maxAge;
}

/** Makes sure the show has a row, refreshing it if stale. */
export async function ensureShow(showId: number) {
  const db = database();
  const stored = (await db.select().from(shows).where(eq(shows.tmdbId, showId))).at(0);
  if (stored && isFresh(stored.fetchedAt, stored.status)) return;

  const show = await fetchShow(showId, "en");
  const row = { name: show.name, posterPath: show.poster_path, firstAirDate: show.first_air_date || null, status: show.status, fetchedAt: new Date() };
  await db
    .insert(shows)
    .values({ tmdbId: show.id, ...row })
    .onConflictDoUpdate({ target: shows.tmdbId, set: row });
}

/** Makes sure a season and its episodes have rows. */
export async function ensureSeason(showId: number, seasonNumber: number) {
  await ensureShow(showId);
  const db = database();
  const rows = await db
    .select({ fetchedAt: seasons.fetchedAt, status: shows.status })
    .from(seasons)
    .innerJoin(shows, eq(shows.tmdbId, seasons.showId))
    .where(and(eq(seasons.showId, showId), eq(seasons.number, seasonNumber)));
  const stored = rows.at(0);
  if (stored && isFresh(stored.fetchedAt, stored.status)) return;

  const season = await fetchSeason(showId, seasonNumber, "en");
  await db.transaction(async (tx) => {
    await tx
      .insert(seasons)
      .values({ tmdbId: season.id, showId, number: season.season_number, name: season.name })
      .onConflictDoUpdate({ target: seasons.tmdbId, set: { name: season.name, fetchedAt: new Date() } });
    if (season.episodes.length === 0) return;
    await tx
      .insert(episodes)
      .values(season.episodes.map((e) => ({ tmdbId: e.id, showId, seasonId: season.id, number: e.episode_number, name: e.name, airDate: e.air_date || null })))
      .onConflictDoUpdate({ target: episodes.tmdbId, set: { number: sql`excluded.number`, name: sql`excluded.name`, airDate: sql`excluded.air_date`, fetchedAt: new Date() } });
  });
}
