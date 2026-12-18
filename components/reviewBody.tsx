"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { editReview } from "@/utils/data/actions";
import { run, type FailReason } from "@/utils/data/run";
import ActionError from "./actionError";
import { StarInput } from "./stars";

/** A review's text. Its author can edit the text and the rating in place. */
export default function ReviewBody({ reviewId, text, rating, own }: { reviewId: number; text: string; rating: number; own: boolean }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({ text, rating });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<FailReason | null>(null);

  const start = () => {
    setDraft({ text, rating });
    setError(null);
    setEditing(true);
  };

  const save = async (ev: FormEvent) => {
    ev.preventDefault();
    if (saving || !draft.text.trim()) return;
    setSaving(true);
    const result = await run(() => editReview(reviewId, draft.text, draft.rating));
    setSaving(false);
    if (!result.ok) {
      setError(result.reason);
      return;
    }
    setEditing(false);
    router.refresh();
  };

  if (!editing) {
    return (
      <div className="p-5">
        <p className="wrap-anywhere min-w-0 whitespace-pre-line text-white/70 text-base leading-relaxed">{text}</p>
        {own && (
          <button type="button" onClick={start} className="mt-4 rounded-full border border-white/15 px-4 py-1.5 text-sm text-white/80 transition-colors hover:border-white/30 hover:text-white">
            Edit review
          </button>
        )}
      </div>
    );
  }

  return (
    <form onSubmit={(ev) => void save(ev)} className="flex flex-col gap-3 p-5">
      <textarea aria-label="Review" maxLength={10_000} value={draft.text} onChange={(ev) => setDraft((prev) => ({ ...prev, text: ev.target.value }))} className="min-h-40 resize-y rounded-lg border border-white/10 bg-neutral-800 p-2 text-white/80" />
      <StarInput rating={draft.rating} onRate={(value) => setDraft((prev) => ({ ...prev, rating: prev.rating === value ? 0 : value }))} />
      <ActionError reason={error} signedOutText="to edit your review." />
      <div className="flex justify-end gap-2 text-sm">
        <button type="button" onClick={() => setEditing(false)} className="rounded-full border border-white/15 px-4 py-1.5 text-white/80 hover:text-white">
          Cancel
        </button>
        <button type="submit" disabled={saving || !draft.text.trim()} className="rounded-full bg-solid px-4 py-1.5 font-medium text-black hover:bg-white disabled:cursor-not-allowed disabled:opacity-50">
          {saving ? "…" : "Save"}
        </button>
      </div>
    </form>
  );
}
