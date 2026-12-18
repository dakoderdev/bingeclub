"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { deleteEntry } from "@/utils/data/actions";
import type { DiaryEntry } from "@/utils/data/diary";
import { run, type FailReason } from "@/utils/data/run";
import ActionError from "./actionError";
import { StarDisplay } from "./stars";

const formatDate = (date: string) => new Date(date).toLocaleDateString("en", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

function title(entry: DiaryEntry) {
  if (entry.season === null) return "Whole show";
  const season = entry.season === 0 ? "Specials" : `Season ${entry.season.toString()}`;
  return entry.episode === null ? season : `${season}, episode ${entry.episode.toString()}`;
}

/** The user's own entries for a show, each of which can be deleted on its own. */
export default function Diary({ entries }: { entries: DiaryEntry[] }) {
  const router = useRouter();
  const [pending, setPending] = useState<number | null>(null);
  const [error, setError] = useState<FailReason | null>(null);

  // The first click arms the button, the second deletes.
  const [armed, setArmed] = useState<number | null>(null);

  if (entries.length === 0) return null;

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
    <details className="mb-12 rounded-2xl border border-white/10 bg-neutral-900/40">
      <summary className="cursor-pointer px-4 py-3 text-white/80">Your diary ({entries.length})</summary>
      <ActionError reason={error} signedOutText="to edit your diary." />
      <ul className="flex max-h-96 flex-col divide-y divide-white/5 overflow-y-auto border-t border-white/10">
        {entries.map((entry) => (
          <li key={entry.id} className="flex items-center gap-4 px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-white/85">{title(entry)}</p>
              <p className="truncate text-xs text-white/40">
                {entry.watchedOn ? formatDate(entry.watchedOn) : "Date unknown"}
                {entry.review ? ` · ${entry.review}` : ""}
              </p>
            </div>
            {entry.rating !== null && <StarDisplay rating={entry.rating} starClassName="w-4 h-4" />}
            <button type="button" disabled={pending !== null} onClick={() => void remove(entry)} onBlur={() => setArmed(null)} aria-label={`${armed === entry.id ? "Confirm deleting" : "Delete"} entry for ${title(entry)}`} className={`shrink-0 text-xs transition-colors hover:text-red-300 disabled:opacity-40 ${armed === entry.id ? "text-red-300" : "text-white/40"}`}>
              {armed === entry.id ? (entry.review ? "Delete with review?" : "Delete?") : <Trash2 size={16} />}
            </button>
          </li>
        ))}
      </ul>
    </details>
  );
}
