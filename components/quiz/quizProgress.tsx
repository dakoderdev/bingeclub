import QuizFace from "@/components/quiz/quizFace";
import { useTranslations } from "@/utils/i18n/client";
import { scoreOf, type Player, type RoundQuestion } from "@/utils/quiz/round";

const SHOWN = 4;

/** Your round as a strip of film, a frame per question, and how everyone is doing up to the question you're on. */
export default function QuizProgress({ round, players, index, answered }: { round: RoundQuestion[]; players: Player[]; index: number; answered: number }) {
  const t = useTranslations();
  const you = players.find((player) => player.isYou);
  const standings = players.map((player) => ({ ...player, score: scoreOf(round, player.picks, answered) })).sort((a, b) => b.score - a.score);
  // You always have a place, however far down.
  const place = standings.findIndex((player) => player.isYou);
  const shown = place < SHOWN ? standings.slice(0, SHOWN) : [...standings.slice(0, SHOWN - 1), standings[place]];
  const frame = (i: number) => (i >= answered ? (i === index ? "bg-white/60" : "bg-white/15") : you?.picks[i] === round[i].answer ? "bg-accent" : "border border-white/45");

  return (
    <div>
      <div className="flex items-center gap-3">
        <span aria-hidden="true" className="flex flex-1 gap-1">
          {round.map((q, i) => <span key={q.id} className={`h-3 flex-1 rounded-xs ${frame(i)}`} />)}
        </span>
        <span className="text-sm text-white/65 tabular-nums"><span className="sr-only">{t("Question")} </span>{index + 1}/{round.length}</span>
      </div>
      {players.length > 1 && (
        <ul aria-label={t("Points so far")} className="mt-3 flex items-center gap-3 text-sm sm:gap-4 tabular-nums">
          {shown.map((player) => (
            <li key={player.id} className={`flex items-center gap-1.5 ${player.isYou ? "font-medium text-foreground" : "text-white/65"}`}>
              <QuizFace player={player} size={24} label className={player.isYou ? "outline-2 outline-offset-1 outline-accent" : ""} />
              {player.score}
            </li>
          ))}
          {players.length > shown.length && <li className="text-white/65">+{players.length - shown.length}</li>}
        </ul>
      )}
    </div>
  );
}
