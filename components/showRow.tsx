"use client";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import PosterCard from "@/components/posterCard";
import Poster from "@/components/poster";

type ShowRowProps = {
  title: string;
  shows: { show_id: number; name: string; img_vertical: string | null }[];
  seeAllHref: string;
};

const ARROW = "absolute inset-y-0 my-auto z-10 hidden sm:flex size-12 items-center justify-center rounded-full bg-black/60 text-white shadow-sm backdrop-blur-sm transition hover:bg-black/80 disabled:pointer-events-none disabled:opacity-0";

/** A titled row of posters that scrolls sideways. */
export default function ShowRow({ title, shows, seeAllHref }: ShowRowProps) {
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
    list?.scrollBy({ left: direction * list.clientWidth * 0.8 });
  };

  if (shows.length === 0) return null;

  return (
    <section aria-labelledby={headingId} className="w-full bg-background py-5">
      <div className="flex items-baseline justify-between gap-4 px-4 pb-3 sm:px-12 md:px-17">
        <h2 id={headingId} className="text-2xl font-semibold tracking-tight text-foreground/90 sm:text-3xl">{title}</h2>
        <Link href={seeAllHref} aria-label={`See all: ${title}`} className="shrink-0 text-sm text-foreground/60 transition-colors hover:text-foreground">See all</Link>
      </div>
      <div className="relative">
        <ul ref={listRef} className="no-scrollbar flex snap-x gap-2 overflow-x-auto scroll-smooth scroll-px-4 px-4 motion-reduce:scroll-auto sm:scroll-px-12 sm:gap-3 sm:px-12 md:scroll-px-17 md:px-17">
          {shows.map((show) => (
            <li key={show.show_id} className="w-32 shrink-0 snap-start sm:w-44">
              <PosterCard show={show} className="relative block aspect-2/3 overflow-hidden rounded-xl before:pointer-events-none before:absolute before:inset-0 before:rounded-xl before:ring-2 before:ring-inset before:ring-white/10 hover:before:ring-white/20 before:transition-shadow focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent">
                <Poster src={show.img_vertical} name={show.name} width={176} height={264} sizes="(min-width: 640px) 176px, 128px" className="h-full w-full object-cover" />
              </PosterCard>
            </li>
          ))}
        </ul>
        <button type="button" onClick={() => { scrollPage(-1); }} disabled={atStart} aria-label={`Scroll ${title} back`} className={`${ARROW} left-2 md:left-4`}>
          <ChevronLeft size={28} />
        </button>
        <button type="button" onClick={() => { scrollPage(1); }} disabled={atEnd} aria-label={`Scroll ${title} forward`} className={`${ARROW} right-2 md:right-4`}>
          <ChevronRight size={28} />
        </button>
      </div>
    </section>
  );
}
