import { notFound } from "next/navigation";
import QuizPage from "@/components/quiz/quizPage";
import { getRoundPreview, getSharedRound } from "@/utils/data/quiz";
import { getShowById } from "@/utils/data/shows";
import { translations } from "@/utils/i18n";
import { getTranslations } from "@/utils/i18n/server";
import { linkPreview } from "@/utils/linkPreview";
import { getQuiz } from "@/utils/quiz";
import { ROUND_LENGTH } from "@/utils/quiz/round";
import { parseId } from "@/utils/show";

type PageProps = { params: Promise<{ slug: string; round: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

/** The show, the round, and whose link it is. */
async function readAddress({ params, searchParams }: PageProps) {
  const [{ slug, round }, { from }] = await Promise.all([params, searchParams]);
  return { showId: parseId(slug) ?? 0, roundId: round, senderId: typeof from === "string" ? parseId(from) : null };
}

/** The preview apps show for the link. It never gives a score away. */
export async function generateMetadata(props: PageProps) {
  const { showId, roundId, senderId } = await readAddress(props);
  const t = await getTranslations();
  const [show, preview] = await Promise.all([getShowById(showId), getRoundPreview(showId, roundId, senderId)]);
  const quiz = getQuiz(showId);
  if (!show || !quiz || !preview) return { title: t("Quiz") };

  // Those apps don't say what language they want, so it goes out in the sender's.
  const inTheirs = translations[preview.locale];
  const { sender } = preview;
  return {
    title: t("{0} quiz", show.name),
    robots: { index: false },
    ...linkPreview({
      title: sender ? inTheirs("{0} challenges you to the {1} quiz", sender, show.name) : inTheirs("{0} quiz", show.name),
      description: sender ? inTheirs("{0} questions. Can you beat {1}?", ROUND_LENGTH, sender) : inTheirs("How well do you know {0}?", show.name),
      image: quiz.cover,
    }),
  };
}

export default async function Page(props: PageProps) {
  const { showId, roundId, senderId } = await readAddress(props);
  const shared = await getSharedRound(showId, roundId, senderId);
  if (!shared) notFound();
  return <QuizPage showId={showId} shared={shared} />;
}
