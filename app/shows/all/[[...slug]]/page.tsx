import { getTranslations } from "@/utils/i18n/server";
import PosterActivityBoundary from "@/components/posterActivityBoundary";
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import Pagination from "@/components/pagination";
import { POSTER_GRID, PosterGridSkeleton } from "@/components/skeleton";
import { getBrowseShows, WEEKLY_POPULAR_DAYS } from "@/utils/data/shows";
import { BROWSABLE_GENRES } from "@/utils/genres";
import PosterCard from "@/components/posterCard";
import Poster from "@/components/poster";
import Avatar from "@/components/avatar";
import ShowsBrowseFilters from "@/components/showsBrowseFilters";
import { searchProfiles } from "@/utils/data/profile";

/** The title, split into its gradient part and the plain words after it. */
type Heading = { main: string; detail: string };

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const POPULAR_DAYS: Partial<Record<string, number>> = { "this-week": WEEKLY_POPULAR_DAYS, "this-month": 30, "this-year": 365 };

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
      q: get("q")?.trim().slice(0, 100) || null,
      decade: number("year"),
      minStars: number("rating"),
      genreId: genre?.id ?? null,
      isNew: get("new") === "this-year",
      popularDays: days ?? null,
      popular: popular !== null,
      page: Math.min(Math.max(Math.trunc(number("page") ?? 1), 1), 500),
    },
  };
}

async function describe({ popular, genre, filters }: ReturnType<typeof readFilters>): Promise<Heading> {
  const t = await getTranslations();
  const { q, decade, minStars, isNew } = filters;
  const decadeText = decade === null ? "" : t("from the {0}s", decade.toString());
  if (q) return { main: t("Results"), detail: t("for “{0}” {1}", q, decadeText) };

  const ratingText = minStars === null ? "" : t("rated {0}+", minStars.toString());
  const join = (...parts: string[]) => parts.filter(Boolean).join(" ");
  if (genre) return { main: t(genre.name), detail: join(t("shows"), isNew ? t("new this year") : "", decadeText, ratingText) };
  if (isNew) return { main: t("New shows"), detail: join(t("this year"), decadeText, ratingText) };
  if (minStars !== null && minStars >= 4) return { main: t("Highly rated"), detail: join(t("shows"), decadeText) };
  if (decade !== null || minStars !== null) return { main: t("Popular shows"), detail: join(decadeText, ratingText) };
  if (popular === "all-time") return { main: t("Popular shows"), detail: t("of all time") };
  return { main: t("Popular shows"), detail: popular && Object.hasOwn(POPULAR_DAYS, popular) ? t(popular.replaceAll("-", " ")) : "" };
}

async function ProfileResults({ query }: { query: string }) {
  const [t, matches] = await Promise.all([getTranslations(), searchProfiles(query)]);
  if (matches.length === 0 && !query.startsWith("@")) return null;

  return (
    <section aria-label={t("Profiles")} className="flex flex-col gap-3">
      <h2 className="text-xl font-semibold">{t("Profiles")}</h2>
      {matches.length === 0 ? (
        <p className="text-white/60">{t("No profiles found.")}</p>
      ) : (
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {matches.map(({ userId, username, avatarUrl }) => (
            <li key={userId} className="min-w-0">
              <Link href={`/profile/${encodeURIComponent(userId)}`} className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-3 py-2 hover:bg-white/10">
                <Avatar src={avatarUrl} alt="" width={36} height={36} className="size-9 shrink-0" />
                <span className="truncate font-medium">@{username}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

async function Results({ params, selection }: { params: Awaited<PageProps["searchParams"]>; selection: ReturnType<typeof readFilters> }) {
  const t = await getTranslations();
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
      {shows.length === 0 && <p className="py-8 text-center text-white/60">{t("No shows found.")}</p>}
      <Pagination page={selection.filters.page} totalPages={totalPages} hrefFor={hrefFor} />
    </PosterActivityBoundary>
  );
}

export default async function Page({ searchParams }: PageProps) {
  const t = await getTranslations();
  const params = await searchParams;
  const selection = readFilters(params);
  const heading = await describe(selection);
  const { q, decade, minStars, isNew } = selection.filters;
  const initialFilters = {
    q: q ?? "",
    year: decade?.toString(),
    rating: minStars?.toString(),
    genre: selection.genre?.slug,
    popular: selection.popular ?? "",
    isNew,
  };

  return (
    <section className="flex justify-center items-center gap-4 w-full py-4 sm:px-12 md:px-17">
      <div className="flex flex-col w-full gap-4 px-4 sm:px-0 pb-4">
        <Link href="/shows" className="flex w-fit items-center gap-1.5 text-sm text-foreground/60 transition-colors hover:text-foreground">
          <ArrowLeft size={16} aria-hidden />
          {t("Back to shows")}
        </Link>
        <h1 className="break-words text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          {q ? (
            <><span className="font-medium text-foreground/65">{heading.main}</span> {heading.detail}</>
          ) : (
            <>{heading.main} <span className="text-foreground/75">{heading.detail}</span></>
          )}
        </h1>
        <ShowsBrowseFilters key={JSON.stringify(initialFilters)} initial={initialFilters} compact />
        {q && (
          <Suspense key={q} fallback={null}>
            <ProfileResults query={q} />
          </Suspense>
        )}
        {!q?.startsWith("@") && (
          <>
            {q && <h2 className="text-xl font-semibold">{t("Shows")}</h2>}
            <Suspense key={JSON.stringify(params)} fallback={<PosterGridSkeleton />}>
              <Results params={params} selection={selection} />
            </Suspense>
          </>
        )}
      </div>
    </section>
  );
}
