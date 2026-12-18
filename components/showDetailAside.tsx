"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { rateShow, setShowChoices, setShowWatched, type ActionResult } from "@/utils/data/actions";
import { run, type FailReason } from "@/utils/data/run";
import ActionError from "./actionError";
import ConfirmDialog from "./confirmDialog";
import LogShowDialog, { type ShowLogSummary } from "./dialog";
import { StarInput } from "./stars";

type UserChoices = { saved: boolean; watched: boolean; liked: boolean };

function sameUserChoices(left: UserChoices, right: UserChoices) {
  return left.saved === right.saved && left.watched === right.watched && left.liked === right.liked;
}

export function MainButtons({
  showId,
  choices,
  setChoices,
  onResult,
}: {
  showId: number;
  choices: UserChoices;
  setChoices: (update: UserChoices | ((previous: UserChoices) => UserChoices)) => void;
  onResult: (result: ActionResult) => void;
}) {
  const [pending, setPending] = useState<keyof UserChoices | null>(null);
  const [confirming, setConfirming] = useState(false);
  const router = useRouter();
  const handleToggle = async (label: string, confirmed = false) => {
    if (pending) return;
    const column = label.toLowerCase() === "save" ? "saved" : label.toLowerCase() === "watched" ? "watched" : "liked";

    const key = column as keyof UserChoices;
    const oldValue = choices[key];
    const newValue = !oldValue;
    // Unmarking a show wipes its ticks and ratings, so it asks first.
    if (key === "watched" && oldValue && !confirmed) {
      setConfirming(true);
      return;
    }
    const nextChoices = { ...choices, [key]: newValue };

    setPending(key);
    setChoices(nextChoices);

    const result = await run(() => (key === "watched" ? setShowWatched(showId, newValue) : setShowChoices(showId, { saved: nextChoices.saved, liked: nextChoices.liked })));
    onResult(result);

    if (!result.ok) {
      setChoices((prev) => ({ ...prev, [key]: oldValue }));
    } else {
      router.refresh();
    }
    setPending(null);
  };

  return (
    <>
    <ConfirmDialog
      open={confirming}
      title="Unmark this show?"
      body="This removes every episode you've ticked and every rating for this show. Entries with a written review are kept."
      confirmLabel="Unmark"
      onCancel={() => setConfirming(false)}
      onConfirm={() => {
        setConfirming(false);
        void handleToggle("Watched", true);
      }}
    />
    <article className="place-items-center lg:w-fit h-fit p-4 pt-2.5 pb-3.5 gap-3 bg-neutral-900/70 border border-white/10 shadow-sm shadow-black/80 rounded-2xl grid grid-cols-3 w-full max-w-80 font-inter">
      {["Save", "Watched", "Like"].map((label, index) => {
        const stateKey = label.toLowerCase() === "save" ? "saved" : label.toLowerCase() === "watched" ? "watched" : "liked";

        const isSelected = choices[stateKey as keyof typeof choices];

        return (
          <button
            key={index}
            onClick={() => void handleToggle(label)}
            disabled={pending !== null}
            className={`group flex flex-col w-12 gap-0.5 items-center justify-center cursor-pointer transition-colors
              ${isSelected ? "text-accent" : "text-white/10"}`}
          >
            <svg className={`${isSelected ? "" : "stroke-[0.5px] stroke-white/10"} sm:group-hover:scale-105 transition-all text-inherit group-hover:active:scale-110 w-14 h-14 sm:w-[2.7rem] sm:h-[2.7rem]" width={44} height={44}`} viewBox="0 0 24 24" fill="currentColor">
              <path stroke="none" d="M0 0h24v24H0z" fill="none" />
              {label === "Save" && <path d="M14 2a5 5 0 0 1 5 5v14a1 1 0 0 1 -1.555 .832l-5.445 -3.63l-5.444 3.63a1 1 0 0 1 -1.55 -.72l-.006 -.112v-14a5 5 0 0 1 5 -5h4z" />}
              {label === "Watched" && <path d="M12 4c4.29 0 7.863 2.429 10.665 7.154l.22 .379l.045 .1l.03 .083l.014 .055l.014 .082l.011 .1v.11l-.014 .111a.992 .992 0 0 1 -.026 .11l-.039 .108l-.036 .075l-.016 .03c-2.764 4.836 -6.3 7.38 -10.555 7.499l-.313 .004c-4.396 0 -8.037 -2.549 -10.868 -7.504a1 1 0 0 1 0 -.992c2.831 -4.955 6.472 -7.504 10.868 -7.504zm0 5a3 3 0 1 0 0 6a3 3 0 0 0 0 -6z" />}
              {label === "Like" && <path d="M6.979 3.074a6 6 0 0 1 4.988 1.425l.037 .033l.034 -.03a6 6 0 0 1 4.733 -1.44l.246 .036a6 6 0 0 1 3.364 10.008l-.18 .185l-.048 .041l-7.45 7.379a1 1 0 0 1 -1.313 .082l-.094 -.082l-7.493 -7.422a6 6 0 0 1 3.176 -10.215z" />}
            </svg>
            <p className={`${isSelected ? "text-accent/90 rounded-sm" : "text-white/80"} text-xs self-stretch text-center`}>{label}</p>
          </button>
        );
      })}
    </article>
    </>
  );
}

