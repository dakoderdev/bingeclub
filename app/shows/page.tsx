import RainbowGlow from "@/components/rainbowGlow";
import ShowListPreview from "@/components/showListPreview";
import ShowsBrowseFilters from "@/components/showsBrowseFilters";
import { getPopularShows } from "@/utils/data/shows";

export default async function Page() {
  const popularShows = await getPopularShows(4);

  return (
    <>
      <section className="flex justify-center items-center gap-4 w-full bg-linear-to-b from-transparent from-30% to-background py-4 px-4 sm:px-12  md:px-17">
        <RainbowGlow />
        <ShowsBrowseFilters />
      </section>
      <ShowListPreview popularShows={popularShows} />
    </>
  );
}
