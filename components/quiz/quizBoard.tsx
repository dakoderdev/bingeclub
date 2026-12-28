import QuizFace from "@/components/quiz/quizFace";
import { useTranslations } from "@/utils/i18n/client";
import { POINTS, ROUND_LENGTH, scoreOf, type Player, type RoundQuestion } from "@/utils/quiz/round";

const SHOWN = 5;

export type Ranked = Player & { score: number; place: number };

/** Minutes and seconds. */
const clock = (seconds: number) => `${Math.floor(Math.round(seconds) / 60).toString()}:${(Math.round(seconds) % 60).toString().padStart(2, "0")}`;

/** Best score first, then the quickest. Only the same score in the same time shares a place. */
export function rank(round: RoundQuestion[], players: Player[]): Ranked[] {
  const scored = players.map((player) => ({ ...player, score: scoreOf(round, player.picks) }));
  const ahead = (a: Player & { score: number }, b: Player & { score: number }) => b.score - a.score || Math.round(a.seconds) - Math.round(b.seconds);
  return scored.map((player) => ({ ...player, place: scored.filter((other) => ahead(other, player) < 0).length + 1 })).sort((a, b) => a.place - b.place || Number(b.isYou) - Number(a.isYou));
}

function Row({ player, alone }: { player: Ranked; alone: boolean }) {
  return (
    <li className={`flex min-h-13 items-center gap-3 rounded-xl px-3 ${player.isYou && !alone ? "bg-white/8" : ""}`}>
      {!alone && <span className="w-4 text-sm text-white/60 tabular-nums">{player.place}</span>}
      <QuizFace player={player} size={32} />
      <span className="min-w-0 flex-1">
        <span className={`block truncate ${player.isYou ? "font-medium" : "text-white/80"}`}>{player.name}</span>
        {!alone && <span className="block text-xs text-white/50 tabular-nums">{clock(player.seconds)}</span>}
      </span>
      <span className={`text-3xl font-semibold tracking-tight tabular-nums ${player.place === 1 ? "text-accent" : "text-white/80"}`}>{player.score}{alone && <span className="text-white/60">/{ROUND_LENGTH * POINTS}</span>}</span>
    </li>
  );
}

/** Everyone who played the round, best first. */
export default function QuizBoard({ ranked }: { ranked: Ranked[] }) {
  const t = useTranslations();
  const top = ranked.filter((player, i) => i < SHOWN || player.isYou);
  const others = ranked.filter((player) => !top.includes(player));
  const alone = ranked.length === 1;
  return (
    <div className="mt-6">
      <ol>{top.map((player) => <Row key={player.id} player={player} alone={alone} />)}</ol>
      {others.length > 0 && (
        <details>
          <summary className="w-fit cursor-pointer px-3 py-2 text-sm text-white/60 hover:text-foreground">{t("{0} more", others.length)}</summary>
          <ol>{others.map((player) => <Row key={player.id} player={player} alone={false} />)}</ol>
        </details>
      )}
    </div>
  );
}
