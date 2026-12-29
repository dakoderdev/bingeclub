import { Suspense } from "react";
import { getTranslations } from "@/utils/i18n/server";
import PosterActivityBoundary from "@/components/posters/posterActivityBoundary";
import { getHeroShows } from "@/utils/data/hero";
import { getCommunity, type Community } from "@/utils/data/community";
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
import { getShowStill } from "@/utils/data/stills";
import { getFollows } from "@/utils/data/follows";
import HeroSection from "./sections/heroSection";
import SignedInHome from "./sections/signedInHome";
import CommunityRowsSkeleton from "@/components/home/communityRowsSkeleton";
import ShowRow from "@/components/posters/showRow";
import QuotedReviews from "@/components/reviews/quotedReviews";
import RankedRow from "@/components/home/rankedRow";

/** Starts loading the community rows without holding up the top of the page. */
function startCommunity() {
  const community = getCommunity();
  // The rows report a failure when they wait for it. This keeps it from counting as unhandled before then.
  community.catch(() => undefined);
  return community;
}

/** What the community watches and thinks: the end of the page, signed in or not. */
async function CommunityRows({
  community,
  showReviews,
}: {
  community: Promise<Community>;
  showReviews: boolean;
}) {
  const t = await getTranslations();
  const { popular, ratings, reviews, highlyRated, newShows } = await community;
  return (
    <PosterActivityBoundary
      ids={[...popular, ...highlyRated, ...newShows].map(
        (show) => show.show_id,
      )}
    >
      <RankedRow
        title={`${t("Most Popular")} ${t("Right Now")}`}
        shows={popular}
        ratings={ratings}
      />
      {showReviews && reviews.length > 0 && (
        <QuotedReviews
          title={`${t("Reviews")} ${t("by Community")}`}
          reviews={reviews}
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
    </PosterActivityBoundary>
  );
}

/** The community rows, with placeholders until they arrive. */
function StreamedCommunityRows(props: {
  community: Promise<Community>;
  showReviews: boolean;
}) {
  return (
    <Suspense fallback={<CommunityRowsSkeleton reviews={props.showReviews} />}>
      <CommunityRows {...props} />
    </Suspense>
  );
}

async function SignedIn({ userId }: { userId: string }) {
  const community = startCommunity();
  const [username, continueWatching, friends, friendReviews, follows] =
    await Promise.all([
      getUsername(userId),
      getContinueWatching(userId),
      getFriendActivity(userId),
      getFriendReviews(userId).then(withStills),
      getFollows(userId, null),
    ]);
  const suggested =
    follows.following === 0 ? await getSuggestedPeople(userId) : [];
  const fallbackStill = continueWatching.some((c) => c.still)
    ? null
    : await dailyBackdrop("login");

  const ids = [
    ...continueWatching.map((c) => c.show),
    ...friends.map((f) => f.show),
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
        {/* Community reviews stand in until the people you follow have written some. */}
        <StreamedCommunityRows
          community={community}
          showReviews={friendReviews.length === 0}
        />
      </SignedInHome>
    </PosterActivityBoundary>
  );
}

export default async function Page() {
  const user = await getCurrentUser();
  if (user) return <SignedIn userId={user.id} />;

  const community = startCommunity();
  const randomShows = await getHeroShows(3);
  const middleShow = randomShows.at(1);
  const still = middleShow ? await getShowStill(middleShow.show_id) : null;

  return (
    <main>
      <HeroSection randomShows={randomShows} still={still} />
      <div className="flex flex-col gap-6 pt-6 pb-16 sm:gap-8">
        <StreamedCommunityRows community={community} showReviews />
      </div>
    </main>
  );
}
