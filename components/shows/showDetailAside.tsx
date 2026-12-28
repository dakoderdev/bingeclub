"use client";
import { useTranslations } from "@/utils/i18n/client";
import { useOptimistic, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { rateShow, setShowChoices, setShowWatched, type ActionResult } from "@/utils/data/actions";
import { run, type FailReason } from "@/utils/data/run";
import ActionError from "@/components/ui/actionError";
import { LIKE_PATH, SAVE_PATH } from "@/components/ui/icons";
import ConfirmDialog from "@/components/ui/confirmDialog";
import ShareButton from "@/components/ui/shareButton";
import LogShowDialog, { type ShowLogSummary } from "@/components/shows/dialog";
import { StarInput } from "@/components/ui/stars";
import WatchButton, { type WatchProgress, type WatchStatus } from "@/components/posters/watchButton";

type UserChoices = { saved: boolean; watched: boolean; liked: boolean };

export function MainButtons({
  showId,
  choices,
  setChoices,
  progress,
  onStart,
  onResult,
}: {
  showId: number;
  choices: UserChoices;
  setChoices: (next: UserChoices) => void;
  progress: WatchProgress;
  onStart: () => void;
  onResult: (result: ActionResult) => void;
}) {
  const t = useTranslations();
  const [, startTransition] = useTransition();
  const [confirming, setConfirming] = useState<"finish" | "unmark" | null>(null);
  const router = useRouter();

  // choices.watched means every aired episode is ticked. That's Watched only once the show has ended; until then it's caught up.
  const status: WatchStatus = choices.watched ? (progress.ongoing ? "caught-up" : "watched") : progress.started ? "watching" : "none";
  const remaining = Math.max(progress.aired - progress.ticked, 0);

  const handleWatch = () => {
    if (status === "none") onStart();
    // Both change many ticks at once, so they ask first.
    else setConfirming(status === "watching" ? "finish" : "unmark");
  };

  const handleToggle = (key: keyof UserChoices) => {
    const next = { ...choices, [key]: !choices[key] };
    startTransition(async () => {
      setChoices(next);
      const result = await run(() => (key === "watched" ? setShowWatched(showId, next.watched) : setShowChoices(showId, { saved: next.saved, liked: next.liked })));
      startTransition(() => {
        onResult(result);
        if (result.ok) router.refresh();
      });
    });
  };

  return (
    <>
    <ConfirmDialog
      open={confirming === "finish"}
      tone="neutral"
      title={t("Mark the rest watched?")}
      body={t("This ticks the {0} aired {1} you haven't ticked yet.", remaining.toString(), remaining === 1 ? t("episode") : t("episodes"))}
      confirmLabel={t("Mark watched")}
      onCancel={() => setConfirming(null)}
      onConfirm={() => {
        setConfirming(null);
        handleToggle("watched");
      }}
    />
    <ConfirmDialog
      open={confirming === "unmark"}
      title={t("Unmark this show?")}
      body={t("This removes every episode you've ticked and every rating for this show. Entries with a written review are kept.")}
      confirmLabel={t("Unmark")}
      onCancel={() => setConfirming(null)}
      onConfirm={() => {
        setConfirming(null);
        handleToggle("watched");
      }}
    />
    <article className="place-items-center h-fit p-4 pt-2.5 pb-3.5 gap-1 bg-neutral-900/70 border border-white/10 shadow-sm shadow-black/80 rounded-2xl grid grid-cols-3 w-full max-w-80 font-inter">
      {(["Save", "Watched", "Like"] as const).map((label) => {
        if (label === "Watched") return <WatchButton key={label} status={status} progress={progress} onClick={handleWatch} />;
        const isSelected = label === "Save" ? choices.saved : choices.liked;
        return (
          <button
            key={label}
            type="button"
            onClick={() => handleToggle(label === "Save" ? "saved" : "liked")}
            className={`group flex flex-col w-full gap-0.5 items-center justify-center cursor-pointer transition-colors
              ${isSelected ? "text-accent" : "text-white/10"}`}
          >
            <svg className={`${isSelected ? "" : "stroke-[0.5px] stroke-white/10"} sm:group-hover:scale-105 transition-all text-inherit group-hover:active:scale-110 w-14 h-14 sm:w-[2.7rem] sm:h-[2.7rem]`} width={44} height={44} viewBox="0 0 24 24" fill="currentColor">
              <path stroke="none" d="M0 0h24v24H0z" fill="none" />
              {label === "Save" && <path d={SAVE_PATH} />}
              {label === "Like" && <path d={LIKE_PATH} />}
            </svg>
            <p className={`${isSelected ? "text-accent/90 rounded-sm" : "text-white/80"} text-xs whitespace-nowrap`}>{t(label)}</p>
          </button>
        );
      })}
    </article>
    </>
  );
}

export function Ratings({ showId, userRating, canRate, onUnwatched, onResult }: { showId: number; userRating: number | null; canRate: boolean; onUnwatched: (rating: number) => void; onResult: (result: ActionResult) => void }) {
  const t = useTranslations();
  const router = useRouter();
  const [rating, showRating] = useOptimistic(userRating ?? 0);
  const [, startTransition] = useTransition();

  const handleRate = (newRating: number) => {
    // With nothing ticked, ask what was watched first: the log menu takes the rating from here.
    if (!canRate) {
      onUnwatched(newRating);
      return;
    }
    startTransition(async () => {
      showRating(newRating);
      const result = await run(() => rateShow(showId, newRating));
      startTransition(() => {
        onResult(result);
        if (result.ok) router.refresh();
      });
    });
  };
  return (
    <article className="bg-neutral-900/70 border border-white/10 shadow-sm shadow-black/80 p-4 rounded-2xl text-white/80 justify-center gap-2 flex w-full max-w-80 items-center">
      <span className="text-xs">{t("Stars:")}</span>
      <StarInput rating={rating} onRate={handleRate} starClassName="w-10 h-10 sm:w-6 sm:h-6" />
    </article>
  );
}

export default function ShowDetailAside({ history, initialLogOpen, showId, show, userChoices, progress, userRating, canRate, initialReview }: { history: React.ReactNode; initialLogOpen: boolean; showId: number; show: ShowLogSummary; userChoices: { saved: boolean; watched: boolean; liked: boolean }; progress: WatchProgress; userRating: number | null; canRate: boolean; initialReview: { rating: number | null; comment: string | null } | null }) {
  const t = useTranslations();
  const [logOpen, setLogOpen] = useState(initialLogOpen);
  const [logSaving, setLogSaving] = useState(false);
  // A star clicked on an unwatched show, carried into the log menu.
  const [startRating, setStartRating] = useState<number | null>(null);
  const [error, setError] = useState<FailReason | null>(null);
  const report = (result: ActionResult) => setError(result.ok ? null : result.reason);
  const [choices, setChoices] = useOptimistic(userChoices);

  return (
    <aside className="shrink-0 flex flex-col items-center md:items-stretch gap-3 sm:gap-2 pt-2">
      <MainButtons showId={showId} choices={choices} setChoices={setChoices} progress={progress} onStart={() => setLogOpen(true)} onResult={report} />
      <Ratings showId={showId} userRating={userRating} canRate={canRate} onResult={report} onUnwatched={(value) => {
        setStartRating(value);
        setLogOpen(true);
      }} />
      <ActionError reason={error} signedOutText={t("to track and rate shows.")} />
      {(logOpen || logSaving) && (
        <LogShowDialog key={showId} open={logOpen} saving={logSaving} setSaving={setLogSaving} onClose={() => {
          setLogOpen(false);
          setStartRating(null);
        }} show={show} userChoices={choices} initialReview={startRating === null ? initialReview : { rating: startRating, comment: null }} onSaved={setChoices} />
      )}
      <div className="flex w-full max-w-80 flex-col overflow-hidden rounded-2xl border border-white/10 bg-neutral-900/70 shadow-sm shadow-black/80">
        <button type="button" onClick={() => setLogOpen(true)} className="py-3 text-sm text-white/80 transition-colors hover:bg-neutral-800/80 hover:text-white focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent">
          {t("Review or log…")}
        </button>
        <ShareButton label path={`/shows/${showId.toString()}`} className="w-full border-t border-white/10 py-3 text-white/80 hover:bg-neutral-800/80 hover:text-white focus-visible:-outline-offset-2" />
        {history}
      </div>
    </aside>
  );
}
