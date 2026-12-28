import { getTranslations } from "@/utils/i18n/server";
import PopularStills from "@/components/home/popularStills";
import PosterActivityBoundary from "@/components/posters/posterActivityBoundary";
import { ROW_GUTTER } from "@/components/ui/rowGutter";
import ShowRow from "@/components/posters/showRow";
import ShowsBrowseFilters from "@/components/shows/showsBrowseFilters";
import { withStillDetails } from "@/utils/data/popularStills";
import { getBrowseShows, WEEKLY_POPULAR_DAYS } from "@/utils/data/shows";
import { GENRES } from "@/utils/genres";

export default async function Page() {
  const t = await getTranslations();
  const [popularShows, genreRows] = await Promise.all([
    getBrowseShows({ popular: true, popularDays: WEEKLY_POPULAR_DAYS }).then(({ shows }) => withStillDetails(shows.slice(0, 5))),
    Promise.all(GENRES.map(async (genre) => ({ genre, shows: (await getBrowseShows({ genreId: genre.id })).shows }))),
  ]);

  return (
    <PosterActivityBoundary ids={genreRows.flatMap(row => row.shows).map(show => show.show_id)}>
      <div className="flex w-full flex-col gap-6 pt-6 pb-16 sm:gap-8 sm:pt-8">
        <div>
          <div className={ROW_GUTTER}>
            <div className="flex flex-col gap-1 pb-2 sm:pb-0 border-white/25 sm:flex-row sm:items-center sm:justify-between sm:gap-8">
              <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">{t("Shows")}</h1>
              <ShowsBrowseFilters toolbar />
            </div>
          </div>
          <PopularStills shows={popularShows} seeAllHref="/shows/all?popular=this-week" />
        </div>
        {genreRows.map(({ genre, shows }) => (
          <ShowRow key={genre.slug} title={t(genre.name)} shows={shows} seeAllHref={`/shows/all?genre=${genre.slug}`} bracketed />
        ))}
      </div>
    </PosterActivityBoundary>
  );
}
