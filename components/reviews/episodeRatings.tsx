"use client";
import { useTranslations } from "@/utils/i18n/client";
import Image from "next/image";
import { Check } from "lucide-react";
import type { SeasonView } from "@/utils/data/seasons";
import ActionError from "@/components/ui/actionError";
import RowSection from "@/components/ui/rowSection";
import { AverageRating, StarInput } from "@/components/ui/stars";
import { ROW_GUTTER } from "@/components/ui/rowGutter";
import { useSeasonEdits } from "@/components/shows/useSeasonEdits";

type EpisodeRatingsProps = {
  showId: number;
  view: SeasonView;
  /** By episode id. */
  averages: Partial<Record<number, number>>;
  /** Blurs the stills and leaves out the titles, since both can give away what happens. Ticking an episode uncovers it. */
  covered: boolean;
};

/** A season's episodes as stills: everyone's average on the left, the viewer's own stars on the right. */
export default function EpisodeRatings({ showId, view: savedView, averages, covered }: EpisodeRatingsProps) {
  const t = useTranslations();
  const { view, error, tick, rate } = useSeasonEdits(showId, savedView);
  const episodes = (view ?? savedView).episodes.filter((e) => e.aired);
  const season = savedView.number;
  const done = episodes.length > 0 && episodes.every((e) => e.watched);
  if (episodes.length === 0) return null;

  return (
    <div>
      <RowSection
        title={t("Episodes")}
        arrowBand="bottom-7"
        action={<button type="button" onClick={() => { tick(season, null, !done); }} className="shrink-0 text-sm text-accent underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">[{done ? t("Unmark season") : t("Mark season watched")}]</button>}
      >
        {episodes.map((e) => {
          // The very first episode is where anyone starts, so it has nothing to spoil.
          const hidden = covered && !e.watched && !(season === 1 && e.number === 1);
          const average = averages[e.id];
          return (
            <li key={e.id} className="w-52 shrink-0 snap-start sm:w-60">
              <div className="group/still relative isolate aspect-video overflow-hidden rounded-xl bg-neutral-900 after:pointer-events-none after:absolute after:inset-0 after:z-20 after:rounded-xl after:ring-2 after:ring-inset after:ring-white/10">
                {e.still
                  ? <div className="film-still absolute inset-0"><Image src={e.still} alt="" fill sizes="240px" className={`object-cover brightness-[0.82] saturate-[0.85] ${hidden ? "scale-125 blur-xl" : ""}`} /></div>
                  : <span aria-hidden="true" className="absolute inset-0 grid place-items-center text-4xl font-semibold tabular-nums text-white/10">{e.number}</span>}
                <div aria-hidden="true" className="absolute inset-x-0 bottom-0 z-10 h-1/2 bg-linear-to-t from-black/80 to-transparent" />
                <div className="subtitle absolute bottom-2 left-3 z-10 flex h-5 items-center text-sm font-medium">
                  {average === undefined ? <span aria-label={t("No ratings")} role="img" className="text-white/60">–</span> : <AverageRating rating={average} starClassName="size-3.5" />}
                </div>
                <div className={`absolute right-2 bottom-2 z-30 transition-opacity ${e.rating ? "" : "pointer-fine:opacity-0 pointer-fine:group-hover/still:opacity-100 pointer-fine:focus-within:opacity-100"}`}>
                  <StarInput
                    rating={e.rating ?? 0}
                    onRate={(rating) => {
                      // Only a ticked episode can be rated.
                      if (!e.watched) tick(season, e.id, true);
                      rate(season, e.id, rating);
                    }}
                    starClassName="size-5"
                  />
                </div>
                <button
                  type="button"
                  aria-pressed={e.watched}
                  aria-label={t("{0} episode {1} watched", e.watched ? t("Unmark") : t("Mark"), e.number.toString())}
                  onClick={() => { tick(season, e.id, !e.watched); }}
                  className={`absolute top-2 right-2 z-30 grid size-7 place-items-center rounded-full border transition-colors ${e.watched ? "border-accent bg-accent text-black" : "border-white/50 bg-black/50 text-white/70 hover:border-white hover:text-white"}`}
                >
                  <Check size={14} />
                </button>
              </div>
              <p className="mt-2 truncate text-sm text-white/85"><span className="text-white/40 tabular-nums">{e.number}. </span>{hidden || !e.name ? t("Episode {0}", e.number) : e.name}</p>
            </li>
          );
        })}
      </RowSection>
      <div className={ROW_GUTTER}><ActionError reason={error} signedOutText={t("to track episodes.")} /></div>
    </div>
  );
}
