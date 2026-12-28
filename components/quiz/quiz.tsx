"use client";
import { useLayoutEffect, useState } from "react";
import QuizQuestion from "@/components/quiz/quizQuestion";
import QuizResult from "@/components/quiz/quizResult";
import QuizStart from "@/components/quiz/quizStart";
import { saveQuizRound } from "@/utils/data/quizActions";
import { useTranslations } from "@/utils/i18n/client";
import { buildRound, drawRound, MAX_SEED, toPlayer, toSavedPicks, type Player, type Question, type SharedRound } from "@/utils/quiz/round";

type Props = {
  showId: number;
  showName: string;
  cover: string;
  /** The start screen's picture on phones. */
  poster: string;
  pool: Question[];
  /** The shared round this link leads to, if any. */
  shared: SharedRound | null;
  /** The visitor's picture. */
  you: string | null;
  /** The signed-in viewer's id, or null for a guest. */
  youId: string | null;
  /** Nobody is signed in. */
  guest: boolean;
};

/** The round being played. A new one has no id until it's saved. */
type Game = Omit<SharedRound, "id"> & { id: string | null };

export const QUIZ_BUTTON = "inline-flex items-center rounded-xl bg-solid px-5 py-3 font-medium text-black transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

function newGame(pool: Question[]): Game {
  const seed = Math.floor(Math.random() * (MAX_SEED + 1));
  return { id: null, seed, questionIds: drawRound(pool, seed), plays: [] };
}

/** A round of questions about a show: a start screen, the questions one by one, then the score. Whoever already played goes straight to the score. */
export default function Quiz({ showId, showName, cover, poster, pool, shared, you, youId, guest }: Props) {
  const t = useTranslations();
  const played = shared?.plays.find((play) => play.isYou);
  const [game, setGame] = useState<Game | null>(played ? shared : null);
  const [picks, setPicks] = useState<string[]>(() => (shared && played ? toPlayer(buildRound(pool, shared.questionIds, shared.seed), played).picks : []));
  const [index, setIndex] = useState(picks.length);
  const [seconds, setSeconds] = useState(played?.seconds ?? 0);
  const [nickname, setNickname] = useState<string | null>(guest ? (played?.name ?? null) : null);
  const [save, setSave] = useState<"unsaved" | "failed" | "saved">(played ? "saved" : "unsaved");

  // Every screen starts from its still, however far down the last one was scrolled.
  const playing = game !== null;
  useLayoutEffect(() => {
    if (playing) window.scrollTo({ top: 0, behavior: "instant" });
  }, [playing, index]);

  function start(next: Game) {
    setGame(next);
    setPicks([]);
    setIndex(0);
    setSeconds(0);
    setSave("unsaved");
  }

  const current = game ?? shared;
  const round = current ? buildRound(pool, current.questionIds, current.seed) : [];
  const friends = (current?.plays ?? []).filter((play) => !play.isYou).map((play) => toPlayer(round, play));

  if (!game) return <QuizStart showName={showName} cover={cover} poster={poster} friends={friends} guest={guest} onStart={(name) => { setNickname(name ?? null); start(shared ?? newGame(pool)); }} />;

  async function saveScore(finished: Game) {
    setSave("unsaved");
    const result = await saveQuizRound({ showId, seed: finished.seed, roundId: finished.id, picks: toSavedPicks(round, picks), seconds: Math.round(seconds), nickname }).catch(() => ({ ok: false as const }));
    const mine = result.ok ? result.plays.find((play) => play.isYou) : undefined;
    if (!result.ok || !mine) {
      setSave("failed");
      return;
    }
    setGame({ ...finished, id: result.roundId, plays: result.plays });
    // If this round was already played in another tab, that try is the one that counts.
    setPicks(toPlayer(round, mine).picks);
    setSeconds(mine.seconds);
    if (guest) setNickname(mine.name);
    setSave("saved");
    // Reloading or copying the address now leads back to this round.
    window.history.replaceState(null, "", roundPath(result.roundId));
  }
  const roundPath = (id: string) => `/shows/${showId.toString()}/quiz/${id}`;

  const mine = game.plays.find((play) => play.isYou);
  const players: Player[] = [{ id: mine?.id ?? 0, userId: youId, name: nickname ?? t("You"), avatar: you, picks, seconds, isYou: true, isGuest: guest }, ...friends];
  if (index >= round.length) {
    return <QuizResult showName={showName} cover={cover} round={round} players={players} guest={guest} path={save === "saved" && game.id !== null ? roundPath(game.id) : null} saveFailed={save === "failed"} onRetry={() => void saveScore(game)} onReplay={() => start(newGame(pool))} />;
  }

  function next(from: Game) {
    setIndex(index + 1);
    if (index + 1 === round.length) void saveScore(from);
  }
  return <QuizQuestion key={`${game.seed.toString()}-${index.toString()}`} round={round} index={index} pick={picks.at(index) ?? null} players={players} onPick={(option, time) => { setPicks([...picks, option]); setSeconds(seconds + time); }} onNext={() => next(game)} />;
}
