"use client";
import { useTranslations } from "@/utils/i18n/client";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import ActionError from "@/components/ui/actionError";
import { StarInput } from "@/components/ui/stars";
import { rateSeasonOrEpisode, setEpisodeDate, setEpisodeWatched } from "@/utils/data/episodes";
import { run, type FailReason } from "@/utils/data/run";
import { localToday } from "@/utils/date";

type Episode = { season: number; id: number; code: string };

// Taller on phones, so a thumb can hit it.
const ACTION = "underline underline-offset-4 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-accent max-sm:py-2";

/**
 * "[Log S6 E5]", which turns into five stars under the mouse. They fill up to wherever it is, and a click logs the
 * episode as watched today with that rating. Touch and keyboard open the stars by pressing the label first.
 */
export default function EpisodeRater({ showId, episode, onLogged }: { showId: number; episode: Episode; onLogged: () => void }) {
  const t = useTranslations();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [logged, setLogged] = useState<(Episode & { date: string }) | null>(null);
  /** The date being picked for the last logged episode, while its field is open. */
  const [newDate, setNewDate] = useState<string | null>(null);
  const [error, setError] = useState<FailReason | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const starsRef = useRef<HTMLDivElement>(null);
  const showStars = open || pending;

  const close = () => {
    setOpen(false);
    setRating(0);
  };

  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => { if (event.target instanceof Node && !boxRef.current?.contains(event.target)) close(); };
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") close(); };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  const log = (stars: number) => {
    const today = localToday();
    setRating(stars);
    setNewDate(null);
    setError(null);
    start(async () => {
      const ticked = await run(() => setEpisodeWatched(showId, episode.season, episode.id, true, today));
      const result = ticked.ok ? await run(() => rateSeasonOrEpisode(showId, episode.season, episode.id, stars)) : ticked;
      start(() => {
        close();
        setError(result.ok ? null : result.reason);
        // Ticked counts as logged even if its rating failed, so it can still be undone.
        if (!ticked.ok) return;
        setLogged({ ...episode, date: today });
        onLogged();
        router.refresh();
      });
    });
  };

  const undo = (last: Episode) => {
    start(async () => {
      const result = await run(() => setEpisodeWatched(showId, last.season, last.id, false));
      start(() => {
        setError(result.ok ? null : result.reason);
        if (!result.ok) return;
        setLogged(null);
        router.refresh();
      });
    });
  };

  const saveDate = (last: Episode, date: string) => {
    start(async () => {
      const result = await run(() => setEpisodeDate(last.id, date));
      start(() => {
        setError(result.ok ? null : result.reason);
        if (!result.ok) return;
        setLogged({ ...last, date });
        setNewDate(null);
        router.refresh();
      });
    });
  };

  const formatDate = (date: string) => new Date(date).toLocaleDateString(t.locale, { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

  return (
    // On phones, what was just logged takes a line of its own under the caption, so nothing runs off the screen.
    <div className={`flex flex-wrap items-center justify-end gap-x-4 sm:shrink-0 ${logged || error ? "max-sm:w-full" : "max-sm:ml-auto"}`}>
      <ActionError reason={error} signedOutText={t("to log your watch.")} />
      <p role="status" className="empty:hidden max-sm:w-full">
        {logged && !showStars && newDate === null && (
          <span className="flex flex-wrap items-center gap-x-4">
            <span className="max-sm:mr-auto">{logged.date === localToday() ? t("{0} logged today", logged.code) : t("{0} logged on {1}", logged.code, formatDate(logged.date))}</span>
            <button type="button" onClick={() => { undo(logged); }} className={ACTION}>{t("Undo")}</button>
            <button type="button" onClick={() => { setNewDate(logged.date); }} className={ACTION}>{t("Change date")}</button>
          </span>
        )}
      </p>
      {logged && !showStars && newDate !== null && (
        <form onSubmit={(event) => { event.preventDefault(); saveDate(logged, newDate); }} className="flex flex-wrap items-center gap-x-4 max-sm:w-full">
          <input type="date" autoFocus required max={localToday()} value={newDate} onChange={(event) => { setNewDate(event.target.value); }} aria-label={t("Watched on")} className="h-8 rounded-lg border border-white/10 bg-neutral-800 px-2 text-white" />
          <button type="submit" className={ACTION}>{t("Save")}</button>
          <button type="button" onClick={() => { setNewDate(null); }} className={ACTION}>{t("Cancel")}</button>
        </form>
      )}
      <div
        ref={boxRef}
        onPointerEnter={(event) => { if (event.pointerType === "mouse") setOpen(true); }}
        onPointerLeave={(event) => { if (event.pointerType === "mouse" && !pending) close(); }}
        className="relative"
      >
        <button type="button" onClick={() => { setOpen(true); }} aria-expanded={showStars} className={`py-1 text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${showStars ? "opacity-0" : ""}`}>[{t("Log {0}", episode.code)}]</button>
        {showStars && (
          // Covers the label, so a mouse can aim anywhere along it. The stars take up about the same box as the label. The stars inside are the keyboard's way in.
          <div
            onPointerMove={(event) => {
              const stars = starsRef.current?.getBoundingClientRect();
              if (event.pointerType !== "mouse" || pending || !stars) return;
              setRating(Math.min(Math.max(Math.ceil(((event.clientX - stars.left) / stars.width) * 10), 1), 10));
            }}
            onClick={(event) => { if (event.target === event.currentTarget && rating > 0 && !pending) log(rating); }}
            className={`absolute inset-0 flex cursor-pointer items-center justify-end transition-opacity duration-150 starting:opacity-0 motion-reduce:transition-none ${pending ? "opacity-50" : ""}`}
          >
            <div ref={starsRef}>
              <StarInput rating={rating} onRate={log} disabled={pending} starClassName="size-9 sm:size-5" />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
