import QuizFace from "@/components/quiz/quizFace";
import type { Player } from "@/utils/quiz/round";

const SHOWN = 4;

/** The faces of a few players, overlapping, with how many more there are. They shake their heads at a wrong answer. */
export default function QuizAvatars({ players, wrong = false }: { players: Player[]; wrong?: boolean }) {
  const shown = players.slice(0, SHOWN);
  return (
    <span className="flex shrink-0 items-center -space-x-2">
      {shown.map((player) => (
        <span key={player.id} className={`rounded-full ring-2 ring-background ${wrong ? "motion-safe:animate-shake" : ""}`}>
          <QuizFace player={player} size={28} label />
        </span>
      ))}
      {players.length > SHOWN && <span className="pl-3 text-sm text-white/80 tabular-nums">+{players.length - SHOWN}</span>}
    </span>
  );
}
