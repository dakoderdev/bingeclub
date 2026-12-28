"use client";
import { useEffect, useEffectEvent, useRef } from "react";
import { Check, X } from "lucide-react";
import QuizAvatars from "@/components/quiz/quizAvatars";
import QuizProgress from "@/components/quiz/quizProgress";
import QuizStage from "@/components/quiz/quizStage";
import { useTranslations } from "@/utils/i18n/client";
import type { Player, RoundQuestion } from "@/utils/quiz/round";

/** How long the answers stay up before the next question. */
const REVEAL_MS = 2500;

type Props = {
  round: RoundQuestion[];
  index: number;
  pick: string | null;
  /** You and everyone who already played. Their answers stay hidden until you pick. */
  players: Player[];
  onPick: (option: string, seconds: number) => void;
  onNext: () => void;
};

/** Keyboard and screen reader users carry on from here, instead of from the top of the page. */
const focusOnMount = (element: HTMLElement | null) => element?.focus({ preventScroll: true });

function optionStyle(option: string, answer: string, pick: string | null) {
  if (pick === null) return "border-white/15 bg-neutral-900 hover:border-white/30 hover:bg-neutral-800 active:bg-neutral-700";
  if (option === answer) return "border-accent/60 bg-accent/15 text-accent";
  if (option === pick) return "border-red-400/60 bg-red-400/10 text-red-300";
  return "border-white/10 text-white/55";
}

/** What to say once you've picked, depending on how the others did. */
function useVerdict(players: Player[], index: number, answer: string, pick: string | null) {
  const t = useTranslations();
  const right = pick === answer;
  const friends = players.filter((player) => !player.isYou);
  const friend = friends.at(0);
  if (!friend) return right ? t("That's right") : t("It was {0}", answer);
  if (friends.length > 1) {
    const count = players.filter((player) => player.picks[index] === answer).length;
    if (count === 0) return t("Nobody got it");
    if (count === players.length) return t("Everyone got it");
    return right && count === 1 ? t("Only you got it") : t("{0} of {1} got it", count, players.length);
  }
  const friendPick = friend.picks[index];
  if (right) return friendPick === answer ? t("You both got it") : t("You got it, {0} didn't", friend.name);
  if (friendPick === answer) return t("{0} got this one", friend.name);
  return pick === friendPick ? t("You both fell for it") : t("Neither of you got it");
}

export default function QuizQuestion({ round, index, pick, players, onPick, onNext }: Props) {
  const { answer, options, prompt, image, portrait } = round[index];
  const verdict = useVerdict(players, index, answer, pick);
  const others = players.length > 1;

  // The clock starts once the still is on screen, so a slow connection costs nothing.
  const shownAt = useRef<number | null>(null);
  // Until then it runs from when the question opened, for anyone who answers without waiting for it.
  useEffect(() => { shownAt.current ??= performance.now(); }, []);
  const start = () => { shownAt.current = performance.now(); };
  const choose = (option: string) => onPick(option, shownAt.current === null ? 0 : (performance.now() - shownAt.current) / 1000);
  const press = useEffectEvent((event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.target instanceof HTMLInputElement) return;
    const option = /^[1-9]$/.test(event.key) ? options.at(Number(event.key) - 1) : undefined;
    if (option !== undefined) choose(option);
  });

  const advance = useEffectEvent(onNext);
  useEffect(() => {
    if (pick === null) return;
    const timer = window.setTimeout(() => advance(), REVEAL_MS);
    return () => window.clearTimeout(timer);
  }, [pick]);

  // Number keys pick an answer.
  useEffect(() => {
    if (pick !== null) return;
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, [pick]);

  return (
    <QuizStage src={image} portrait={portrait} onShown={start}>
      <QuizProgress round={round} players={players} index={index} answered={pick === null ? index : index + 1} />
      <h1 ref={focusOnMount} tabIndex={-1} className="mt-4 text-2xl font-semibold tracking-tight text-balance outline-none sm:text-3xl lg:mt-10">{prompt}</h1>

      <div className="mt-5 grid gap-2">
        {options.map((option, i) => {
          const pickers = pick === null ? [] : players.filter((player) => player.picks[index] === option);
          return (
            <button key={option} type="button" disabled={pick !== null} onClick={() => choose(option)} className={`flex min-h-13 items-center gap-3 rounded-xl border px-4 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-default ${optionStyle(option, answer, pick)}`}>
              <span aria-hidden="true" className="hidden w-3 text-sm tabular-nums opacity-50 lg:pointer-fine:block">{i + 1}</span>
              <span className="flex-1">{option}</span>
              {(others || option !== answer) && pickers.length > 0 && (
                <span className="transition-[opacity,translate] duration-300 ease-out motion-reduce:transition-none starting:translate-x-3 starting:opacity-0">
                  <QuizAvatars players={pickers} wrong={option !== answer} />
                </span>
              )}
              {pick !== null && option === answer && <Check size={18} aria-hidden="true" className="shrink-0" />}
              {pick === option && option !== answer && <X size={18} aria-hidden="true" className="shrink-0" />}
            </button>
          );
        })}
      </div>

      <p role="status" className="mt-5 min-h-6 text-white/80">{pick !== null && verdict}</p>
    </QuizStage>
  );
}
