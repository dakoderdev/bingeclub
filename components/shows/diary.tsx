"use client";
import { useTranslations } from "@/utils/i18n/client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useParams, useRouter } from "next/navigation";
import { Trash2, X } from "lucide-react";
import { deleteEntry } from "@/utils/data/actions";
import type { DiaryEntry } from "@/utils/data/diary";
import { run, type FailReason } from "@/utils/data/run";
import ActionError from "@/components/ui/actionError";
import { StarDisplay } from "@/components/ui/stars";

/** Entries a group shows before the rest are asked for. */
const PREVIEW = 5;

/**
 * A row for the show page's actions that opens the user's history with a show: their logs, ratings and reviews, each deletable, with the
 * whole show, seasons and episodes kept apart. Bare episode ticks are left out; the episode grid shows those.
 */
export default function Diary({ entries, showName, still }: { entries: DiaryEntry[]; showName: string; still: string | null }) {
  const t = useTranslations();
  const formatDate = (date: string) => new Date(date).toLocaleDateString(t.locale, { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

  const seasonName = (n: number) => (n === 0 ? t("Specials") : t("Season {0}", n.toString()));

  function title(entry: DiaryEntry) {
    if (entry.season === null) return t("Whole show");
    return entry.episode === null ? seasonName(entry.season) : t("{0}, episode {1}", seasonName(entry.season), entry.episode.toString());
  }
  /** What the entry covers, as short as an episode code. */
  const code = (entry: DiaryEntry) => {
    if (entry.season === null) return t("Show");
    const season = entry.season === 0 ? t("Specials") : `S${entry.season.toString()}`;
    return entry.episode === null ? season : `${season} E${entry.episode.toString()}`;
  };
  const router = useRouter();
  const { slug } = useParams<{ slug: string }>();
  const [pending, setPending] = useState<number | null>(null);
  const [error, setError] = useState<FailReason | null>(null);
  // The first click arms the button, the second deletes.
  const [armed, setArmed] = useState<number | null>(null);
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState<string[]>([]);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  const logs = entries.filter((e) => e.episode === null || e.rating !== null || e.review !== null);
  if (logs.length === 0) return null;
  const groups = [
    { label: t("Show"), rows: logs.filter((e) => e.season === null) },
    { label: t("Seasons"), rows: logs.filter((e) => e.season !== null && e.episode === null) },
    { label: t("Episodes"), rows: logs.filter((e) => e.episode !== null) },
  ].filter((group) => group.rows.length > 0);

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
    <>
      <button type="button" aria-haspopup="dialog" onClick={() => setOpen(true)} className="border-t border-white/10 py-3 text-sm text-white/80 transition-colors hover:bg-neutral-800/80 hover:text-white focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent">
        {t("Your diary")} <span className="tabular-nums text-white/50">· {logs.length}</span>
      </button>
      <dialog
        ref={dialogRef}
        aria-labelledby="diary-title"
        onClose={() => setOpen(false)}
        onClick={(ev) => {
          if (ev.target === ev.currentTarget) setOpen(false);
        }}
        className="fixed top-1/2 left-1/2 w-[calc(100%-1rem)] max-w-lg max-h-[92dvh] -translate-1/2 flex-col overflow-hidden rounded-2xl open:flex border border-white/10 bg-background text-white shadow-sm shadow-black/70 outline-0 backdrop:bg-background/80 backdrop:backdrop-blur-xs"
      >
        <header className="relative isolate flex aspect-[7/2] shrink-0 items-end justify-center overflow-hidden bg-neutral-900">
          {still && <div className="film-still absolute inset-0 -z-10"><Image src={still} alt="" fill sizes="512px" className="object-cover object-[50%_25%] brightness-75" /></div>}
          <h2 id="diary-title" className="subtitle relative z-10 max-w-full truncate px-4 pb-3 text-xl font-medium">{t("Your diary")} · {showName}</h2>
          <button type="button" onClick={() => setOpen(false)} aria-label={t("Close")} className="absolute top-2 right-2 z-10 grid size-8 place-items-center rounded-full bg-black/60 text-white/80 hover:text-white">
            <X size={16} />
          </button>
        </header>
        {/* Only the list scrolls, so the title and the close button stay put. */}
        <div className="flex min-h-0 flex-col gap-5 overflow-y-auto overscroll-contain p-4">
          <ActionError reason={error} signedOutText={t("to edit your diary.")} />
          {groups.map((group) => (
            <section key={group.label}>
              <h3 className="border-b border-white/10 pb-2 text-sm text-white/50">{group.label}</h3>
              <ul className="divide-y divide-white/5">
                {(expanded.includes(group.label) ? group.rows : group.rows.slice(0, PREVIEW)).map((entry) => (
                  <li key={entry.id} className="flex items-start gap-3 py-3">
                    <p className="w-16 shrink-0 text-sm font-medium tabular-nums text-white/90" title={title(entry)}>{code(entry)}</p>
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      {entry.episodeName && <p className="truncate text-sm text-white/70">{entry.episodeName}</p>}
                      {entry.review && (
                        <Link prefetch={false} href={`/shows/${slug}/reviews/${entry.id.toString()}`} className="line-clamp-2 text-sm text-white/70 wrap-anywhere hover:text-white">
                          “{entry.review}”
                        </Link>
                      )}
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        {entry.rating !== null && <StarDisplay rating={entry.rating} starClassName="size-3.5" />}
                        <span className="text-xs tabular-nums text-white/40">{entry.watchedOn ? formatDate(entry.watchedOn) : t("No date")}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={pending !== null}
                      onClick={() => void remove(entry)}
                      onBlur={() => setArmed(null)}
                      aria-label={t("{0} entry for {1}", armed === entry.id ? t("Confirm deleting") : t("Delete"), title(entry))}
                      className={`shrink-0 text-xs transition-colors hover:text-red-300 disabled:opacity-40 ${armed === entry.id ? "text-red-300" : "text-white/30"}`}
                    >
                      {armed === entry.id ? (entry.review ? t("Delete with review?") : t("Delete?")) : <Trash2 size={16} />}
                    </button>
                  </li>
                ))}
              </ul>
              {group.rows.length > PREVIEW && (
                <button type="button" aria-expanded={expanded.includes(group.label)} onClick={() => setExpanded(expanded.includes(group.label) ? expanded.filter((label) => label !== group.label) : [...expanded, group.label])} className="mt-1 text-sm text-white/60 underline underline-offset-4 transition-colors hover:text-white">
                  {expanded.includes(group.label) ? t("Show fewer") : t("Show all {0} entries", group.rows.length.toString())}
                </button>
              )}
            </section>
          ))}
        </div>
      </dialog>
    </>
  );
}
