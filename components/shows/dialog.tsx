"use client";
import { useTranslations } from "@/utils/i18n/client";

import { startTransition, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import { X } from "lucide-react";
import { localToday } from "@/utils/date";
import { useRouter } from "next/navigation";
import { logWatch } from "@/utils/data/actions";
import { run, type FailReason } from "@/utils/data/run";
import ActionError from "@/components/ui/actionError";
import { LIKE_PATH } from "@/components/ui/icons";
import { StarInput } from "@/components/ui/stars";
import LogScope, { type LogSeason, type Scope } from "@/components/shows/logScope";

export type ShowLogSummary = {
  show_id: number;
  name: string;
  img_vertical: string | null;
  /** A wide image with no text on it, to open the log over. */
  still: string | null;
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

    const timer = window.setTimeout(() => setSlow(true), SLOW_SAVE_DELAY_MS);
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
    ).finally(() => window.clearTimeout(timer));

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
      className="fixed justify-center items-center bg-transparent w-full max-w-[100vw] top-1/2 left-1/2 -translate-1/2 outline-0 px-2 backdrop:bg-background/80 backdrop:backdrop-blur-xs open:flex"
    >
      <div className="w-full max-w-lg max-h-[96dvh] overflow-y-auto outline-0 rounded-2xl bg-background border border-white/10 shadow-sm shadow-black/70 text-white relative">
        <header className="relative isolate flex aspect-[7/2] shrink-0 items-end justify-center overflow-hidden bg-neutral-900">
          {show.still && <div className="film-still absolute inset-0 -z-10"><Image src={show.still} alt="" fill sizes="512px" className="object-cover object-[50%_25%] brightness-75" /></div>}
          <p className="subtitle relative z-10 max-w-full truncate px-4 pb-3 text-center text-xl font-medium">{t("Log")} {show.name}</p>
          <button type="button" onClick={onClose} aria-label={t("Close")} className="absolute top-2 right-2 z-10 grid size-8 place-items-center rounded-full bg-black/60 text-white/80 hover:text-white">
            <X size={16} />
          </button>
        </header>
        <form onSubmit={(ev) => void handleSave(ev)} className="flex flex-col gap-3 p-4 text-sm text-white/80">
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
          <textarea aria-label={t("Review")} maxLength={10_000} value={formState.thoughts} onChange={(ev) => set("thoughts", ev.target.value)} placeholder={t("Write a review (optional)…")} className="min-h-20 resize-none bg-neutral-800 border border-white/10 rounded-lg p-2" />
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
            <button type="submit" disabled={saving || missingSeasons} className="relative w-24 py-3 px-2 bg-solid text-black font-medium hover:bg-white cursor-pointer transition-colors rounded-full flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed">
              {saving ? t("Saving…") : t("Save")}
            </button>
          </section>
        </form>
      </div>
    </dialog>
  );
}
