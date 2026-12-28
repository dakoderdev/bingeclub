"use client";
import { useState } from "react";
import { TriangleAlert } from "lucide-react";
import { QUIZ_BUTTON } from "@/components/quiz/quiz";
import { useTranslations } from "@/utils/i18n/client";
import { NICKNAME_MAX } from "@/utils/quiz/round";

export function QuizSpoilers() {
  const t = useTranslations();
  return (
    <p className="flex items-center justify-center gap-2 text-sm text-white/80 lg:justify-start">
      <TriangleAlert size={16} aria-hidden="true" className="shrink-0" />
      {t("Spoilers for the whole show")}
    </p>
  );
}

/** Someone without an account picks the name the others will see, then starts. */
export default function QuizNickname({ taken, onStart }: { taken: string[]; onStart: (nickname: string) => void }) {
  const t = useTranslations();
  const [error, setError] = useState<string | null>(null);

  function submit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get("nickname");
    const nickname = typeof value === "string" ? value.trim() : "";
    if (!nickname) setError(t("Type a nickname first"));
    else if (taken.some((name) => name.toLowerCase() === nickname.toLowerCase())) setError(t("Someone already played as {0}", nickname));
    else onStart(nickname);
  }

  return (
    <form onSubmit={submit} noValidate className="mt-auto pt-6">
      <label id="nickname-label" htmlFor="nickname" className="text-sm text-white/80">{t("Your nickname")}</label>
      <div className="mt-2 flex flex-wrap gap-3">
        <input id="nickname" aria-labelledby="nickname-label" name="nickname" maxLength={NICKNAME_MAX} autoComplete="nickname" aria-invalid={error !== null} aria-describedby="nickname-error" onChange={() => setError(null)} className="min-w-0 flex-1 basis-44 rounded-xl border border-white/15 bg-neutral-900 px-4 py-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent" />
        {/* Above the button. Beside the input on a wide screen, so it goes over both there. */}
        <div className="basis-full lg:order-first"><QuizSpoilers /></div>
        <button type="submit" className={`${QUIZ_BUTTON} w-full justify-center lg:w-auto`}>{t("Start the quiz")}</button>
      </div>
      <p id="nickname-error" role="alert" className="mt-2 text-sm text-red-300 empty:hidden">{error}</p>
    </form>
  );
}
