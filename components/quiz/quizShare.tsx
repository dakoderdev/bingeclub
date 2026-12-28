"use client";
import { QUIZ_BUTTON } from "@/components/quiz/quiz";
import { useShare } from "@/components/ui/useShare";
import { useTranslations } from "@/utils/i18n/client";

type Props = {
  text: string;
  /** Everyone who opens this address joins the same ranking. Null until the score is saved. */
  path: string | null;
  saveFailed: boolean;
  onRetry: () => void;
  onReplay: () => void;
};

/** Sends the round to someone, or starts another with new questions. Phones open their share menu; computers copy the link. */
export default function QuizShare({ text, path, saveFailed, onRetry, onReplay }: Props) {
  const t = useTranslations();
  const { shared, share } = useShare();

  return (
    <div className="mt-8">
      <div className="flex flex-wrap gap-3">
        {saveFailed
          ? <button type="button" onClick={onRetry} className={QUIZ_BUTTON}>{t("Try again")}</button>
          : <button type="button" disabled={path === null} onClick={() => { if (path !== null) void share(path, text); }} className={`${QUIZ_BUTTON} disabled:opacity-50`}>{t("Share this round")}</button>}
        <button type="button" disabled={path === null && !saveFailed} onClick={onReplay} className="disabled:opacity-50 rounded-xl border border-white/15 px-5 py-3 transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">{t("Play a new round")}</button>
      </div>
      {saveFailed && <p role="alert" className="mt-2 text-sm text-red-300">{t("Couldn't save your score. Check your connection and try again.")}</p>}
      <p role="status" className="mt-2 text-sm text-white/60 empty:hidden">{shared === "copied" ? t("Link copied, ready to paste") : shared === "failed" ? t("Couldn't share the link. Try again.") : null}</p>
    </div>
  );
}
