"use client";
import { useState } from "react";
import QuizAnswers from "@/components/quiz/quizAnswers";
import QuizBoard, { rank } from "@/components/quiz/quizBoard";
import QuizShare from "@/components/quiz/quizShare";
import QuizSignUp from "@/components/quiz/quizSignUp";
import QuizStage from "@/components/quiz/quizStage";
import { useTranslations } from "@/utils/i18n/client";
import { POINTS, scoreOf, type Player, type RoundQuestion } from "@/utils/quiz/round";

type Props = {
  showName: string;
  cover: string;
  round: RoundQuestion[];
  /** You first, then everyone who already played. */
  players: Player[];
  /** Nobody is signed in, so the score can't be kept. */
  guest: boolean;
  /** The round's address, or null while the score is being saved. */
  path: string | null;
  saveFailed: boolean;
  onRetry: () => void;
  onReplay: () => void;
};

/** The score among everyone who played, then every answer. Pointing at a question puts its still on the big screen. */
export default function QuizResult({ showName, cover, round, players, guest, path, saveFailed, onRetry, onReplay }: Props) {
  const t = useTranslations();
  const [shownId, setShownId] = useState<string | null>(null);
  const shown = round.find((q) => q.id === shownId);
  const ranked = rank(round, players);
  const score = scoreOf(round, players[0].picks);
  const place = ranked.find((player) => player.isYou)?.place ?? 1;
  const friend = players.at(1);

  // Level on points: the quicker one is ahead.
  function onTime(other: Player) {
    const gap = Math.round(players[0].seconds) - Math.round(other.seconds);
    return gap < 0 ? t("You tied {0}, but you were faster", other.name) : gap > 0 ? t("You tied, but {0} was faster", other.name) : t("You and {0} tied", other.name);
  }

  function headline() {
    if (!friend) return score < (round.length * POINTS) / 2 ? t("Time to rewatch {0}", showName) : t("You know {0}", showName);
    if (players.length > 2) return place === 1 ? t("Nobody beat you") : t("You placed {0} of {1}", place, players.length);
    const lead = score - scoreOf(round, friend.picks);
    return lead > 0 ? t("You beat {0} by {1}", friend.name, lead) : lead < 0 ? t("{0} beat you by {1}", friend.name, -lead) : onTime(friend);
  }

  return (
    <QuizStage src={shown?.image ?? cover} portrait={shown?.portrait}>
      <h1 ref={(element) => { if (shownId === null) element?.focus({ preventScroll: true }); }} tabIndex={-1} className="text-3xl font-semibold tracking-tighter text-balance outline-none sm:text-5xl">{headline()}</h1>
      <QuizBoard ranked={ranked} />
      <QuizShare text={t("I just played the {0} quiz. Can you beat me?", showName)} path={path && `${path}?from=${players[0].id.toString()}`} saveFailed={saveFailed} onRetry={onRetry} onReplay={onReplay} />
      {guest && path && <QuizSignUp score={score} next={path} />}
      <QuizAnswers round={round} players={players} onPoint={setShownId} />
    </QuizStage>
  );
}
