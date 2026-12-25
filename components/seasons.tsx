"use client";
import { useTranslations } from "@/utils/i18n/client";
import { useState } from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import type { SeasonView } from "@/utils/data/seasons";
import ActionError from "./actionError";
import LinkPending from "./linkPending";
import { useSeasonEdits } from "./useSeasonEdits";
import { StarInput } from "./stars";
import ProgressRing from "./progressRing";

type SeasonsProps = {
  showId: number;
  seasons: { number: number; name: string; episodeCount: number; aired: number; ticked: number }[];
  view: SeasonView | null;
  progress: { watched: number | null; total: number };
};

/** Episodes shown before the list is expanded. */
const PREVIEW = 3;


function Progress({ watched, total }: { watched: number; total: number }) {
  const t = useTranslations();
  const percent = total > 0 ? Math.round((watched / total) * 100) : 0;
  return (
    <div className="flex items-center gap-3 text-sm text-white/60">
      <div className="h-1.5 w-32 rounded-full bg-white/10 overflow-hidden" role="progressbar" aria-valuenow={watched} aria-valuemin={0} aria-valuemax={total} aria-label={t("Episodes watched")}>
        <div className="h-full bg-white/70" style={{ width: `${percent.toString()}%` }} />
      </div>
      {watched} {t("of")} {total} {t("watched")}
    </div>
  );
}

export default function Seasons({ showId, seasons, view: savedView, progress }: SeasonsProps) {
  const t = useTranslations();
  const formatDate = (date: string) => new Date(date).toLocaleDateString(t.locale, { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
  const { view, error, tick, rate } = useSeasonEdits(showId, savedView);
  // Remembering which season was expanded collapses the list again when another season is picked.
  const [expandedSeason, setExpandedSeason] = useState<number | null>(null);

  if (seasons.length === 0) return null;

  const tickedIn = (v: SeasonView | null) => v?.episodes.filter((e) => e.aired && e.watched).length ?? 0;
  // Ticks made just now, which the server's counts don't include yet.
  const unsaved = tickedIn(view) - tickedIn(savedView);
  const airedEpisodes = view?.episodes.filter((e) => e.aired) ?? [];
  const seasonDone = (airedEpisodes.length > 0 && airedEpisodes.every((e) => e.watched));
  const canRateSeason = view?.episodes.some((e) => e.watched) ?? false;
  const collapsible = (view?.episodes.length ?? 0) > PREVIEW + 1;
  const expanded = !collapsible || expandedSeason === view?.number;
  const shown = expanded ? (view?.episodes ?? []) : (view?.episodes.slice(0, PREVIEW) ?? []);

  return (
    <section className="mb-12 flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-white/10 pb-3">
        <h2 className="text-3xl font-medium">{t("Seasons")}</h2>
        {progress.watched !== null && <Progress watched={progress.watched + (view?.number === 0 ? 0 : unsaved)} total={progress.total} />}
      </div>

      {/* One scrolling row on phones, faded at the edge to show there's more; wrapped rows from sm up. */}
      <nav className="-mx-8 flex gap-1.5 overflow-x-auto no-scrollbar px-8 mask-x-from-90% mask-x-to-100% sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:mask-none" aria-label={t("Seasons")}>
        {seasons.map((s) => {
          const current = s.number === view?.number;
          // Same rule as the show: every aired episode ticked is finished, some ticked is watching.
          const ticked = s.ticked + (current ? unsaved : 0);
          const status = s.aired > 0 && ticked >= s.aired ? "Finished" : ticked > 0 ? "Watching" : null;
          const iconColour = current ? "" : "text-accent";
          return (
            <Link
              key={s.number}
              href={`?season=${s.number.toString()}`}
              scroll={false}
              aria-current={current ? "page" : undefined}
              title={status ? t(status) : undefined}
              className={`shrink-0 rounded-full px-3 py-1 text-sm border transition-colors ${current ? "bg-solid text-black border-solid" : status === "Finished" ? "border-accent/60 bg-accent/15 text-white hover:bg-accent/25" : "border-white/15 text-white/60 hover:text-white"}`}
            >
              <LinkPending>
              {status === "Finished" && <Check size={14} aria-hidden="true" className={iconColour} />}
              {status === "Watching" && <ProgressRing value={ticked / s.aired} width={14} height={14} className={iconColour} />}
              {s.number === 0 ? t("Specials") : t("Season {0}", s.number.toString())}
              {status && <span className="sr-only">, {status}</span>}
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

          <div className="relative">
          <ol id="episode-list" className="flex flex-col divide-y divide-white/5 rounded-2xl border border-white/10 bg-neutral-900/40">
            {shown.map((e) => {
              const ticked = e.watched;
              return (
                <li key={e.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
                  <span className="w-6 text-sm tabular-nums text-white/40">{e.number}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-white/85">{e.name || t("Episode {0}", e.number.toString())}</p>
                    <p className="text-xs text-white/40">{e.airDate ? (e.aired ? formatDate(e.airDate) : t("Airs {0}", formatDate(e.airDate))) : t("Air date unknown")}</p>
                  </div>
                  {e.watched && <StarInput rating={e.rating ?? 0} starClassName="w-4 h-4" onRate={(rating) => rate(view.number, e.id, rating)} />}
                  <button
                    type="button"
                    aria-pressed={ticked}
                    aria-label={t("{0} episode {1} watched", ticked ? t("Unmark") : t("Mark"), e.number.toString())}
                    title={e.aired ? undefined : t("Hasn't aired yet")}
                    disabled={!e.aired}
                    onClick={() => tick(view.number, e.id, !e.watched)}
                    className={`grid h-8 w-8 place-items-center rounded-full border transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${ticked ? "border-accent bg-accent text-black" : "border-white/20 text-white/40 hover:border-white/50"}`}
                  >
                    <Check size={16} />
                  </button>
                </li>
              );
            })}
            {view.episodes.length === 0 && <li className="px-4 py-6 text-sm text-white/45">{t("No episodes listed yet.")}</li>}
          </ol>
          {!expanded && <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-20 rounded-b-2xl bg-linear-to-t from-background to-transparent" />}
          </div>
          {collapsible && (
            <button type="button" aria-expanded={expanded} aria-controls="episode-list" onClick={() => setExpandedSeason(expanded ? null : view.number)} className="-mt-2 self-center rounded-full border border-white/15 bg-background px-4 py-1.5 text-sm text-white/70 transition-colors hover:border-white/30 hover:text-white">
              {expanded ? t("Show fewer") : t("Show all {0} episodes", view.episodes.length.toString())}
            </button>
          )}
        </>
      )}
    </section>
  );
}
