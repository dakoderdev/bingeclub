"use client";
import { useTranslations } from "@/utils/i18n/client";
import { Check } from "lucide-react";

export type LogSeason = { number: number; aired: number; done: boolean };
export type Scope = "show" | "seasons" | "review";

const SCOPES: { value: Scope; label: string }[] = [
  { value: "show", label: "Whole show" },
  { value: "seasons", label: "Some seasons" },
  { value: "review", label: "Just a review" },
];

/** What a log covers: the whole show, picked seasons, or nothing new (a review of what's ticked). */
export default function LogScope({ scope, setScope, canReview, seasons, picked, setPicked }: { scope: Scope; setScope: (scope: Scope) => void; canReview: boolean; seasons: LogSeason[]; picked: number[]; setPicked: (picked: number[]) => void }) {
  const t = useTranslations();
  const toggle = (n: number) => setPicked(picked.includes(n) ? picked.filter((p) => p !== n) : [...picked, n].sort((a, b) => a - b));
  const unfinished = seasons.filter((s) => !s.done).map((s) => s.number);

  return (
    <div className="flex flex-col gap-3">
      <div role="radiogroup" aria-label={t("What did you watch?")} className="grid grid-cols-3 gap-1 rounded-full border border-white/10 bg-neutral-900/70 p-1 text-xs">
        {SCOPES.map(({ value, label }) => {
          const disabled = value === "review" && !canReview;
          return (
            <button key={value} type="button" role="radio" aria-checked={scope === value} disabled={disabled} title={disabled ? t("Tick an episode first to review without logging seasons") : undefined} onClick={() => setScope(value)} className={`rounded-full py-1.5 transition-colors disabled:cursor-not-allowed disabled:opacity-30 ${scope === value ? "bg-solid text-black" : "text-white/60 hover:text-white"}`}>
              {t(label)}
            </button>
          );
        })}
      </div>

      {scope === "seasons" && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs text-white/50">
            <span>{t("Which seasons?")}</span>
            <span className="flex gap-3">
              {unfinished.length > 0 && unfinished.length < seasons.length && (
                <button type="button" onClick={() => setPicked(unfinished)} className="hover:text-white">
                  {t("Unfinished")}
                </button>
              )}
              <button type="button" onClick={() => setPicked(picked.length === seasons.length ? [] : seasons.map((s) => s.number))} className="hover:text-white">
                {picked.length === seasons.length ? t("None") : t("All")}
              </button>
            </span>
          </div>
          <div className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto">
            {seasons.map((s) => {
              const on = picked.includes(s.number);
              return (
                <button key={s.number} type="button" aria-pressed={on} title={s.done ? t("You've finished this season") : undefined} onClick={() => toggle(s.number)} className={`flex items-center gap-1 rounded-full border px-3 py-1 text-xs transition-colors ${on ? "border-accent bg-accent text-black" : "border-white/15 text-white/70 hover:text-white"}`}>
                  {s.done && <Check size={12} aria-label={t("finished")} />}
                  S{s.number}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
