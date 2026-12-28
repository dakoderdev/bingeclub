"use client";
import { useTranslations } from "@/utils/i18n/client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { editReview } from "@/utils/data/actions";
import { run, type FailReason } from "@/utils/data/run";
import ActionError from "@/components/ui/actionError";
import { StarInput } from "@/components/ui/stars";
import SpoilerText from "@/components/ui/spoilerText";

/** A review's text. Its author can edit the text and the rating in place. */
export default function ReviewBody({ reviewId, text, rating, own, containsSpoilers, covered }: { reviewId: number; text: string; rating: number; own: boolean; containsSpoilers: boolean; covered: boolean }) {
  const t = useTranslations();
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({ text, rating, containsSpoilers });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<FailReason | null>(null);

  const start = () => {
    setDraft({ text, rating, containsSpoilers });
    setError(null);
    setEditing(true);
  };

  const save = async (ev: FormEvent) => {
    ev.preventDefault();
    if (saving || !draft.text.trim()) return;
    setSaving(true);
    const result = await run(() => editReview(reviewId, draft.text, draft.rating, draft.containsSpoilers));
    setSaving(false);
    if (!result.ok) {
      setError(result.reason);
      return;
    }
    setEditing(false);
    router.refresh();
  };

  // Short reviews read as a quote. Long ones need a calmer size to stay readable.
  const short = text.length <= 180;

  if (!editing) {
    return (
      <div className="flex w-full max-w-3xl flex-col items-center gap-4 text-center">
        <SpoilerText text={text} containsSpoilers={containsSpoilers || covered} notice={covered && !containsSpoilers ? t("You haven't reached this season.") : undefined} className={`w-full min-w-0 whitespace-pre-line text-white wrap-anywhere ${short ? "text-2xl font-medium text-balance before:content-[open-quote] after:content-[close-quote] sm:text-4xl" : "text-left text-lg leading-8"}`} />
        {own && (
          <button type="button" onClick={start} className="rounded-full border border-white/15 px-4 py-1.5 text-sm text-white/80 transition-colors hover:border-white/30 hover:text-white">
            {t("Edit review")}
          </button>
        )}
      </div>
    );
  }

  return (
    <form onSubmit={(ev) => void save(ev)} className="flex w-full max-w-3xl flex-col gap-3">
      <textarea aria-label={t("Review")} maxLength={10_000} value={draft.text} onChange={(ev) => setDraft((prev) => ({ ...prev, text: ev.target.value }))} className="min-h-40 resize-y rounded-lg border border-white/10 bg-neutral-800 p-2 text-white/80" />
      <label className="flex items-center gap-2 text-sm text-white/70"><input aria-label={t("Contains spoilers")} type="checkbox" checked={draft.containsSpoilers} onChange={(ev) => setDraft((prev) => ({ ...prev, containsSpoilers: ev.target.checked }))} /> {t("Contains spoilers")}</label>
      <StarInput rating={draft.rating} onRate={(value) => setDraft((prev) => ({ ...prev, rating: prev.rating === value ? 0 : value }))} />
      <ActionError reason={error} signedOutText={t("to edit your review.")} />
      <div className="flex justify-end gap-2 text-sm">
        <button type="button" onClick={() => setEditing(false)} className="rounded-full border border-white/15 px-4 py-1.5 text-white/80 hover:text-white">
          {t("Cancel")}
        </button>
        <button type="submit" disabled={saving || !draft.text.trim()} className="rounded-full bg-solid px-4 py-1.5 font-medium text-black hover:bg-white disabled:cursor-not-allowed disabled:opacity-50">
          {saving ? "…" : t("Save")}
        </button>
      </div>
    </form>
  );
}
