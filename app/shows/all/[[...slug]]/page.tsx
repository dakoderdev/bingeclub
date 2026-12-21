import PosterActivityBoundary from "@/components/posterActivityBoundary";
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import Pagination from "@/components/pagination";
import { POSTER_GRID, PosterGridSkeleton } from "@/components/skeleton";
import { getBrowseShows } from "@/utils/data/shows";
import { BROWSABLE_GENRES } from "@/utils/genres";
import PosterCard from "@/components/posterCard";
import Poster from "@/components/poster";

/** The title, split into its gradient part and the plain words after it. */
type Heading = { main: string; detail: string };

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const POPULAR_DAYS: Partial<Record<string, number>> = { "this-week": 7, "this-month": 30, "this-year": 365 };

function readFilters(params: Record<string, string | string[] | undefined>) {
  const get = (key: string) => {
    const value = params[key];
    return (Array.isArray(value) ? value[0] : value) ?? null;
  };
  const number = (key: string) => {
    const value = Number(get(key) ?? NaN);
    return Number.isFinite(value) ? value : null;
  };
  const popular = get("popular");
  const days = popular && Object.hasOwn(POPULAR_DAYS, popular) ? POPULAR_DAYS[popular] : undefined;
  const genre = BROWSABLE_GENRES.find((g) => g.slug === get("genre")) ?? null;
  return {
    popular,
    genre,
    filters: {
      q: get("q")?.trim() || null,
      decade: number("year"),
      minStars: number("rating"),
      genreId: genre?.id ?? null,
      isNew: get("new") === "this-year",
      since: days ? new Date(Date.now() - days * 24 * 60 * 60 * 1000) : null,
      popular: popular !== null,
      page: Math.min(Math.max(Math.trunc(number("page") ?? 1), 1), 500),
    },
  };
}

function describe({ popular, genre, filters }: ReturnType<typeof readFilters>): Heading {
  const { q, decade, minStars, isNew } = filters;
  const decadeText = decade === null ? "" : `from the ${decade.toString()}s`;
  if (q) return { main: "Results", detail: `for “${q}” ${decadeText}` };

  const ratingText = minStars === null ? "" : `rated ${minStars.toString()}+`;
  const join = (...parts: string[]) => parts.filter(Boolean).join(" ");
  if (genre) return { main: genre.name, detail: join("shows", isNew ? "new this year" : "", decadeText, ratingText) };
  if (isNew) return { main: "New shows", detail: join("this year", decadeText, ratingText) };
  if (minStars !== null && minStars >= 4) return { main: "Highly rated", detail: join("shows", decadeText) };
  if (decade !== null || minStars !== null) return { main: "Popular shows", detail: join(decadeText, ratingText) };
  if (popular === "all-time") return { main: "Popular shows", detail: "of all time" };
  return { main: "Popular shows", detail: popular && Object.hasOwn(POPULAR_DAYS, popular) ? popular.replaceAll("-", " ") : "" };
}

async function Results({ params, selection }: { params: Awaited<PageProps["searchParams"]>; selection: ReturnType<typeof readFilters> }) {
  const { shows, totalPages } = await getBrowseShows({ ...selection.filters, perPage: 40 });
  const hrefFor = (page: number) => {
    const query = new URLSearchParams(Object.entries(params).flatMap(([key, value]) => (typeof value === "string" ? [[key, value]] : [])));
    query.set("page", page.toString());
    return `/shows/all?${query.toString()}`;
  };
  if (totalPages > 0 && selection.filters.page > totalPages) redirect(hrefFor(totalPages));

  return (
    <PosterActivityBoundary ids={shows.map(show => show.show_id)}>
      <div className={POSTER_GRID}>
        {shows.map((show) => (
          <PosterCard
            key={show.show_id}
            show={show}
            className="relative w-full aspect-2/3 shadow-md shadow-black/30 rounded-xl overflow-hidden before:absolute before:inset-0 before:pointer-events-none before:ring-2 before:ring-inset before:ring-white/10 before:rounded-xl"
          >
            <Poster
              src={show.img_vertical}
              width={184}
              height={272}
              sizes="(min-width: 1280px) 12vw, (min-width: 1024px) 20vw, (min-width: 640px) 25vw, 50vw"
              name={show.name}
              className="object-cover w-full h-full"
            />
          </PosterCard>
        ))}
      </div>
      {shows.length === 0 && <p className="py-8 text-center text-white/60">No shows found.</p>}
      <Pagination page={selection.filters.page} totalPages={totalPages} hrefFor={hrefFor} />
    </PosterActivityBoundary>
  );
}

export default async function Page({ searchParams }: PageProps) {
  const params = await searchParams;
  const selection = readFilters(params);
  const heading = describe(selection);

  return (
    <section className="flex justify-center items-center gap-4 w-full py-4 sm:px-12 md:px-17">
      <div className="flex flex-col w-full gap-4 px-4 sm:px-0 pb-4">
        <Link href="/shows" className="flex w-fit items-center gap-1.5 text-sm text-foreground/60 transition-colors hover:text-foreground">
          <ArrowLeft size={16} aria-hidden />
          Back to shows
        </Link>
        <h2 className="text-6xl tracking-tighter text-foreground/90 font-semibold">
          <strong className="gradient-text bg-clip-text text-white/70 font-semibold">{heading.main}</strong> {heading.detail}
        </h2>
        {/* A new key for every search or page shows the skeleton again instead of the old results. */}
        <Suspense key={JSON.stringify(params)} fallback={<PosterGridSkeleton />}>
          <Results params={params} selection={selection} />
        </Suspense>
      </div>
    </section>
  );
}
