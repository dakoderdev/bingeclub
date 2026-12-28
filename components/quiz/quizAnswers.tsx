import Image from "next/image";
import { Check, X } from "lucide-react";
import QuizAvatars from "@/components/quiz/quizAvatars";
import { useTranslations } from "@/utils/i18n/client";
import type { Player, RoundQuestion } from "@/utils/quiz/round";

/** Every question with what everyone said, folded away. A line per answer; the right one comes first, even if nobody picked it. */
export default function QuizAnswers({ round, players, onPoint }: { round: RoundQuestion[]; players: Player[]; onPoint: (id: string) => void }) {
  const t = useTranslations();
  return (
    <details className="mt-8 border-t border-white/10">
      <summary className="cursor-pointer py-4 text-white/80 hover:text-foreground">{t("See every answer")}</summary>
      <ol>
        {round.map(({ id, answer, options, image, prompt }, index) => {
          const given = [answer, ...options.filter((option) => option !== answer && players.some((player) => player.picks[index] === option))];
          return (
            <li key={id} onPointerEnter={() => onPoint(id)} className="border-t border-white/10 py-4">
              <div className="flex items-start gap-3 pb-2">
                <span className="relative aspect-video w-20 shrink-0 overflow-hidden rounded-md bg-neutral-900"><Image src={image.replace("/original/", "/w300/")} alt="" fill sizes="80px" className="object-cover object-[50%_25%]" /></span>
                <p className="text-pretty">{prompt}</p>
              </div>
              <ul>
                {given.map((option) => {
                  const right = option === answer;
                  const Icon = right ? Check : X;
                  return (
                    <li key={option} className="flex min-h-9 items-center gap-2 text-sm">
                      <Icon size={16} aria-label={right ? t("Right") : t("Wrong")} className={`shrink-0 ${right ? "text-accent" : "text-red-400"}`} />
                      <span className={`flex-1 ${right ? "text-accent" : "text-white/80"}`}>{option}</span>
                      <QuizAvatars players={players.filter((player) => player.picks[index] === option)} />
                    </li>
                  );
                })}
              </ul>
            </li>
          );
        })}
      </ol>
    </details>
  );
}
