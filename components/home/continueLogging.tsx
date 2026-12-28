"use client";
import { useTranslations } from "@/utils/i18n/client";
import Link from "next/link";
import Poster from "@/components/posters/poster";
import PosterCard from "@/components/posters/posterCard";
import { ROW_GUTTER } from "@/components/ui/rowGutter";
import { HOME_GRID, HOME_POSTER } from "@/components/home/homeGrid";
import type { ContinueItem } from "@/utils/data/home";

export const episodeCode = (n: { season: number; episode: number }) => `S${n.season.toString()} E${n.episode.toString()}`;

/** Shows in progress, with the episode each is up to. `onPoint` hears which show the mouse is over. */
export default function ContinueLogging({ items, onPoint }: { items: ContinueItem[]; onPoint: (showId: number) => void }) {
  const t = useTranslations();
  return (
    <section aria-labelledby="continue-title" className={`py-5 ${ROW_GUTTER}`}>
      <h2 id="continue-title" className="pb-3 text-2xl font-semibold tracking-tight text-foreground/90 sm:text-3xl">{t("Continue logging")}</h2>
      {/* Five shows fill the row instead of leaving a hole at the end. */}
      <ul className={`${HOME_GRID} ${items.length === 5 ? "lg:grid-cols-5" : "lg:grid-cols-6"}`}>
        {items.map(({ show, ticked, aired, next }) => {
          const share = aired > 0 ? Math.min(ticked / aired, 1) : 0;
          return (
            <li key={show.show_id} onPointerEnter={(event) => { if (event.pointerType === "mouse") onPoint(show.show_id); }} className="min-w-0">
              <PosterCard show={show} className={HOME_POSTER}>
                <Poster src={show.img_vertical} name={show.name} fill sizes="(min-width: 1024px) 20vw, (min-width: 640px) 33vw, 50vw" className="object-cover" />
              </PosterCard>
              {/* Goes to the season the next episode is in, where it can be ticked. */}
              <Link href={`/shows/${show.show_id.toString()}${next ? `?season=${next.season.toString()}` : ""}`} className="mt-2 block rounded-sm text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
                <span className="block truncate font-medium text-white/85">{show.name}</span>
                <span className="flex justify-between gap-2 text-white/55 tabular-nums">
                  <span>{next ? episodeCode(next) : t("Caught up")}</span>
                  {aired > 0 && <span>{t("{0} of {1}", ticked, aired)}</span>}
                </span>
              </Link>
              <span aria-hidden="true" className="mt-2 block h-0.5 rounded-full bg-white/15">
                <span className="block h-full min-w-0.5 rounded-full bg-accent" style={{ width: `${(share * 100).toString()}%` }} />
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
