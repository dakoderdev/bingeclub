import "server-only";
import { unstable_cache } from "next/cache";
import type { Locale } from "../i18n";
import { getTranslations } from "../i18n/server";
import { discoverShows } from "../tmdb/client";
import { fromTmdb, type ShowCard } from "./shows";

const HOUR = 60 * 60;
const DAY = 24 * HOUR;
/** Days change at midnight in Argentina (UTC-3). */
const DAY_STARTS_AT = 3 * HOUR;

const ANIMATION = 16;
const COMEDY = 35;
const CRIME = 80;
const FAMILY = 10751;
const SCI_FI_FANTASY = 10765;

// The landing page is tuned for people in their twenties in Argentina: well known, well rated shows they can stream there.
// TWEAK: what the day's shows are made of, 24 in all. `count` is how many of each type; types with more come up more often.
const EVERY_SHOW = { streamingIn: "AR", minScore: 7.5, minVotes: 300 };
const TYPES = [
  { count: 9, stillAiring: true, filters: { fromDate: "2019-01-01", minVotes: 200, withoutGenres: [ANIMATION] } }, // Recent hits, with episodes in the past year. Fewer votes, so big new releases count
  { count: 4, filters: { fromDate: "2016-01-01", genreId: SCI_FI_FANTASY, withoutGenres: [ANIMATION] } },
  { count: 4, filters: { fromDate: "2012-01-01", genreId: ANIMATION, madeIn: "ja", minVotes: 1000 } }, // Anime
  { count: 3, filters: { fromDate: "2005-01-01", genreId: COMEDY, madeIn: "en", withoutGenres: [CRIME, FAMILY] } },
  { count: 2, filters: { toDate: "2018-12-31", minVotes: 5000, withoutGenres: [ANIMATION] } }, // Classics
  { count: 2, filters: { madeIn: "ko", minVotes: 200 } }, // Korean
];

// TWEAK: shows that fit the rules above but not a first impression. Use the number in a show's address.
const SKIP = new Set([
  45950, // High School DxD
  94664, // Mushoku Tensei: Jobless Reincarnation
  96316, // Rent-a-Girlfriend
]);

/** Scrambles a show's id differently for each day or hour, so sorting by it gives everyone the same shuffle. */
function scrambled(id: number, time: number) {
  const mixed = Math.imul(id ^ Math.imul(time, 0x9e3779b1), 0x85ebca6b);
  return (mixed ^ (mixed >>> 15)) >>> 0;
}

// Saved per day, so the set holds even when TMDB's rankings move. Errors are not saved.
const showsForDay = unstable_cache(
  async (day: number, locale: Locale) => {
    const date = (daysAgo: number) => new Date((day - daysAgo) * DAY * 1000).toISOString().slice(0, 10);
    const pagesIn = (language: Locale) =>
      Promise.all(TYPES.map(({ filters, stillAiring }) => discoverShows({ ...EVERY_SHOW, ...filters, ...(stillAiring && { airedFrom: date(365), airedTo: date(0) }) }, language)));
    // English posters in every language: the Spanish ones are often ads, with slogans and release dates. Names stay in the visitor's language.
    const [pages, localPages] = await Promise.all([pagesIn("en"), locale === "en" ? [] : pagesIn(locale)]);
    const localNames = new Map(localPages.flatMap(({ results }) => results).map((show) => [show.id, show.name]));
    const taken = new Set<number>();
    return pages.map(({ results }, i) => {
      const picked = results
        // The middle card's wide image fills the background.
        .filter((show) => show.poster_path && show.backdrop_path && !SKIP.has(show.id) && !taken.has(show.id))
        .sort((a, b) => scrambled(a.id, day) - scrambled(b.id, day))
        .slice(0, TYPES[i].count);
      for (const show of picked) taken.add(show.id);
      return picked.map((show) => fromTmdb({ ...show, name: localNames.get(show.id) ?? show.name }));
    });
  },
  ["hero-of-the-day", "24-shows"],
  { revalidate: DAY },
);

/** Shows for the landing page's cards, each of a different type. Everyone gets the same ones, and they change every hour. None when TMDB can't be reached. */
export async function getHeroShows(amount: number): Promise<ShowCard[]> {
  const { locale } = await getTranslations();
  try {
    const now = Date.now() / 1000;
    const hour = Math.floor(now / HOUR);
    const types = await showsForDay(Math.floor((now - DAY_STARTS_AT) / DAY), locale);
    const usedTypes = new Set<number>();
    return types
      .flatMap((shows, type) => shows.map((show) => ({ show, type })))
      .sort((a, b) => scrambled(a.show.show_id, hour) - scrambled(b.show.show_id, hour))
      .filter(({ type }) => {
        if (usedTypes.has(type)) return false;
        usedTypes.add(type);
        return true;
      })
      .slice(0, amount)
      .map(({ show }) => show);
  } catch (error) {
    console.error(error);
    return [];
  }
}
