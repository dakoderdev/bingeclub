import PosterActivityBoundary from "@/components/posterActivityBoundary";
import { getBrowseShows, getPopularShows, getShows } from "@/utils/data/shows";
import { getReviews } from "@/utils/data/reviews";
import ShowListTop10 from "@/components/showListTop10";
import HeroSection from "./sections/heroSection";
import SponsorSection from "./sections/sponsorSection";
import ReviewSection from "@/components/reviewsSection";
import ShowRow from "@/components/showRow";

const HERO_RANDOM_POOL = 24;

// Revalidate every hour (3600 seconds)
export const revalidate = 3600;

const shuffleAndSlice = <T,>(array: T[], amount: number): T[] => {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled.slice(0, amount);
};

export default async function Page() {
  const [heroPool, top10Data, reviews, highlyRated, newShows] = await Promise.all([
    getShows(HERO_RANDOM_POOL),
    getPopularShows(10),
    getReviews({ limit: 3, uniquePerUser: true, excludeSpoilers: true }),
    getBrowseShows({ minStars: 4 }).then((r) => r.shows),
    getBrowseShows({ isNew: true }).then((r) => r.shows),
  ]);

  const randomShows = shuffleAndSlice(heroPool, 3);

  return (
    <PosterActivityBoundary ids={[...randomShows, ...top10Data, ...highlyRated, ...newShows].map(show => show.show_id)}>
      <HeroSection randomShows={randomShows} />
      <SponsorSection />
      <ShowListTop10 bestShows={top10Data} />
      <ReviewSection reviews={reviews} />
      <div className="w-full bg-background pb-12">
        <ShowRow title="Highly rated on TMDB" shows={highlyRated} seeAllHref="/shows/all?rating=4" />
        <ShowRow title="New this year" shows={newShows} seeAllHref="/shows/all?new=this-year" />
      </div>
    </PosterActivityBoundary>
  );
}
