"use client";
import { useTranslations } from "@/utils/i18n/client";
import Image from "next/image";
import { useState } from "react";
import { Check } from "lucide-react";
import type { SeasonView } from "@/utils/data/seasons";
import { StarInput } from "@/components/ui/stars";

type EpisodeCardProps = {
  episode: SeasonView["episodes"][number];
  /** The first unticked episode of a season the user is in the middle of. */
  next: boolean;
  onTick: (watched: boolean) => void;
  onRate: (rating: number) => void;
};

/** An episode as a film still. Stars fill under the mouse, and rating an unticked episode ticks it too. */
export default function EpisodeCard({ episode: e, next, onTick, onRate }: EpisodeCardProps) {
  const t = useTranslations();
  const formatDate = (date: string) => new Date(date).toLocaleDateString(t.locale, { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
  const name = e.name || t("Episode {0}", e.number.toString());
  // A still that fails to load is tried again straight from TMDB, then gives way to the episode number.
  const [failures, setFailures] = useState(0);

  return (
    <li className="min-w-0">
      <div className={`group/still relative isolate aspect-video overflow-hidden rounded-xl bg-neutral-900 after:pointer-events-none after:absolute after:inset-0 after:z-20 after:rounded-xl after:ring-2 after:ring-inset ${next ? "after:ring-accent/70" : "after:ring-white/10"}`}>
        {e.still && failures < 2 ? (
          <div className="film-still absolute inset-0">
            <Image key={failures} src={e.still} unoptimized={failures > 0} onError={() => setFailures(failures + 1)} alt="" fill sizes="(min-width: 1280px) 25vw, (min-width: 640px) 33vw, 50vw" className={`object-cover ${e.aired ? "" : "brightness-[0.4]"}`} />
          </div>
        ) : (
          <span aria-hidden="true" className="absolute inset-0 grid place-items-center text-4xl font-semibold tabular-nums text-white/10">{e.number}</span>
        )}
        {next && <span className="subtitle absolute left-2.5 top-2 z-10 text-xs font-medium text-white">{t("Next up")}</span>}
        {e.aired && (
          <>
            <div aria-hidden="true" className={`absolute inset-x-0 bottom-0 z-10 h-1/2 bg-linear-to-t from-black/70 to-transparent ${e.rating ? "" : "pointer-fine:opacity-0 pointer-fine:group-hover/still:opacity-100 pointer-fine:group-focus-within/still:opacity-100"} transition-opacity`} />
            <div
              className={`absolute bottom-2 left-2 z-30 transition-opacity [&_svg:first-of-type]:text-white/35 ${e.rating ? "" : "pointer-fine:opacity-0 pointer-fine:group-hover/still:opacity-100 pointer-fine:focus-within:opacity-100"}`}
            >
              <StarInput rating={e.rating ?? 0} onRate={onRate} starClassName="size-6 sm:size-5" />
            </div>
          </>
        )}
        {e.aired && (
          <button
            type="button"
            aria-pressed={e.watched}
            aria-label={t("{0} episode {1} watched", e.watched ? t("Unmark") : t("Mark"), e.number.toString())}
            onClick={() => onTick(!e.watched)}
            className={`absolute right-2 top-2 z-30 grid size-8 place-items-center rounded-full border transition-colors ${e.watched ? "border-accent bg-accent text-black" : "border-white/50 bg-black/50 text-white/70 hover:border-white hover:text-white"}`}
          >
            <Check size={16} />
          </button>
        )}
      </div>
      <p className="mt-2 truncate text-sm text-white/85" title={name}>
        <span className="tabular-nums text-white/40">{e.number}. </span>
        {name}
      </p>
      <p className="text-xs text-white/40">{e.airDate ? (e.aired ? formatDate(e.airDate) : t("Airs {0}", formatDate(e.airDate))) : t("Air date unknown")}</p>
    </li>
  );
}
