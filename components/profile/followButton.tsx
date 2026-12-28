"use client";
import { useTranslations } from "@/utils/i18n/client";

import { useState, useTransition } from "react";
import { setFollowing } from "@/utils/data/actions";
import { run, type FailReason } from "@/utils/data/run";
import ActionError from "@/components/ui/actionError";

/** `wide` fills the width on phones, for the profile header. */
export default function FollowButton({ userId, following, wide = false }: { userId: string; following: boolean; wide?: boolean }) {
  const t = useTranslations();
  const [pending, start] = useTransition();
  const [error, setError] = useState<FailReason | null>(null);

  const toggle = () => {
    start(async () => {
      const result = await run(() => setFollowing(userId, !following));
      setError(result.ok ? null : result.reason);
    });
  };

  return (
    <div className={`flex flex-col gap-2 sm:items-end ${wide ? "items-center max-sm:w-full" : "items-start"}`}>
      <button type="button" onClick={toggle} disabled={pending} className={`min-w-26 ${wide ? "max-sm:w-full" : ""} rounded-full border px-5 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-50 ${following ? "border-white/15 text-white/80 hover:border-white/30 hover:text-white" : "border-transparent bg-solid text-black hover:bg-white"}`}>
        {following ? t("Unfollow") : t("Follow")}
      </button>
      <ActionError reason={error} signedOutText={t("to follow people.")} />
    </div>
  );
}
