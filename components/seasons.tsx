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

type SeasonsProps = {
  showId: number;
  seasons: { number: number; name: string; episodeCount: number }[];
  view: SeasonView | null;
  progress: { watched: number | null; total: number };
};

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

  return (
    <section className="mb-12 flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-white/10 pb-3">
        <h2 className="text-3xl font-medium">Seasons</h2>
        {progress.watched !== null && <Progress watched={progress.watched} total={progress.total} />}
      </div>

      <nav className="flex gap-1.5 overflow-x-auto no-scrollbar" aria-label="Seasons">
        {seasons.map((s) => (
          <Link key={s.number} href={`?season=${s.number.toString()}`} scroll={false} aria-current={s.number === view?.number ? "page" : undefined} className={`shrink-0 rounded-full px-3 py-1 text-sm border transition-colors ${s.number === view?.number ? "bg-white text-black border-white" : "border-white/15 text-white/70 hover:text-white"}`}>
            {s.number === 0 ? "Specials" : `Season ${s.number.toString()}`}
          </Link>
        ))}
      </nav>

      {view === null ? (
        <p className="text-sm text-white/45">This season isn&apos;t available.</p>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 text-sm text-white/60">
              <span>Rate {view.number === 0 ? "the specials" : "this season"}</span>
              <StarInput rating={view.seasonRating ?? 0} disabled={pending !== null} starClassName="w-5 h-5" onRate={(rating) => void act("season-rating", () => rateSeasonOrEpisode(showId, view.number, null, rating))} />
            </div>
            <button type="button" disabled={pending !== null || airedEpisodes.length === 0} onClick={() => void act("season", () => setSeasonWatched(showId, view.number, !seasonDone))} className="rounded-full border border-white/15 px-4 py-1.5 text-sm text-white/80 hover:border-white/30 hover:text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
              {seasonDone ? "Unmark season" : "Mark season watched"}
            </button>
          </div>
          <ActionError reason={error} signedOutText="to track episodes." />

          <ol className="flex flex-col divide-y divide-white/5 rounded-2xl border border-white/10 bg-neutral-900/40">
            {view.episodes.map((e) => {
              const ticked = e.watched;
              return (
                <li key={e.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
                  <span className="w-6 text-sm tabular-nums text-white/40">{e.number}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-white/85">{e.name || `Episode ${e.number.toString()}`}</p>
                    <p className="text-xs text-white/40">{e.airDate ? (e.aired ? formatDate(e.airDate) : `Airs ${formatDate(e.airDate)}`) : "Air date unknown"}</p>
                  </div>
                  {e.aired && <StarInput rating={e.rating ?? 0} disabled={pending !== null} starClassName="w-4 h-4" onRate={(rating) => void act(`rate-${e.id.toString()}`, () => rateSeasonOrEpisode(showId, view.number, e.id, rating))} />}
                  <button
                    type="button"
                    aria-pressed={ticked}
                    aria-label={`${ticked ? "Unmark" : "Mark"} episode ${e.number.toString()} watched`}
                    title={e.aired ? undefined : "Hasn't aired yet"}
                    disabled={pending !== null || !e.aired}
                    onClick={() => void act(`ep-${e.id.toString()}`, () => setEpisodeWatched(showId, view.number, e.id, !e.watched))}
                    className={`grid h-8 w-8 place-items-center rounded-full border transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${ticked ? "border-white bg-white text-black" : "border-white/20 text-white/40 hover:border-white/50"} ${pending === `ep-${e.id.toString()}` ? "animate-pulse" : ""}`}
                  >
                    <Check size={16} />
                  </button>
                </li>
              );
            })}
            {view.episodes.length === 0 && <li className="px-4 py-6 text-sm text-white/45">No episodes listed yet.</li>}
          </ol>
        </>
      )}
    </section>
  );
}