export function Ratings({ showId, userRating, canRate, onUnwatched, onResult }: { showId: number; userRating: number | null; canRate: boolean; onUnwatched: (rating: number) => void; onResult: (result: ActionResult) => void }) {
  const router = useRouter();
  const currentServerRating = userRating || 0;
  const [ratingState, setRatingState] = useState({
    value: currentServerRating,
    serverValue: currentServerRating,
  });
  const [pending, setPending] = useState(false);
  let rating = ratingState.value;

  if (ratingState.serverValue !== currentServerRating) {
    rating = currentServerRating;
    setRatingState({
      value: currentServerRating,
      serverValue: currentServerRating,
    });
  }

  const setRating = (value: number) => {
    setRatingState((previous) => ({ ...previous, value }));
  };

  const handleRate = async (newRating: number) => {
    if (pending) return;
    // With nothing ticked, ask what was watched first: the log menu takes the rating from here.
    if (!canRate) {
      onUnwatched(newRating);
      return;
    }
    const previousRating = rating;
    setPending(true);
    setRating(newRating);

    const result = await run(() => rateShow(showId, newRating));
    onResult(result);

    if (!result.ok) {
      setRating(previousRating);
    } else {
      router.refresh();
    }
    setPending(false);
  };
  return (
    <article className="bg-neutral-900/70 border border-white/10 shadow-sm shadow-black/80 p-4 rounded-2xl text-white/80 justify-center gap-2 flex w-full max-w-80 items-center">
      <span className="text-xs">Stars:</span>
      <StarInput rating={rating} onRate={(value) => void handleRate(value)} disabled={pending} starClassName="w-10 h-10 sm:w-6 sm:h-6" />
    </article>
  );
}

export default function ShowDetailAside({ showId, show, userChoices, userRating, canRate, initialReview }: { showId: number; show: ShowLogSummary; userChoices: { saved: boolean; watched: boolean; liked: boolean }; userRating: number | null; canRate: boolean; initialReview: { rating: number | null; comment: string | null } | null }) {
  const [logOpen, setLogOpen] = useState(false);
  // A star clicked on an unwatched show, carried into the log menu.
  const [startRating, setStartRating] = useState<number | null>(null);
  const [error, setError] = useState<FailReason | null>(null);
  const report = (result: ActionResult) => setError(result.ok ? null : result.reason);
  const [choicesState, setChoicesState] = useState({
    value: userChoices,
    serverValue: userChoices,
  });
  let choices = choicesState.value;

  if (!sameUserChoices(choicesState.serverValue, userChoices)) {
    choices = userChoices;
    setChoicesState({
      value: userChoices,
      serverValue: userChoices,
    });
  }

  const setChoices = (update: UserChoices | ((previous: UserChoices) => UserChoices)) => {
    setChoicesState((previous) => ({
      ...previous,
      value: typeof update === "function" ? update(previous.value) : update,
    }));
  };

  return (
    <aside className="shrink-0 flex flex-col items-center md:items-stretch gap-3 sm:gap-2 pt-2">
      <MainButtons showId={showId} choices={choices} setChoices={setChoices} onResult={report} />
      <Ratings showId={showId} userRating={userRating} canRate={canRate} onResult={report} onUnwatched={(value) => {
        setStartRating(value);
        setLogOpen(true);
      }} />
      <ActionError reason={error} signedOutText="to track and rate shows." />
      <LogShowDialog key={logOpen ? `${show.show_id}-open` : "closed"} open={logOpen} onClose={() => {
        setLogOpen(false);
        setStartRating(null);
      }} show={show} userChoices={choices} initialReview={startRating === null ? initialReview : { rating: startRating, comment: null }} onSaved={(nextChoices) => setChoices(nextChoices)} />
      <button type="button" onClick={() => setLogOpen(true)} className="w-full max-w-80 rounded-2xl border border-white/10 bg-neutral-900/70 py-3 text-sm text-white/80 shadow-sm shadow-black/80 transition-colors hover:bg-neutral-800/80 hover:text-white">
        Review or log…
      </button>
    </aside>
  );
}
