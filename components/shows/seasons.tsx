"use client";
import { useTranslations } from "@/utils/i18n/client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { SeasonView } from "@/utils/data/seasons";
import ActionError from "@/components/ui/actionError";
import LinkPending from "@/components/ui/linkPending";
import { useSeasonEdits } from "@/components/shows/useSeasonEdits";
import { StarInput } from "@/components/ui/stars";
import EpisodeCard from "@/components/shows/episodeCard";

type SeasonsProps = {
  showId: number;
  seasons: { number: number; name: string; episodeCount: number; aired: number; ticked: number }[];
  view: SeasonView | null;
  progress: { watched: number | null; total: number };
};

/** Episodes shown before the grid is expanded: two rows of four on wide screens. Narrower ones show six of them. */
const PREVIEW = 8;

/** Past this many seasons, each shrinks to its number. */
const MANY = 8;

export default function Seasons({ showId, seasons, view: savedView, progress }: SeasonsProps) {
  const t = useTranslations();
  const { view, error, tick, rate } = useSeasonEdits(showId, savedView);
  // Remembering which season was expanded collapses the list again when another season is picked.
  const [expandedSeason, setExpandedSeason] = useState<number | null>(null);

  // Where the run scrolls sideways, keeps the open season in sight.
  const runRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const bar = runRef.current;
    const current = bar?.querySelector<HTMLElement>("[aria-current]");
    if (bar && current) bar.scrollLeft = current.offsetLeft - (bar.clientWidth - current.clientWidth) / 2;
  }, [view?.number]);

  if (seasons.length === 0) return null;

  const tickedIn = (v: SeasonView | null) => v?.episodes.filter((e) => e.aired && e.watched).length ?? 0;
  // Ticks made just now, which the server's counts don't include yet.
  const unsaved = tickedIn(view) - tickedIn(savedView);
  const airedEpisodes = view?.episodes.filter((e) => e.aired) ?? [];
  const seasonDone = (airedEpisodes.length > 0 && airedEpisodes.every((e) => e.watched));
  const canRateSeason = view?.episodes.some((e) => e.watched) ?? false;
  const episodes = view?.episodes ?? [];
  const nextIndex = canRateSeason ? episodes.findIndex((e) => e.aired && !e.watched) : -1;
  const collapsible = episodes.length > 6;
  const expanded = !collapsible || expandedSeason === view?.number;
  // Always from the first episode, so watched ones never seem to have gone missing.
  const shown = expanded ? episodes : episodes.slice(0, PREVIEW);
  // The run in order, specials after it.
  const run = [...seasons].sort((a, b) => Number(a.number === 0) - Number(b.number === 0));

  const compact = seasons.length > MANY;

  return (
    <section className="mb-12 flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-white/10 pb-3">
        <h2 className="text-3xl font-medium">{t("Seasons")}</h2>
        {progress.watched !== null && (
          <p className="text-sm tabular-nums text-white/60">
            {progress.watched + (view?.number === 0 ? 0 : unsaved)} {t("of")} {progress.total} {t("watched")}
          </p>
        )}
      </div>

      {/* The whole run as one bar: each season is as wide as it is long, filled as far as the user has got.
          Long runs become equal numbered cells, in rows from sm up. Phones swipe along either. */}
      <nav ref={runRef} className={`relative -mx-8 flex gap-1 overflow-x-auto no-scrollbar px-8 sm:mx-0 sm:px-0 ${compact ? "sm:grid sm:grid-cols-[repeat(auto-fill,minmax(3.5rem,1fr))] sm:overflow-visible" : "sm:flex-wrap sm:overflow-visible"}`} aria-label={t("Seasons")}>
        {run.map((s) => {
          const current = s.number === view?.number;
          const ticked = s.ticked + (current ? unsaved : 0);
          const filled = s.aired > 0 ? Math.min(ticked / s.aired, 1) * 100 : 0;
          const name = s.number === 0 ? t("Specials") : t("Season {0}", s.number.toString());
          const count = ticked > 0 ? `${ticked.toString()}/${s.aired.toString()}` : s.aired.toString();
          return (
            <Link prefetch={false}
              key={s.number}
              href={`?season=${s.number.toString()}`}
              scroll={false}
              aria-current={current ? "page" : undefined}
              style={{ flexGrow: s.number === 0 ? 0 : Math.max(s.episodeCount, 1) }}
              title={compact ? `${name} · ${count}` : undefined}
              aria-label={`${name}, ${count}`}
              className={`flex shrink-0 flex-col rounded-lg px-1.5 py-2 transition-colors ${compact ? `basis-14 ${s.number === 0 ? "basis-24 sm:col-span-2" : ""}` : "basis-24"} ${current ? "bg-white/10 text-white" : "text-white/50 hover:bg-white/5 hover:text-white"}`}
            >
              <LinkPending className="w-full">
                <span className="flex w-full min-w-0 flex-col gap-2">
                  <span className="flex justify-between gap-2 whitespace-nowrap text-sm">
                    <span className={compact && s.number > 0 ? "w-full text-center tabular-nums" : ""}>{compact && s.number > 0 ? s.number : name}</span>
                    {!compact && <span className="text-xs tabular-nums text-white/40">{count}</span>}
                  </span>
                  <span aria-hidden="true" className="h-1 w-full overflow-hidden rounded-full bg-white/10">
                    <span className="block h-full rounded-full bg-accent" style={{ width: `${filled.toString()}%` }} />
                  </span>
                </span>
              </LinkPending>
            </Link>
          );
        })}
      </nav>

      {view === null ? (
        <p className="text-sm text-white/45">{t("This season isn't available.")}</p>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 text-sm text-white/60">
              <span title={canRateSeason ? undefined : t("Tick an episode of this season to rate it")}>{t("Rate")} {view.number === 0 ? t("the specials") : t("this season")}</span>
              <StarInput rating={view.seasonRating ?? 0} disabled={!canRateSeason} starClassName={`w-5 h-5 ${canRateSeason ? "" : "opacity-40"}`} onRate={(rating) => rate(view.number, null, rating)} />
            </div>
            <button type="button" disabled={airedEpisodes.length === 0} onClick={() => tick(view.number, null, !seasonDone)} className="rounded-full border border-white/15 px-4 py-1.5 text-sm text-white/80 hover:border-white/30 hover:text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
              {seasonDone ? t("Unmark season") : t("Mark season watched")}
            </button>
          </div>
          <ActionError reason={error} signedOutText={t("to track episodes.")} />

          <ol id="episode-list" className={`grid grid-cols-2 gap-x-2 gap-y-4 sm:gap-x-3 md:grid-cols-3 2xl:grid-cols-4 ${expanded ? "" : "max-2xl:[&>li:nth-child(n+7)]:hidden"}`}>
            {shown.map((e) => (
              <EpisodeCard
                key={e.id}
                episode={e}
                next={nextIndex >= 0 && episodes[nextIndex]?.id === e.id}
                onTick={(watched) => tick(view.number, e.id, watched)}
                onRate={(rating) => {
                  if (!e.watched) tick(view.number, e.id, true);
                  rate(view.number, e.id, rating);
                }}
              />
            ))}
            {episodes.length === 0 && <li className="col-span-full py-6 text-sm text-white/45">{t("No episodes listed yet.")}</li>}
          </ol>
          {collapsible && (
            <button type="button" aria-expanded={expanded} aria-controls="episode-list" onClick={() => setExpandedSeason(expanded ? null : view.number)} className={`self-center rounded-full border border-white/15 px-4 py-1.5 text-sm text-white/70 transition-colors hover:border-white/30 hover:text-white ${episodes.length > PREVIEW ? "" : "2xl:hidden"}`}>
              {expanded ? t("Show fewer") : t("Show all {0} episodes", view.episodes.length.toString())}
            </button>
          )}
        </>
      )}
    </section>
  );
}
