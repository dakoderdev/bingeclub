"use client";
import { useTranslations } from "@/utils/i18n/client";
import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { deleteEntry } from "@/utils/data/actions";
import type { DiaryEntry } from "@/utils/data/diary";
import { run, type FailReason } from "@/utils/data/run";
import ActionError from "./actionError";
import { StarDisplay } from "./stars";

/**
 * The user's own entries for a show. Logs and ratings are listed one by one and can be deleted;
 * episode ticks are summed up per season, since they're unticked from the episode list.
 */
export default function Diary({ entries }: { entries: DiaryEntry[] }) {
  const t = useTranslations();
  const formatDate = (date: string) => new Date(date).toLocaleDateString(t.locale, { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

  const seasonName = (n: number) => (n === 0 ? t("Specials") : t("Season {0}", n.toString()));

  function title(entry: DiaryEntry) {
    if (entry.season === null) return t("Whole show");
    return entry.episode === null ? seasonName(entry.season) : t("{0}, episode {1}", seasonName(entry.season), entry.episode.toString());
  }
  const router = useRouter();
  const { slug } = useParams<{ slug: string }>();
  const [pending, setPending] = useState<number | null>(null);
  const [error, setError] = useState<FailReason | null>(null);
  // The first click arms the button, the second deletes.
  const [armed, setArmed] = useState<number | null>(null);

  if (entries.length === 0) return null;

  // Episode ticks without a rating or review are just progress.
  const isTick = (e: DiaryEntry) => e.episode !== null && e.rating === null && e.review === null;
  const logs = entries.filter((e) => !isTick(e));
  const ticks = new Map<number, number>();
  for (const e of entries) if (isTick(e) && e.season !== null) ticks.set(e.season, (ticks.get(e.season) ?? 0) + 1);
  const tickSummary = [...ticks].sort(([a], [b]) => (a === 0 ? 1 : b === 0 ? -1 : a - b));

  const remove = async (entry: DiaryEntry) => {
    if (pending !== null) return;
    if (armed !== entry.id) {
      setArmed(entry.id);
      return;
    }
    setPending(entry.id);
    const result = await run(() => deleteEntry(entry.id));
    setError(result.ok ? null : result.reason);
    if (result.ok) router.refresh();
    setPending(null);
  };

  return (
    <details className="group mb-12 rounded-2xl border border-white/10 bg-neutral-900/40">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-white/80">
        <span>{t("Your diary")}</span>
        <span className="text-xs text-white/40">
          {logs.length} {logs.length === 1 ? t("entry") : t("entries")} · {[...ticks.values()].reduce((a, b) => a + b, 0)} {t("episodes ticked")}
          <span className="ml-2 inline-block transition-transform group-open:rotate-180">▾</span>
        </span>
      </summary>
      <div className="flex flex-col gap-4 border-t border-white/10 p-4">
        <ActionError reason={error} signedOutText={t("to edit your diary.")} />
        {logs.length > 0 && (
          <ul className="flex max-h-80 flex-col divide-y divide-white/5 overflow-y-auto">
            {logs.map((entry) => (
              <li key={entry.id} className="flex items-center gap-4 py-2.5">
                <div className="w-24 shrink-0 text-xs tabular-nums text-white/40">{entry.watchedOn ? formatDate(entry.watchedOn) : t("No date")}</div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm text-white/85">{title(entry)}</p>
                  {entry.review && <p className="truncate text-xs text-white/45">{entry.review}</p>}
                </div>
                {entry.rating !== null && <StarDisplay rating={entry.rating} starClassName="w-3.5 h-3.5" />}
                {entry.review && (
                  <Link href={`/shows/${slug}/reviews/${entry.id.toString()}`} className="shrink-0 text-xs text-white/50 hover:text-white">
                    {t("Edit")}
                  </Link>
                )}
                <button
                  type="button"
                  disabled={pending !== null}
                  onClick={() => void remove(entry)}
                  onBlur={() => setArmed(null)}
                  aria-label={t("{0} entry for {1}", armed === entry.id ? t("Confirm deleting") : t("Delete"), title(entry))}
                  className={`shrink-0 text-xs transition-colors hover:text-red-300 disabled:opacity-40 ${armed === entry.id ? "text-red-300" : "text-white/30"}`}
                >
                  {armed === entry.id ? (entry.review ? t("Delete with review?") : t("Delete?")) : <Trash2 size={15} />}
                </button>
              </li>
            ))}
          </ul>
        )}
        {tickSummary.length > 0 && (
          <div className="flex flex-col gap-2">
            <p className="text-xs text-white/40">{t("Episodes ticked · untick them in the episode list")}</p>
            <div className="flex flex-wrap gap-1.5">
              {tickSummary.map(([season, count]) => (
                <span key={season} className="rounded-md border border-white/10 px-2 py-0.5 text-xs text-white/70">
                  {season === 0 ? t("Specials") : `S${season.toString()}`} <span className="text-white/40">· {count}</span>
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </details>
  );
}
