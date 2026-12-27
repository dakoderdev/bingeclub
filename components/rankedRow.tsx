import { HOME_POSTER } from "@/components/homeGrid";
import Poster from "@/components/poster";
import PosterCard from "@/components/posterCard";
import RowSection from "@/components/rowSection";

/** A row of large posters, each with its rank underneath so the number never covers the artwork. */
export default function RankedRow({ title, shows }: { title: string; shows: { show_id: number; name: string; img_vertical: string | null }[] }) {
  if (shows.length === 0) return null;
  return (
    <RowSection title={title} arrowBand="bottom-11" wholePage>
      {shows.map((show, index) => (
        <li key={show.show_id} className="w-[44%] shrink-0 snap-start sm:w-[calc((100%-1.5rem)/3)] lg:w-[calc((100%-3rem)/5)]">
          <PosterCard show={show} className={HOME_POSTER}>
            <Poster src={show.img_vertical} name={show.name} fill sizes="(min-width: 1024px) 20vw, (min-width: 640px) 33vw, 44vw" className="object-cover" />
          </PosterCard>
          <p className="mt-3 flex h-8 items-baseline gap-3">
            <span className="text-3xl leading-8 font-medium tracking-tight text-white/90 tabular-nums">{index + 1}</span>
            <span className="min-w-0 truncate text-sm text-white/55">{show.name}</span>
          </p>
        </li>
      ))}
    </RowSection>
  );
}
