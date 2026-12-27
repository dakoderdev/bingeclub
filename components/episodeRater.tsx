"use client";
import { useTranslations } from "@/utils/i18n/client";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import ActionError from "./actionError";
import { StarInput } from "./stars";
import { rateSeasonOrEpisode, setEpisodeWatched } from "@/utils/data/episodes";
import { run, type FailReason } from "@/utils/data/run";

type Episode = { season: number; id: number; code: string };

/**
 * "[Log S6 E5]", which turns into five stars under the mouse. They fill up to wherever it is, and a click logs the
 * episode with that rating. Touch and keyboard open the stars by pressing the label first.
 */
export default function EpisodeRater({ showId, episode, onLogged }: { showId: number; episode: Episode; onLogged: () => void }) {
  const t = useTranslations();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [logged, setLogged] = useState<Episode | null>(null);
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
    setRating(stars);
    setError(null);
    start(async () => {
      const ticked = await run(() => setEpisodeWatched(showId, episode.season, episode.id, true));
      const result = ticked.ok ? await run(() => rateSeasonOrEpisode(showId, episode.season, episode.id, stars)) : ticked;
      start(() => {
        close();
        setError(result.ok ? null : result.reason);
        // Ticked counts as logged even if its rating failed, so it can still be undone.
        if (!ticked.ok) return;
        setLogged(episode);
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

  return (
    <div className="flex shrink-0 flex-wrap items-center justify-end gap-x-4">
      <ActionError reason={error} signedOutText={t("to log your watch.")} />
      <p role="status" className="empty:hidden">
        {logged && !showStars && <>{t("{0} logged", logged.code)} <button type="button" onClick={() => { undo(logged); }} className="underline underline-offset-4 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-accent">{t("Undo")}</button></>}
      </p>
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
