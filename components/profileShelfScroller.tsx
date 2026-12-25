"use client";
import { useTranslations } from "@/utils/i18n/client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

const arrow = "absolute inset-y-0 z-20 my-auto hidden size-10 items-center justify-center rounded-full bg-black/80 text-white hover:bg-black focus-visible:outline-2 focus-visible:outline-accent disabled:pointer-events-none disabled:opacity-0 sm:flex";

export default function ProfileShelfScroller({ title, children }: { title: string; children: ReactNode }) {
  const t = useTranslations();
  const viewport = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [canScrollBack, setCanScrollBack] = useState(false);
  const [canScrollForward, setCanScrollForward] = useState(false);

  useEffect(() => {
    const row = viewport.current;
    const content = track.current;
    if (!row || !content) return;

    const update = () => {
      setCanScrollBack(row.scrollLeft > 1);
      setCanScrollForward(row.scrollLeft + row.clientWidth < row.scrollWidth - 1);
    };
    const observer = new ResizeObserver(update);
    observer.observe(row);
    observer.observe(content);
    row.addEventListener("scroll", update, { passive: true });
    return () => {
      observer.disconnect();
      row.removeEventListener("scroll", update);
    };
  }, []);

  const scroll = (direction: -1 | 1) => {
    const row = viewport.current;
    row?.scrollBy({ left: row.clientWidth * 0.8 * direction });
  };

  return (
    <div className="relative min-w-0">
      <div ref={viewport} className="no-scrollbar overflow-x-auto scroll-smooth py-4 motion-reduce:scroll-auto">
        <div ref={track} className="flex w-max gap-3">{children}</div>
      </div>
      <button type="button" disabled={!canScrollBack} onClick={() => scroll(-1)} aria-label={t("Scroll {0} back", title)} className={`${arrow} left-2`}><ChevronLeft size={22} /></button>
      <button type="button" disabled={!canScrollForward} onClick={() => scroll(1)} aria-label={t("Scroll {0} forward", title)} className={`${arrow} right-2`}><ChevronRight size={22} /></button>
    </div>
  );
}
