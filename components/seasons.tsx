"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import type { SeasonView } from "@/utils/data/seasons";
import { rateSeasonOrEpisode, setEpisodeWatched, setSeasonWatched } from "@/utils/data/episodes";
import { run, type FailReason } from "@/utils/data/run";
import type { ActionResult } from "@/utils/data/actions";
import ActionError from "./actionError";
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

const formatDate = (date: string) => new Date(date).toLocaleDateString("en", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

function Progress({ watched, total }: { watched: number; total: number }) {
  const percent = total > 0 ? Math.round((watched / total) * 100) : 0;
  return (
    <div className="flex items-center gap-3 text-sm text-white/60">
      <div className="h-1.5 w-32 rounded-full bg-white/10 overflow-hidden" role="progressbar" aria-valuenow={watched} aria-valuemin={0} aria-valuemax={total} aria-label="Episodes watched">
        <div className="h-full bg-white/70" style={{ width: `${percent.toString()}%` }} />
      </div>
      {watched} of {total} watched
    </div>
  );
}

export default function Seasons({ showId, seasons, view, progress }: SeasonsProps) {
  const router = useRouter();
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<FailReason | null>(null);
  // Remembering which season was expanded collapses the list again when another season is picked.
  const [expandedSeason, setExpandedSeason] = useState<number | null>(null);

  if (seasons.length === 0) return null;

  const act = async (key: string, action: () => Promise<ActionResult>) => {
    if (pending) return;
    setPending(key);
    const result = await run(action);
    setError(result.ok ? null : result.reason);
    if (result.ok) router.refresh();
    setPending(null);
  };

  const airedEpisodes = view?.episodes.filter((e) => e.aired) ?? [];
  const seasonDone = (airedEpisodes.length > 0 && airedEpisodes.every((e) => e.watched));
  const canRateSeason = view?.episodes.some((e) => e.watched) ?? false;
  const collapsible = (view?.episodes.length ?? 0) > PREVIEW + 1;
  const expanded = !collapsible || expandedSeason === view?.number;
  const shown = expanded ? (view?.episodes ?? []) : (view?.episodes.slice(0, PREVIEW) ?? []);

  return (
    <section className="mb-12 flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-white/10 pb-3">
        <h2 className="text-3xl font-medium">Seasons</h2>
        {progress.watched !== null && <Progress watched={progress.watched} total={progress.total} />}
      </div>

      {/* One scrolling row on phones, faded at the edge to show there's more; wrapped rows from sm up. */}
      <nav className="-mx-8 flex gap-1.5 overflow-x-auto no-scrollbar px-8 mask-x-from-90% mask-x-to-100% sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:mask-none" aria-label="Seasons">
        {seasons.map((s) => {
          const current = s.number === view?.number;
          // Same rule as the show: every aired episode ticked is finished, some ticked is watching.
          const status = s.aired > 0 && s.ticked >= s.aired ? "Finished" : s.ticked > 0 ? "Watching" : null;
          const iconColour = current ? "" : "text-accent";
          return (
            <Link
              key={s.number}
              href={`?season=${s.number.toString()}`}
              scroll={false}
              aria-current={current ? "page" : undefined}
              title={status ?? undefined}
              className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-sm border transition-colors ${current ? "bg-solid text-black border-solid" : status === "Finished" ? "border-accent/60 bg-accent/15 text-white hover:bg-accent/25" : "border-white/15 text-white/60 hover:text-white"}`}
            >
              {status === "Finished" && <Check size={14} aria-hidden="true" className={iconColour} />}
              {status === "Watching" && <ProgressRing value={s.ticked / s.aired} width={14} height={14} className={iconColour} />}
              {s.number === 0 ? "Specials" : `Season ${s.number.toString()}`}
              {status && <span className="sr-only">, {status}</span>}
            </Link>
          );
        })}
      </nav>

      {view === null ? (
        <p className="text-sm text-white/45">This season isn&apos;t available.</p>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 text-sm text-white/60">
              <span title={canRateSeason ? undefined : "Tick an episode of this season to rate it"}>Rate {view.number === 0 ? "the specials" : "this season"}</span>
              <StarInput rating={view.seasonRating ?? 0} disabled={pending !== null || !canRateSeason} starClassName={`w-5 h-5 ${canRateSeason ? "" : "opacity-40"}`} onRate={(rating) => void act("season-rating", () => rateSeasonOrEpisode(showId, view.number, null, rating))} />
            </div>
            <button type="button" disabled={pending !== null || airedEpisodes.length === 0} onClick={() => void act("season", () => setSeasonWatched(showId, view.number, !seasonDone))} className="rounded-full border border-white/15 px-4 py-1.5 text-sm text-white/80 hover:border-white/30 hover:text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
              {seasonDone ? "Unmark season" : "Mark season watched"}
            </button>
          </div>
          <ActionError reason={error} signedOutText="to track episodes." />

          <div className="relative">
          <ol id="episode-list" className="flex flex-col divide-y divide-white/5 rounded-2xl border border-white/10 bg-neutral-900/40">
            {shown.map((e) => {
              const ticked = e.watched;
              return (
                <li key={e.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
                  <span className="w-6 text-sm tabular-nums text-white/40">{e.number}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-white/85">{e.name || `Episode ${e.number.toString()}`}</p>
                    <p className="text-xs text-white/40">{e.airDate ? (e.aired ? formatDate(e.airDate) : `Airs ${formatDate(e.airDate)}`) : "Air date unknown"}</p>
                  </div>
                  {e.watched && <StarInput rating={e.rating ?? 0} disabled={pending !== null} starClassName="w-4 h-4" onRate={(rating) => void act(`rate-${e.id.toString()}`, () => rateSeasonOrEpisode(showId, view.number, e.id, rating))} />}
                  <button
                    type="button"
                    aria-pressed={ticked}
                    aria-label={`${ticked ? "Unmark" : "Mark"} episode ${e.number.toString()} watched`}
                    title={e.aired ? undefined : "Hasn't aired yet"}
                    disabled={pending !== null || !e.aired}
                    onClick={() => void act(`ep-${e.id.toString()}`, () => setEpisodeWatched(showId, view.number, e.id, !e.watched))}
                    className={`grid h-8 w-8 place-items-center rounded-full border transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${ticked ? "border-accent bg-accent text-black" : "border-white/20 text-white/40 hover:border-white/50"} ${pending === `ep-${e.id.toString()}` ? "animate-pulse" : ""}`}
                  >
                    <Check size={16} />
                  </button>
                </li>
              );
            })}
            {view.episodes.length === 0 && <li className="px-4 py-6 text-sm text-white/45">No episodes listed yet.</li>}
          </ol>
          {!expanded && <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-20 rounded-b-2xl bg-linear-to-t from-background to-transparent" />}
          </div>
          {collapsible && (
            <button type="button" aria-expanded={expanded} aria-controls="episode-list" onClick={() => setExpandedSeason(expanded ? null : view.number)} className="-mt-2 self-center rounded-full border border-white/15 bg-background px-4 py-1.5 text-sm text-white/70 transition-colors hover:border-white/30 hover:text-white">
              {expanded ? "Show fewer" : `Show all ${view.episodes.length.toString()} episodes`}
            </button>
          )}
        </>
      )}
    </section>
  );
}
