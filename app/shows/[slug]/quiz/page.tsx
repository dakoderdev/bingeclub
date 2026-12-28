import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import QuizPage from "@/components/quiz/quizPage";
import QuizReview from "@/components/quiz/quizReview";
import { ROW_GUTTER } from "@/components/ui/rowGutter";
import { getShowById } from "@/utils/data/shows";
import { getTranslations } from "@/utils/i18n/server";
import { linkPreview } from "@/utils/linkPreview";
import { getQuiz } from "@/utils/quiz";
import { canSuggest } from "@/utils/quiz/suggestionFile";
import { parseId } from "@/utils/show";

type PageProps = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: PageProps) {
  const t = await getTranslations();
  const showId = parseId((await params).slug) ?? 0;
  const [show, quiz] = [await getShowById(showId), getQuiz(showId)];
  if (!show || !quiz) return { title: t("Quiz") };
  const title = t("{0} quiz", show.name);
  return { title, ...linkPreview({ title, description: t("How well do you know {0}?", show.name), image: quiz.cover }) };
}

export default async function Page({ params, searchParams }: PageProps) {
  const showId = parseId((await params).slug) ?? 0;
  // The list of questions with their answers, for whoever checks them. Only on the developer's computer.
  if (!canSuggest || (await searchParams).review !== "1") return <QuizPage showId={showId} shared={null} />;
  const quiz = getQuiz(showId);
  const show = await getShowById(showId);
  if (!quiz || !show) notFound();
  return (
    <main className={`flex flex-col gap-5 pt-6 pb-16 sm:pt-8 ${ROW_GUTTER}`}>
      <Link href={`/shows/${showId.toString()}`} className="flex w-fit items-center gap-1.5 text-sm text-foreground/60 transition-colors hover:text-foreground">
        <ArrowLeft size={16} aria-hidden />
        {show.name}
      </Link>
      <QuizReview showId={showId} questions={quiz.questions} />
    </main>
  );
}
