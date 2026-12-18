import Image from "next/image";
import Link from "next/link";
import { getBrowseShows, type ShowCard } from "@/utils/data/shows";
import { POSTER_FALLBACK } from "@/utils/show";

type Show = ShowCard;

type ShowListProps = {
  shows: Show[],
  timeframe: string;
};

function ShowListAll({ shows, timeframe = "this week" }: ShowListProps) {
  let modifiedTimeframe = timeframe.replaceAll("-", " ");
  modifiedTimeframe = modifiedTimeframe === "all time" ? "of all time" : modifiedTimeframe;
  return (
    <div className="flex flex-col w-full gap-4 px-4 sm:px-0 pb-4">
      <h2 className="text-6xl tracking-tighter text-foreground/90 font-semibold">
        <strong className="gradient-text bg-clip-text text-white/70 font-semibold">
          Popular shows
        </strong>{" "}
        {modifiedTimeframe}
      </h2>

      <div className="w-full grid grid-cols-[repeat(auto-fill,minmax(170px,1fr))] gap-2">
        {shows.map((show) => (
          <Link
            key={show.show_id}
            href={`/shows/${show.show_id}`}
            className="relative w-full min-h-64 aspect-2/3 shadow-md shadow-black/30 rounded-xl overflow-hidden before:absolute before:inset-0 before:pointer-events-none before:ring-2 before:ring-inset before:ring-white/10 before:rounded-xl"
          >
            <Image
              src={show.img_vertical ?? POSTER_FALLBACK}
              width={184}
              height={272}
              sizes="184px"
              alt={show.name}
              className="object-cover w-full h-full"
            />
          </Link>
        ))}
      </div>
    </div>
  );
}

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
  const days = popular ? POPULAR_DAYS[popular] : undefined;
  return {
    popular,
    filters: {
      q: get("q")?.trim() || null,
      decade: number("year"),
      minStars: number("rating"),
      since: days ? new Date(Date.now() - days * 24 * 60 * 60 * 1000) : null,
      popular: popular !== null,
    },
  };
}

export default async function Page({ searchParams }: PageProps) {
  const { popular, filters } = readFilters(await searchParams);
  const shows = await getBrowseShows(filters);

  return (
    <section className="flex justify-center items-center gap-4 w-full py-4 sm:px-12 md:px-17">
      <ShowListAll shows={shows} timeframe={popular ?? "this week"} />
    </section>
  );
}
