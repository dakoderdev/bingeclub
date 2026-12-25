"use client";
import { useTranslations } from "@/utils/i18n/client";

import { startTransition, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Poster from "./poster";
import { localToday } from "@/utils/date";
import { useRouter } from "next/navigation";
import { logWatch } from "@/utils/data/actions";
import { run, type FailReason } from "@/utils/data/run";
import ActionError from "./actionError";
import { LIKE_PATH } from "./icons";
import { StarInput } from "./stars";
import LogScope, { type LogSeason, type Scope } from "./logScope";

export type ShowLogSummary = {
  show_id: number;
  name: string;
  img_vertical: string | null;
  /** Aired seasons, specials aside. */
  seasons: LogSeason[];
  /** Whether the user has ticked any episode. */
  ticked: boolean;
};

function LikeButton({ liked, setLiked }: { liked: boolean; setLiked: (l: boolean) => void }) {
  const t = useTranslations();
  return (
    <button
      type="button"
      onClick={() => setLiked(!liked)}
      className={`group flex flex-col w-12 h-12 items-center justify-center cursor-pointer transition-colors
        ${liked ? "text-accent" : "text-white/10"}`}
      aria-pressed={liked}
      aria-label={liked ? t("Unlike") : t("Like")}
    >
      <svg className={`${liked ? "" : "stroke-[0.5px] stroke-white/10"} group-hover:scale-105 transition-all group-active:scale-110 w-6 h-6`} viewBox="0 0 24 24" fill="currentColor">
        <path stroke="none" d="M0 0h24v24H0z" fill="none" />
        <path d={LIKE_PATH} />
      </svg>
    </button>
  );
}

type UserChoices = { saved: boolean; watched: boolean; liked: boolean };

type InitialReview = { rating: number | null; comment: string | null } | null;
const SLOW_SAVE_DELAY_MS = 12_000;

export default function LogShowDialog({
  open,
  onClose,
  saving,
  setSaving,
  show,
  userChoices,
  initialReview,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  saving: boolean;
  setSaving: (saving: boolean) => void;
  show: ShowLogSummary;
  userChoices: UserChoices;
  initialReview: InitialReview;
  onSaved?: (userChoices: UserChoices) => void;
}) {
  const t = useTranslations();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const router = useRouter();

  const savingRef = useRef(false);
  const [slow, setSlow] = useState(false);
  const [error, setError] = useState<FailReason | null>(null);

  // A finished show is most likely a rewatch; otherwise nothing is ticked until the user says so.
  const initialFormState = useMemo(
    () => ({
      scope: (userChoices.watched ? "show" : "seasons") as Scope,
      picked: [] as number[],
      remembersDate: true,
      watchedDate: localToday(),
      rating: initialReview?.rating ?? 0,
      liked: !!userChoices.liked,
      thoughts: initialReview?.comment?.trim() ?? "",
      containsSpoilers: false,
    }),
    [userChoices.watched, initialReview?.rating, initialReview?.comment, userChoices.liked],
  );

  const [formState, setFormState] = useState(initialFormState);
  const set = <K extends keyof typeof formState>(key: K, value: (typeof formState)[K]) => setFormState((prev) => ({ ...prev, [key]: value }));

  const covered = formState.scope === "show" ? show.seasons : formState.scope === "seasons" ? show.seasons.filter((s) => formState.picked.includes(s.number)) : [];
  const episodeCount = covered.reduce((sum, s) => sum + s.aired, 0);
  const missingSeasons = formState.scope === "seasons" && formState.picked.length === 0;
  const saveUnconfirmed = error === "failed";
  const lastPicked = formState.picked.at(-1);
  const summary =
    formState.scope === "review"
      ? t("Adds a diary entry. Your ticked episodes stay as they are.")
      : missingSeasons
        ? t("Pick the seasons you watched.")
        : t("Marks {0} {1} watched{2}.", episodeCount.toString(), episodeCount === 1 ? t("episode") : t("episodes"), formState.scope === "seasons" && lastPicked !== undefined ? t(". Your rating and review go on season {0}", lastPicked.toString()) : "");

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  useEffect(() => {
    if (!saving) return;
    const timer = window.setTimeout(() => {
      if (savingRef.current) setSlow(true);
    }, SLOW_SAVE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [saving]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (saving || savingRef.current || missingSeasons) return;
    savingRef.current = true;
    setSaving(true);
    setError(null);
    setSlow(false);
    const comment = formState.thoughts.trim() || null;
    const nextUserChoices = {
      saved: userChoices.saved,
      // Finishing ticks every aired episode; anything less is settled by the refresh.
      watched: formState.scope === "show" || userChoices.watched,
      liked: formState.liked,
    };

    const result = await run(() =>
      logWatch({
        showId: show.show_id,
        saved: nextUserChoices.saved,
        liked: nextUserChoices.liked,
        rating: formState.rating,
        comment,
        containsSpoilers: formState.containsSpoilers,
        watchedAt: formState.remembersDate ? formState.watchedDate : null,
        seasonsWatched: formState.scope === "review" ? null : covered.map((s) => s.number),
      }),
    );

    savingRef.current = false;
    setSaving(false);
    if (!result.ok) {
      setError(result.reason);
      return;
    }

    onClose();
    // Shown until the refresh brings the saved values.
    startTransition(() => {
      onSaved?.(nextUserChoices);
      router.refresh();
    });
  };

  return (
    <dialog
      ref={dialogRef}
      onCancel={(ev) => {
        ev.preventDefault();
        onClose();
      }}
      onClick={(ev) => {
        if (ev.target === ev.currentTarget) onClose();
      }}
      className="fixed justify-center items-center bg-transparent w-full max-w-[100vw] top-1/2 left-1/2 -translate-1/2 outline-0 backdrop:bg-background/80 backdrop:backdrop-blur-xs open:flex"
    >
      <div className="p-4 z-2 rounded-2xl w-full max-w-xl bg-background border border-white/20 shadow-sm shadow-black/70 text-white relative">
        <button type="button" onClick={onClose} className="absolute top-3 right-3 text-white/40 hover:text-white text-sm">
          ✕
        </button>
        <p className="text-lg font-medium pb-2 mb-5 border-b border-white/10 w-full pr-6 truncate">{t("Log")} {show.name}</p>
        <form onSubmit={(ev) => void handleSave(ev)} className="flex flex-col gap-4 text-sm text-white/80">
          <LogScope scope={formState.scope} setScope={(scope) => set("scope", scope)} canReview={show.ticked} seasons={show.seasons} picked={formState.picked} setPicked={(picked) => set("picked", picked)} />
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
            <label className="flex items-center gap-2">
              {t("Watched on")}
              <input aria-label={t("Watched on")} type="date" max={localToday()} value={formState.watchedDate} onChange={(ev) => set("watchedDate", ev.target.value)} disabled={!formState.remembersDate} className="bg-neutral-800 border border-white/10 rounded px-2 py-1 disabled:opacity-40" />
            </label>
            <label className="flex items-center gap-2 text-white/60">
              <input aria-label={t("I don't remember when")} type="checkbox" checked={!formState.remembersDate} onChange={() => set("remembersDate", !formState.remembersDate)} />
              {t("I don't remember when")}
            </label>
          </div>
          <textarea aria-label={t("Review")} maxLength={10_000} value={formState.thoughts} onChange={(ev) => set("thoughts", ev.target.value)} placeholder={t("Write a review (optional)…")} className="min-h-[120px] resize-none bg-neutral-800 border border-white/10 rounded-lg p-2" />
          <label className="flex items-center gap-2 text-white/70"><input aria-label={t("Contains spoilers")} type="checkbox" checked={formState.containsSpoilers} onChange={(ev) => set("containsSpoilers", ev.target.checked)} /> {t("Contains spoilers")}</label>
          <p className={`text-xs ${missingSeasons ? "text-white/40" : "text-accent/80"}`} aria-live="polite">{summary}</p>
          <ActionError reason={saveUnconfirmed ? null : error} signedOutText={t("to log your watch.")} />
          {((saving && slow) || saveUnconfirmed) && (
            <div className="space-y-1 text-xs">
              <p role={saveUnconfirmed ? "alert" : "status"}>
                {saveUnconfirmed ? t("Couldn’t confirm the save. Check your diary before trying again.") : t("This is taking longer than usual. You can keep waiting or reload to check your diary.")}{" "}
                {t("Reloading clears this draft.")}
              </p>
              <button type="button" onClick={() => window.location.reload()} className="cursor-pointer underline hover:text-white">{t("Reload to check")}</button>
            </div>
          )}
          <section className="flex gap-3 items-center flex-wrap">
            <div className="flex-1 min-w-0 h-12 flex items-center justify-left gap-2">
              <StarInput rating={formState.rating} onRate={(rating) => set("rating", formState.rating === rating ? 0 : rating)} />
            </div>
            <LikeButton liked={formState.liked} setLiked={(liked) => set("liked", liked)} />
            <button type="submit" disabled={saving || missingSeasons} className="relative w-24 py-3 px-2 bg-solid text-black font-medium hover:bg-white cursor-pointer transition-colors overflow-hidden rounded-full flex items-center justify-center z-2 save disabled:opacity-50 disabled:cursor-not-allowed">
              {saving ? t("Saving…") : t("Save")}
            </button>
          </section>
        </form>
      </div>
      <figure className="relative hidden lg:block w-fit h-fit -ml-6 before:inset-0 before:absolute -translate-x-1/8 rotate-3 before:ring-2 before:ring-inset before:ring-white/10 before:rounded-xl shadow-md shadow-black/30">
        <Poster className="rounded-xl object-cover w-[200px] h-[300px]" src={show.img_vertical} name={show.name} width={200} height={300} sizes="200px" />
      </figure>
    </dialog>
  );
}
