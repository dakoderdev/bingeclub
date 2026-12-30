"use client";
import { useState } from "react";
import { useTranslations } from "@/utils/i18n/client";
const STAR_PATH =
  "M8.243 7.34l-6.38 .925l-.113 .023a1 1 0 0 0 -.44 1.684l4.622 4.499l-1.09 6.355l-.013 .11a1 1 0 0 0 1.464 .944l5.706 -3l5.693 3l.1 .046a1 1 0 0 0 1.352 -1.1l-1.091 -6.355l4.624 -4.5l.078 -.085a1 1 0 0 0 -.633 -1.62l-6.38 -.926l-2.852 -5.78a1 1 0 0 0 -1.794 0l-2.853 5.78z";

const POSITIONS = [0, 1, 2, 3, 4];

/** One star, filled according to a rating counted in half stars (0 to 10). */
function Star({ position, rating }: { position: number; rating: number }) {
  const fillPercent = Math.min(Math.max(rating - position * 2, 0), 2) * 50;

  return (
    <>
      <svg className="w-full h-full text-white/10 stroke-[0.5px] stroke-white/10" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d={STAR_PATH} />
      </svg>
      <svg data-star-fill className="w-full h-full text-accent/90 absolute inset-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style={{ clipPath: `inset(0 ${100 - fillPercent}% 0 0)` }}>
        <path d={STAR_PATH} />
      </svg>
    </>
  );
}

/** A show's average as a number and one star, like on its own page, so it can't be read as someone's rating. */
export function AverageRating({ rating, starClassName = "size-4" }: { rating: number; starClassName?: string }) {
  const t = useTranslations();
  const average = Math.floor((rating / 2) * 10) / 10;
  return (
    <span className="flex shrink-0 items-center gap-1 leading-none text-white tabular-nums">
      <span className="sr-only">{t("Average rating: {0} out of 5", average)}</span>
      <span aria-hidden="true">{average}</span>
      <svg className={`text-accent ${starClassName}`} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d={STAR_PATH} />
      </svg>
    </span>
  );
}

export function StarDisplay({ rating, starClassName = "w-5 h-5" }: { rating: number; starClassName?: string }) {
  const t = useTranslations();
  return (
    <div className="flex gap-px" role="img" aria-label={t("Rated {0} out of 5 stars", rating / 2)}>
      {POSITIONS.map((position) => (
        <div key={position} className={`relative inline-block ${starClassName}`}>
          <Star position={position} rating={rating} />
        </div>
      ))}
    </div>
  );
}

type StarInputProps = {
  rating: number;
  onRate: (rating: number) => void;
  disabled?: boolean;
  starClassName?: string;
};

/** Five stars flash red, blue and green, like the nav logo. TWEAK: the duration, in ms. */
function flash(stars: HTMLElement | null) {
  if (!stars || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  stars.querySelectorAll("[data-star-fill]").forEach((star) => {
    star.getAnimations().forEach((animation) => animation.cancel());
    star.animate({ color: ["#ff0000", "#0000ff", "#00ff00", getComputedStyle(star).color] }, { duration: 440, easing: "steps(3, end)" });
  });
}

/** Clickable stars. Each half of a star is its own button, and they fill up to the mouse before the click. */
export function StarInput({ rating, onRate, disabled = false, starClassName = "w-6 h-6" }: StarInputProps) {
  const t = useTranslations();
  const [preview, setPreview] = useState<number | null>(null);
  const shown = disabled ? rating : (preview ?? rating);
  return (
    <div className="flex" role="group" aria-label={t("Rating")} onPointerLeave={() => setPreview(null)}>
      {POSITIONS.map((position) => (
        <div key={position} className={`relative inline-block ${starClassName}`}>
          <Star position={position} rating={shown} />
          {[1, 2].map((half) => {
            const value = position * 2 + half;
            return (
              <button
                key={half}
                type="button"
                onPointerEnter={(event) => { if (event.pointerType === "mouse") setPreview(value); }}
                onClick={(event) => {
                  // Not when it is already five: that click clears it.
                  if (value === 10 && rating !== 10) flash(event.currentTarget.closest<HTMLElement>("[role=group]"));
                  // Back to the real rating, so clicking the current one to clear it shows.
                  setPreview(null);
                  onRate(value);
                }}
                disabled={disabled}
                aria-label={t("Rate {0} out of 5 stars", value / 2)}
                aria-pressed={rating === value}
                className={`absolute inset-y-0 w-1/2 cursor-pointer disabled:cursor-wait ${half === 1 ? "left-0" : "right-0"}`}
              />
            );
          })}
        </div>
      ))}
    </div>
  );
}
