import { notFound } from "next/navigation";
import Quiz from "@/components/quiz/quiz";
import { getCurrentUser } from "@/utils/data/db";
import { getProfileHeader } from "@/utils/data/profile";
import { getShowById } from "@/utils/data/shows";
import { getTranslations } from "@/utils/i18n/server";
import { getQuiz, inLanguage } from "@/utils/quiz";
import type { SharedRound } from "@/utils/quiz/round";

/** A show's quiz: a shared round, or a new one. */
export default async function QuizPage({ showId, shared }: { showId: number; shared: SharedRound | null }) {
  const t = await getTranslations();
  const quiz = getQuiz(showId);
  if (!quiz) notFound();
  const [show, viewer] = await Promise.all([getShowById(showId), getCurrentUser()]);
  if (!show) notFound();
  const header = viewer && (await getProfileHeader(viewer.id));
  return (
    <main>
      <Quiz key={shared?.id} showId={showId} showName={show.name} cover={quiz.cover} poster={quiz.poster} pool={inLanguage(quiz.questions, t.locale)} shared={shared} you={header?.profile?.profile_picture ?? null} youId={viewer?.id ?? null} guest={!viewer} />
    </main>
  );
}
