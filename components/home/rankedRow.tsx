import { HOME_POSTER, RANKED_ITEM } from "@/components/home/homeGrid";
import Poster from "@/components/posters/poster";
import PosterCard from "@/components/posters/posterCard";
import RowSection from "@/components/ui/rowSection";
import { AverageRating } from "@/components/ui/stars";

/** A row of large posters, each with its rank underneath so the number never covers the artwork. */
export default function RankedRow({ title, shows, ratings }: {
  title: string;
  shows: { show_id: number; name: string; img_vertical: string | null; release_year: number | null }[];
  /** Each show's average rating. */
  ratings: Map<number, number>;
}) {
  if (shows.length === 0) return null;
  return (
    <RowSection title={title} arrowBand="bottom-14" wholePage>
      {shows.map((show, index) => (
        <li key={show.show_id} className={`relative snap-start ${RANKED_ITEM}`}>
          <PosterCard show={show} className={HOME_POSTER}>
            <Poster src={show.img_vertical} name={show.name} fill sizes="(min-width: 1024px) 20vw, (min-width: 640px) 33vw, 44vw" className="object-cover" />
          </PosterCard>
          <div className="mt-3 flex h-11 items-center gap-3">
            <span className="text-[2.375rem] leading-9 font-medium tracking-tight text-white/90 tabular-nums">{index + 1}</span>
            <div className="flex min-w-0 flex-col items-start gap-1">
              <span className="max-w-full truncate text-sm text-white/55">{show.name}</span>
              <span className="flex items-center gap-x-2 text-sm text-white/55 tabular-nums">
                {ratings.has(show.show_id) && <AverageRating rating={ratings.get(show.show_id) ?? 0} starClassName="size-3.5" />}
                {show.release_year}
              </span>
            </div>
          </div>
        </li>
      ))}
    </RowSection>
  );
}
