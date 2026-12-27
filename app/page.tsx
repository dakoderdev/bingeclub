import { getTranslations } from "@/utils/i18n/server";
import PosterActivityBoundary from "@/components/posterActivityBoundary";
import { getBrowseShows, getPopularShows, getShows } from "@/utils/data/shows";
import { getReviews } from "@/utils/data/reviews";
import { getCurrentUser } from "@/utils/data/db";
import {
  getContinueWatching,
  getFriendActivity,
  getFriendReviews,
  getSuggestedPeople,
  getUsername,
  withStills,
} from "@/utils/data/home";
import { dailyBackdrop } from "@/utils/data/backdrop";
import { getFollows } from "@/utils/data/follows";
import ShowListTop10 from "@/components/showListTop10";
import HeroSection from "./sections/heroSection";
import SponsorSection from "./sections/sponsorSection";
import SignedInHome from "./sections/signedInHome";
import ReviewSection from "@/components/reviewsSection";
import ShowRow from "@/components/showRow";
import QuotedReviews from "@/components/quotedReviews";
import RankedRow from "@/components/rankedRow";

const HERO_RANDOM_POOL = 24;

const shuffleAndSlice = <T,>(array: T[], amount: number): T[] => {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled.slice(0, amount);
};

/** Rows for everyone, signed in or not. */
const communityShows = () =>
  Promise.all([
    getPopularShows(10),
    getBrowseShows({ minStars: 4 }).then((r) => r.shows),
    getBrowseShows({ isNew: true }).then((r) => r.shows),
  ]);

async function CommunityRows({
  highlyRated,
  newShows,
}: {
  highlyRated: { show_id: number; name: string; img_vertical: string | null }[];
  newShows: typeof highlyRated;
}) {
  const t = await getTranslations();
  return (
    <div className="w-full bg-background pb-12">
      <ShowRow
        title={t("Highly rated on TMDB")}
        shows={highlyRated}
        seeAllHref="/shows/all?rating=4"
      />
      <ShowRow
        title={t("New this year")}
        shows={newShows}
        seeAllHref="/shows/all?new=this-year"
      />
    </div>
  );
}

async function SignedIn({ userId }: { userId: string }) {
  const t = await getTranslations();
  const [
    [top10Data, highlyRated, newShows],
    username,
    continueWatching,
    friends,
    friendReviews,
    follows,
  ] = await Promise.all([
    communityShows(),
    getUsername(userId),
    getContinueWatching(userId),
    getFriendActivity(userId),
    getFriendReviews(userId).then(withStills),
    getFollows(userId, null),
  ]);
  const suggested =
    follows.following === 0 ? await getSuggestedPeople(userId) : [];
  // Community reviews stand in until the people you follow have written some.
  const communityReviews =
    friendReviews.length === 0
      ? await getReviews({
          limit: 3,
          uniquePerUser: true,
          excludeSpoilers: true,
        }).then(withStills)
      : [];
  const fallbackStill = continueWatching.some((c) => c.still)
    ? null
    : await dailyBackdrop("login");

  const ids = [
    ...continueWatching.map((c) => c.show),
    ...friends.map((f) => f.show),
    ...top10Data,
    ...highlyRated,
    ...newShows,
  ].map((show) => show.show_id);
  return (
    <PosterActivityBoundary ids={ids}>
      <SignedInHome
        username={username}
        continueWatching={continueWatching}
        fallbackStill={fallbackStill}
        friends={friends}
        friendReviews={friendReviews}
        following={follows.following}
        suggested={suggested}
      >
        <RankedRow
          title={`${t("Most Popular")} ${t("Right Now")}`}
          shows={top10Data}
        />
        {communityReviews.length > 0 && (
          <QuotedReviews
            title={`${t("Reviews")} ${t("by Community")}`}
            reviews={communityReviews}
          />
        )}
        <ShowRow
          title={t("Highly rated on TMDB")}
          shows={highlyRated}
          seeAllHref="/shows/all?rating=4"
          bracketed
        />
        <ShowRow
          title={t("New this year")}
          shows={newShows}
          seeAllHref="/shows/all?new=this-year"
          bracketed
        />
      </SignedInHome>
    </PosterActivityBoundary>
  );
}

export default async function Page() {
  const user = await getCurrentUser();
  if (user) return <SignedIn userId={user.id} />;

  const [heroPool, [top10Data, highlyRated, newShows], reviews] =
    await Promise.all([
      getShows(HERO_RANDOM_POOL),
      communityShows(),
      getReviews({ limit: 3, uniquePerUser: true, excludeSpoilers: true }),
    ]);

  const randomShows = shuffleAndSlice(heroPool, 3);

  return (
    <PosterActivityBoundary
      ids={[...randomShows, ...top10Data, ...highlyRated, ...newShows].map(
        (show) => show.show_id,
      )}
    >
      <HeroSection randomShows={randomShows} />
      <SponsorSection />
      <ShowListTop10 bestShows={top10Data} />
      <ReviewSection reviews={reviews} />
      <CommunityRows highlyRated={highlyRated} newShows={newShows} />
    </PosterActivityBoundary>
  );
}
