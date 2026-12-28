"use client";
import { useTranslations } from "@/utils/i18n/client";

import { useState } from "react";
import { Heart } from "lucide-react";
import { setReviewLiked } from "@/utils/data/actions";
import { run, type FailReason } from "@/utils/data/run";
import ActionError from "@/components/ui/actionError";

export default function ReviewLike({ reviewId, initialLiked, initialCount, className = "px-5 py-4" }: { reviewId: number; initialLiked: boolean; initialCount: number; className?: string }) {
  const t = useTranslations();
  const [liked, setLiked] = useState(initialLiked);
  const [count, setCount] = useState(initialCount);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<FailReason | null>(null);

  const toggle = async () => {
    if (pending) return;
    setPending(true);
    const result = await run(() => setReviewLiked(reviewId, !liked));
    setPending(false);
    setError(result.ok ? null : result.reason);
    if (result.ok) {
      setCount((value) => value + (liked ? -1 : 1));
      setLiked(!liked);
    }
  };

  return (
    <div className={className}>
      <button type="button" onClick={() => void toggle()} disabled={pending} aria-label={liked ? t("Unlike review") : t("Like review")} aria-pressed={liked} className={`flex items-center gap-2 text-sm disabled:opacity-50 ${liked ? "text-accent" : "text-white/60 hover:text-white"}`}>
        <Heart size={18} fill={liked ? "currentColor" : "none"} /> {count}
      </button>
      <ActionError reason={error} signedOutText={t("to like reviews.")} />
    </div>
  );
}
