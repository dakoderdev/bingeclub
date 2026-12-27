import "server-only";
import { unstable_cache } from "next/cache";
import { withStills } from "./home";
import { averageRatings } from "./popularStills";
import { getReviews } from "./reviews";
import { COMMUNITY_SECONDS, getBrowseShows, getPopularShows } from "./shows";

// Only database results are saved here. TMDB's answers depend on the visitor's language, and are already saved by fetch.
// Saved values become JSON, so the ratings travel as pairs instead of a Map.
const savedRatings = unstable_cache(async (ids: number[]) => [...(await averageRatings(ids))], ["community-ratings"], { revalidate: COMMUNITY_SECONDS });
const savedReviews = unstable_cache(() => getReviews({ limit: 3, uniquePerUser: true, excludeSpoilers: true }), ["community-reviews"], { revalidate: COMMUNITY_SECONDS });

async function popularWithRatings() {
  const popular = await getPopularShows(10);
  return { popular, ratings: new Map(await savedRatings(popular.map((show) => show.show_id))) };
}

/** What the community watches and thinks: the same for everyone, signed in or not. */
export async function getCommunity() {
  const [{ popular, ratings }, reviews, highlyRated, newShows] = await Promise.all([
    popularWithRatings(),
    savedReviews().then(withStills),
    getBrowseShows({ minStars: 4 }).then((r) => r.shows),
    getBrowseShows({ isNew: true }).then((r) => r.shows),
  ]);
  return { popular, ratings, reviews, highlyRated, newShows };
}

export type Community = Awaited<ReturnType<typeof getCommunity>>;
