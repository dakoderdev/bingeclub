import { getTranslations } from "@/utils/i18n/server";
import PosterActivityBoundary from "@/components/posters/posterActivityBoundary";
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import Pagination from "@/components/ui/pagination";
import { POSTER_GRID, PosterGridSkeleton } from "@/components/ui/skeleton";
import { getBrowseShows, WEEKLY_POPULAR_DAYS } from "@/utils/data/shows";
import { BROWSABLE_GENRES } from "@/utils/genres";
import { HOME_POSTER } from "@/components/home/homeGrid";
import PosterCard from "@/components/posters/posterCard";
import Poster from "@/components/posters/poster";
import Avatar from "@/components/ui/avatar";
import ShowsBrowseFilters from "@/components/shows/showsBrowseFilters";
import { searchProfiles } from "@/utils/data/profile";

/** The title, then the active filters in grey. */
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
  const ratingText = minStars === null ? "" : t("rated {0}+", minStars.toLocaleString(t.locale));
  const newText = isNew ? t("new this year") : "";
  const join = (...parts: string[]) => parts.filter(Boolean).join(", ");

  if (q) return { main: t("“{0}”", q), detail: q.startsWith("@") ? "" : join(genre ? t(genre.name) : "", newText, decadeText, ratingText) };
  if (genre) return { main: t(genre.name), detail: join(newText, decadeText, ratingText) };
  if (isNew) return { main: t("New shows"), detail: join(t("this year"), decadeText, ratingText) };
  if (minStars !== null && minStars >= 4) return { main: t("Highly rated"), detail: join(decadeText, minStars > 4 ? ratingText : "") };
  if (decade !== null || minStars !== null) return { main: t("Popular shows"), detail: join(decadeText, ratingText) };
  if (popular === "all-time") return { main: t("Popular shows"), detail: t("of all time") };
  return { main: t("Popular shows"), detail: popular && Object.hasOwn(POPULAR_DAYS, popular) ? t(popular.replaceAll("-", " ")) : "" };
}

async function ProfileResults({ query }: { query: string }) {
  const [t, matches] = await Promise.all([getTranslations(), searchProfiles(query)]);
  if (matches.length === 0 && !query.startsWith("@")) return null;

  return (
    <section aria-label={t("Profiles")} className="flex flex-col gap-3 pt-4">
      <h2 className="text-xl font-semibold">{t("Profiles")}</h2>
      {matches.length === 0 ? (
        <p className="text-white/60">{t("No profiles found.")}</p>
      ) : (
        <ul className="grid gap-x-8 gap-y-4 border-t border-white/25 pt-4 sm:grid-cols-2 lg:grid-cols-4">
          {matches.map(({ userId, username, avatarUrl }) => (
            <li key={userId} className="min-w-0">
              <Link prefetch={false} href={`/profile/${encodeURIComponent(userId)}`} className="flex w-fit max-w-full items-center gap-3 text-accent underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
                <Avatar src={avatarUrl} seed={userId} alt="" width={32} height={32} sizes="32px" className="size-8 shrink-0" />
                <span className="truncate text-sm">{username}</span>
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
          <div key={show.show_id} className="min-w-0">
            <PosterCard show={show} className={HOME_POSTER}>
              <Poster src={show.img_vertical} fill sizes="(min-width: 1280px) 12vw, (min-width: 1024px) 20vw, (min-width: 640px) 25vw, 50vw" name={show.name} className="object-cover" />
            </PosterCard>
            <p className="mt-2 truncate text-sm font-medium text-white/85" title={show.name}>{show.name}</p>
            <p className="h-5 text-sm text-white/55 tabular-nums">{show.release_year}</p>
          </div>
        ))}
      </div>
      {shows.length === 0 && (
        <div className="space-y-1 py-8 text-center text-white/60">
          <p>{t("Nothing on. Try another channel.")}</p>
          {selection.filters.q && <p className="text-sm">{t("Use @username to search profiles only.")}</p>}
        </div>
      )}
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
          {heading.main} <span className="font-medium text-foreground/55">{heading.detail}</span>
        </h1>
        <ShowsBrowseFilters key={JSON.stringify(initialFilters)} initial={initialFilters} />
        {q && (
          <Suspense key={q} fallback={null}>
            <ProfileResults query={q} />
          </Suspense>
        )}
        {!q?.startsWith("@") && (
          <>
            {q && <h2 className="pt-4 text-xl font-semibold">{t("Shows")}</h2>}
            <Suspense key={JSON.stringify(params)} fallback={<PosterGridSkeleton />}>
              <Results params={params} selection={selection} />
            </Suspense>
          </>
        )}
      </div>
    </section>
  );
}
