import QuizFace from "@/components/quiz/quizFace";
import { QUIZ_BUTTON } from "@/components/quiz/quiz";
import QuizAvatars from "@/components/quiz/quizAvatars";
import QuizNickname, { QuizSpoilers } from "@/components/quiz/quizNickname";
import QuizStage from "@/components/quiz/quizStage";
import { useTranslations } from "@/utils/i18n/client";
import { ROUND_LENGTH, type Player } from "@/utils/quiz/round";

/** The way into a round: plain, or as an invitation. Scores stay a secret here: they come out question by question. */
export default function QuizStart({ showName, cover, poster, friends, guest, onStart }: { showName: string; cover: string; poster: string; friends: Player[]; guest: boolean; onStart: (nickname?: string) => void }) {
  const t = useTranslations();
  const sender = friends.at(0);
  const others = friends.slice(1);
  const names = others.slice(0, 2).map((player) => player.name).join(", ");
  const joined = others.length > 2 ? t("{0} and {1} more have also played", names, others.length - 2) : others.length === 2 ? t("{0} have also played", names) : t("{0} also played", names);
  return (
    <QuizStage src={cover} tall={poster}>
      <h1 className="text-4xl font-semibold tracking-tighter text-balance sm:text-6xl">{t("{0} quiz", showName)}</h1>
      {sender && (
        <p className="mt-5 flex items-center gap-3 text-white/80">
          <QuizFace player={sender} size={40} />
          {t("{0} sent it to you", sender.name)}
        </p>
      )}
      {others.length > 0 && <p className="mt-3 flex items-center gap-3 text-sm text-white/65"><QuizAvatars players={others} />{joined}</p>}
      {!sender && <p className="mt-5 text-white/65">{t("{0} questions. They get harder.", ROUND_LENGTH)}</p>}
      {guest ? <QuizNickname taken={friends.map((friend) => friend.name)} onStart={onStart} /> : (
        <div className="mt-auto flex flex-col gap-3 pt-8 lg:items-start">
          <QuizSpoilers />
          <button type="button" className={`${QUIZ_BUTTON} justify-center`} onClick={() => onStart()}>{t("Start the quiz")}</button>
        </div>
      )}
    </QuizStage>
  );
}
