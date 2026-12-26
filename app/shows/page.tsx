import { getTranslations } from "@/utils/i18n/server";
import PosterActivityBoundary from "@/components/posterActivityBoundary";
import RainbowGlow from "@/components/rainbowGlow";
import ShowListPreview from "@/components/showListPreview";
import ShowRow from "@/components/showRow";
import ShowsBrowseFilters from "@/components/showsBrowseFilters";
import { getBrowseShows, WEEKLY_POPULAR_DAYS } from "@/utils/data/shows";
import { GENRES } from "@/utils/genres";

export default async function Page() {
  const t = await getTranslations();
  const [{ shows: weeklyShows }, genreRows] = await Promise.all([
    getBrowseShows({ popular: true, popularDays: WEEKLY_POPULAR_DAYS }),
    Promise.all(GENRES.map(async (genre) => ({ genre, shows: (await getBrowseShows({ genreId: genre.id })).shows }))),
  ]);
  const popularShows = weeklyShows.slice(0, 5);

  return (
    <PosterActivityBoundary ids={[...popularShows, ...genreRows.flatMap(row => row.shows)].map(show => show.show_id)}>
      <section className="flex justify-center items-center gap-4 w-full bg-linear-to-b from-transparent from-30% to-background py-4 px-4 sm:px-12  md:px-17">
        <RainbowGlow />
        <ShowsBrowseFilters />
      </section>
      <ShowListPreview popularShows={popularShows} />
      <div className="w-full bg-background pb-12">
        {genreRows.map(({ genre, shows }) => (
          <ShowRow key={genre.slug} title={t(genre.name)} shows={shows} seeAllHref={`/shows/all?genre=${genre.slug}`} />
        ))}
      </div>
    </PosterActivityBoundary>
  );
}
