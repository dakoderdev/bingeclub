"use client";
import { useTranslations } from "@/utils/i18n/client";
import ProgressRing from "@/components/ui/progressRing";

/** The signed-in user's progress: non-special episodes ticked, of those aired, and whether the show is still airing. */
export type WatchProgress = { started: boolean; ticked: number; aired: number; ongoing: boolean };

/** Nothing ticked, partway, every aired episode ticked on a show still airing, or finished a show that has ended. */
export type WatchStatus = "none" | "watching" | "caught-up" | "watched";

const EYE_PATH = "M12 4c4.29 0 7.863 2.429 10.665 7.154l.22 .379l.045 .1l.03 .083l.014 .055l.014 .082l.011 .1v.11l-.014 .111a.992 .992 0 0 1 -.026 .11l-.039 .108l-.036 .075l-.016 .03c-2.764 4.836 -6.3 7.38 -10.555 7.499l-.313 .004c-4.396 0 -8.037 -2.549 -10.868 -7.504a1 1 0 0 1 0 -.992c2.831 -4.955 6.472 -7.504 10.868 -7.504zm0 5a3 3 0 1 0 0 6a3 3 0 0 0 0 -6z";

/** The "Finished" icon, everywhere: every aired episode ticked. */
export function EyeIcon({ className, size = 24 }: { className?: string; size?: number }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d={EYE_PATH} />
    </svg>
  );
}

// The lowercase "finished" is about one show; "Finished" heads a list of them, which Spanish words differently.
const TEXT: Record<WatchStatus, string> = { none: "Watch", watching: "Watching", "caught-up": "finished", watched: "finished" };

/** The ring means in progress and the eye means finished, here and everywhere else they appear. Caught up on a show still airing shows as finished. */
export default function WatchButton({ status, progress, onClick }: { status: WatchStatus; progress: WatchProgress; onClick: () => void }) {
  const t = useTranslations();
  const active = status !== "none";
  const hint = {
    none: t("Log what you've watched"),
    watching: t("{0} of {1} aired episodes. Click to mark the rest watched", progress.ticked.toString(), progress.aired.toString()),
    "caught-up": t("Every aired episode is ticked; more are on the way. Click to unmark"),
    watched: t("You've finished this show. Click to unmark"),
  }[status];
  const iconClass = "sm:group-hover:scale-105 transition-all group-hover:active:scale-110 w-14 h-14 sm:w-[2.7rem] sm:h-[2.7rem]";

  return (
    <button type="button" onClick={onClick} title={hint} aria-label={`${t(TEXT[status])}. ${hint}`} className={`group flex flex-col w-full gap-0.5 items-center justify-center cursor-pointer transition-colors ${active ? "text-accent" : "text-white/10"}`}>
      {status === "watching" ? (
        <ProgressRing value={progress.ticked / Math.max(progress.aired, 1)} width={44} height={44} className={iconClass} />
      ) : (
        <svg className={`${active ? "" : "stroke-[0.5px] stroke-white/10"} ${iconClass}`} width={44} height={44} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d={EYE_PATH} />
        </svg>
      )}
      <p className={`${active ? "text-accent/90" : "text-white/80"} text-xs whitespace-nowrap first-letter:uppercase`}>{t(TEXT[status])}</p>
    </button>
  );
}
