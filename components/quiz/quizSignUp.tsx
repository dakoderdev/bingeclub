import Link from "next/link";
import { QUIZ_BUTTON } from "@/components/quiz/quiz";
import { useTranslations } from "@/utils/i18n/client";
import { withNext } from "@/utils/nextPath";

/** For visitors without an account. */
export default function QuizSignUp({ score, next }: { score: number; /** The round, which picks the score up once signed in. */ next: string }) {
  const t = useTranslations();
  return (
    <section className="mt-6 rounded-2xl border border-white/10 bg-neutral-900 p-5">
      <h2 className="text-xl font-semibold tracking-tight">{t("Keep your {0} points", score)}</h2>
      <p className="mt-1 text-white/65">{t("Create an account to save your score, challenge friends and track what you watch.")}</p>
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
        <Link href={withNext("/auth/signup", next)} className={QUIZ_BUTTON}>{t("Create account")}</Link>
        <Link href={withNext("/auth/login", next)} className="text-white/80 underline-offset-4 hover:underline">{t("Log in")}</Link>
      </div>
    </section>
  );
}
