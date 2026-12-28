"use client";
import { useTranslations } from "@/utils/i18n/client";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { PROFILE_GUTTER, ROW_GUTTER } from "@/components/ui/rowGutter";

const ARROW = "absolute top-0 bottom-0 z-30 my-auto hidden size-12 items-center justify-center rounded-full bg-black/60 text-white shadow-sm backdrop-blur-sm transition hover:bg-black/80 disabled:pointer-events-none disabled:opacity-0 sm:flex";


/**
 * A titled row that scrolls sideways. Children are the row's <li> items.
 * `arrowBand` sets the height the arrows centre on (the poster height), so they sit on the posters, not the captions.
 * `wholePage` is for items sized to fit exactly: an arrow then moves one full set, rather than most of the width.
 * `inColumn` is for rows inside the profile's narrow column, which has its own side padding.
 */
export default function RowSection({ title, count, action, children, empty, arrowBand = "bottom-0", wholePage = false, inColumn = false }: { title: string; count?: number; action?: ReactNode; children?: ReactNode; empty?: ReactNode; arrowBand?: string; wholePage?: boolean; inColumn?: boolean }) {
  const t = useTranslations();
  const gutter = inColumn ? PROFILE_GUTTER : ROW_GUTTER;
  const headingId = useId();
  const listRef = useRef<HTMLUListElement>(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const update = () => {
      setAtStart(list.scrollLeft <= 1);
      setAtEnd(list.scrollLeft + list.clientWidth >= list.scrollWidth - 1);
    };
    // Also runs once when it starts observing.
    const observer = new ResizeObserver(update);
    observer.observe(list);
    list.addEventListener("scroll", update, { passive: true });
    return () => {
      observer.disconnect();
      list.removeEventListener("scroll", update);
    };
  }, []);

  const scrollPage = (direction: 1 | -1) => {
    const list = listRef.current;
    if (!list) return;
    let step = list.clientWidth * 0.8;
    if (wholePage) {
      // What fits between the gutters, plus the gap before the next set.
      const { paddingLeft, paddingRight, columnGap } = getComputedStyle(list);
      step = list.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight) + parseFloat(columnGap);
    }
    list.scrollBy({ left: direction * step });
  };

  return (
    <section aria-labelledby={headingId} className="w-full bg-background py-5">
      <div className={`flex items-baseline justify-between gap-4 pb-3 ${gutter}`}>
        <h2 id={headingId} className="text-2xl font-semibold tracking-tight text-balance text-foreground/90 sm:text-3xl">{title}</h2>
        {count !== undefined && <span className="mr-auto text-sm tabular-nums text-white/55">{count}</span>}
        {action}
      </div>
      {empty ?? (
        <div className="relative">
          <ul ref={listRef} className={`no-scrollbar flex snap-x gap-2 overflow-x-auto scroll-smooth scroll-px-4 motion-reduce:scroll-auto sm:scroll-px-12 sm:gap-3 ${inColumn ? "md:scroll-px-0" : "md:scroll-px-17"} ${gutter}`}>
            {children}
          </ul>
          <div className={`pointer-events-none absolute inset-x-0 top-0 ${arrowBand}`}>
            <button type="button" onClick={() => { scrollPage(-1); }} disabled={atStart} aria-label={t("Scroll {0} back", title)} className={`${ARROW} pointer-events-auto left-2 md:left-4`}>
              <ChevronLeft size={28} />
            </button>
            <button type="button" onClick={() => { scrollPage(1); }} disabled={atEnd} aria-label={t("Scroll {0} forward", title)} className={`${ARROW} pointer-events-auto right-2 md:right-4`}>
              <ChevronRight size={28} />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
