"use client";
import { useTranslations } from "@/utils/i18n/client";
import { X } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import Poster from "@/components/posters/poster";
import PosterCard from "@/components/posters/posterCard";
import ActionError from "@/components/ui/actionError";
import { ROW_GUTTER } from "@/components/ui/rowGutter";
import { HOME_GRID, HOME_POSTER } from "@/components/home/homeGrid";
import { setNotWatching } from "@/utils/data/actions";
import type { ContinueItem } from "@/utils/data/home";
import { run, type FailReason } from "@/utils/data/run";

type Show = ContinueItem["show"];

export const episodeCode = (n: { season: number; episode: number }) => `S${n.season.toString()} E${n.episode.toString()}`;

/**
 * Shows in progress, with the episode each is up to. `onPoint` hears which show the mouse is over.
 * `dropped` are the ones just marked as not watching. They leave the row at once, and the last can be undone.
 */
export default function ContinueLogging({ items, dropped, onDrop, onPoint }: { items: ContinueItem[]; dropped: Show[]; onDrop: (show: Show, drop: boolean) => void; onPoint: (showId: number) => void }) {
  const t = useTranslations();
  const [pending, start] = useTransition();
  const [failed, setFailed] = useState<{ id: number; reason: FailReason } | null>(null);
  const mark = (show: Show, notWatching: boolean) => {
    start(async () => {
      const result = await run(() => setNotWatching(show.show_id, notWatching));
      setFailed(result.ok ? null : { id: show.show_id, reason: result.reason });
      if (result.ok) onDrop(show, notWatching);
    });
  };
  const shown = items.filter(({ show }) => !dropped.some((gone) => gone.show_id === show.show_id));
  const last = dropped.at(-1);
  return (
    <section aria-labelledby="continue-title" className={`py-5 ${ROW_GUTTER}`}>
      <h2 id="continue-title" className="pb-3 text-2xl font-semibold tracking-tight text-foreground/90 sm:text-3xl">{t("Continue logging")}</h2>
      {/* Five shows fill the row instead of leaving a hole at the end. */}
      <ul className={`${HOME_GRID} ${shown.length === 5 ? "lg:grid-cols-5" : "lg:grid-cols-6"}`}>
        {shown.map(({ show, ticked, aired, next }) => {
          const share = aired > 0 ? Math.min(ticked / aired, 1) : 0;
          const error = failed?.id === show.show_id && <ActionError reason={failed.reason} signedOutText={t("to save shows.")} />;
          return (
            <li key={show.show_id} onPointerEnter={(event) => { if (event.pointerType === "mouse") onPoint(show.show_id); }} className="min-w-0">
              <PosterCard show={show} className={HOME_POSTER} onNotWatching={() => { mark(show, true); }}>
                <Poster src={show.img_vertical} name={show.name} fill sizes="(min-width: 1024px) 20vw, (min-width: 640px) 33vw, 50vw" className="object-cover" />
              </PosterCard>
              {/* Goes to the season the next episode is in, where it can be ticked. */}
              <div className="relative mt-2">
                <Link prefetch={false} href={`/shows/${show.show_id.toString()}${next ? `?season=${next.season.toString()}` : ""}`} className="block rounded-sm text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
                  <span className="block truncate pr-7 font-medium [@media(hover:hover)]:pr-0 text-white/85">{show.name}</span>
                  <span className="flex justify-between gap-2 text-white/55 tabular-nums">
                    <span>{next ? episodeCode(next) : t("Caught up")}</span>
                    {aired > 0 && <span>{t("{0} of {1}", ticked, aired)}</span>}
                  </span>
                </Link>
                {/* Only on touch screens, which don't get the poster's menu. */}
                <button type="button" disabled={pending} onClick={() => { mark(show, true); }} title={t("Not watching")} aria-label={t("Not watching {0}", show.name)} className="absolute -top-1 right-0 grid size-7 cursor-pointer place-items-center rounded-full text-white/45 focus-visible:outline-2 focus-visible:outline-accent [@media(hover:hover)]:hidden"><X size={16} aria-hidden /></button>
              </div>
              <span aria-hidden="true" className="mt-2 block h-0.5 rounded-full bg-white/15">
                <span className="block h-full min-w-0.5 rounded-full bg-accent" style={{ width: `${(share * 100).toString()}%` }} />
              </span>
              {error}
            </li>
          );
        })}
      </ul>
      {last && (
        <p role="status" className="mt-4 flex flex-wrap gap-x-2 text-sm text-white/55">
          {t("{0} removed", last.name)}
          {/* Takes over the focus of the button that left with the show. */}
          <button key={last.show_id} type="button" autoFocus disabled={pending} onClick={() => { mark(last, false); }} aria-label={t("Undo for {0}", last.name)} className="cursor-pointer text-accent underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">[{t("Undo")}]</button>
        </p>
      )}
      {failed && !shown.some(({ show }) => show.show_id === failed.id) && <ActionError reason={failed.reason} signedOutText={t("to save shows.")} />}
    </section>
  );
}
