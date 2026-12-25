"use client";
import { useTranslations } from "@/utils/i18n/client";
import Link from "next/link";
import type { FailReason } from "@/utils/data/run";

const MESSAGES: Record<Exclude<FailReason, "signed-out">, string> = {
  invalid: "That couldn't be saved.",
  failed: "Couldn't save. Check your connection and try again.",
  "review-failed": "Your watch was saved, but the review wasn't. Try again.",
  "not-watched": "Tick an episode you've watched first.",
  taken: "That username is taken. Pick another.",
};

/** Explains why a save failed, or renders nothing. */
export default function ActionError({ reason, signedOutText }: { reason: FailReason | null; signedOutText: string }) {
  const t = useTranslations();
  if (!reason) return null;
  return (
    <p role="alert" className="w-full max-w-80 text-center text-xs text-red-300/90">
      {reason === "signed-out" ? (
        <>
          <Link href="/auth/login" className="underline hover:text-red-200">
            {t("Log in")}
          </Link>{" "}
          {signedOutText}
        </>
      ) : (
        t(MESSAGES[reason])
      )}
    </p>
  );
}
