import RainbowGlow from "@/components/rainbowGlow";
import ShowListPreview from "@/components/showListPreview";
import ShowRow from "@/components/showRow";
import ShowsBrowseFilters from "@/components/showsBrowseFilters";
import { getBrowseShows, getPopularShows } from "@/utils/data/shows";
import { GENRES } from "@/utils/genres";

export default async function Page() {
  const [popularShows, genreRows] = await Promise.all([
    getPopularShows(4),
    Promise.all(GENRES.map(async (genre) => ({ genre, shows: (await getBrowseShows({ genreId: genre.id })).shows }))),
  ]);

  return (
    <>
      <section className="flex justify-center items-center gap-4 w-full bg-linear-to-b from-transparent from-30% to-background py-4 px-4 sm:px-12  md:px-17">
        <RainbowGlow />
        <ShowsBrowseFilters />
      </section>
      <ShowListPreview popularShows={popularShows} />
      <div className="w-full bg-background pb-12">
        {genreRows.map(({ genre, shows }) => (
          <ShowRow key={genre.slug} title={genre.name} shows={shows} seeAllHref={`/shows/all?genre=${genre.slug}`} />
        ))}
      </div>
    </>
  );
}
