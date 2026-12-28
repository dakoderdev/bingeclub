"use client";
import { useTranslations } from "@/utils/i18n/client";
import Image from "next/image";
import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";
import ContinueLogging, { episodeCode } from "@/components/home/continueLogging";
import EpisodeRater from "@/components/home/episodeRater";
import { ROW_GUTTER } from "@/components/ui/rowGutter";
import type { ContinueItem } from "@/utils/data/home";

type Frame = { id: number; src: string; name: string; next: ContinueItem["next"] };

const share = ({ ticked, aired }: ContinueItem) => (aired > 0 ? ticked / aired : 0);

/**
 * The greeting, set as the subtitle of a still from the episode each show is up to, above the shows in progress.
 * Wide screens fill the top of the page and cut to a show's still when its poster is pointed at.
 * Phones get a 4:3 screen to swipe through instead, since they can't hover and a wide crop would lose the faces.
 */
export default function HomeStage({ items, fallback, greeting }: { items: ContinueItem[]; fallback: { src: string; name: string } | null; greeting: ReactNode }) {
  const t = useTranslations();
  // The show closest to finished opens the page. The order is kept from then on, so logging an episode doesn't shuffle the stills.
  const [order] = useState(() => items.toSorted((a, b) => share(b) - share(a)).map((item) => item.show.show_id));
  const place = (item: ContinueItem) => (order.includes(item.show.show_id) ? order.indexOf(item.show.show_id) : order.length);
  // Shows just marked as not watching, so they leave before the page's data catches up.
  const [dropped, setDropped] = useState<ContinueItem["show"][]>([]);
  const frames: Frame[] = items
    .filter((item) => !dropped.some((gone) => gone.show_id === item.show.show_id))
    .toSorted((a, b) => place(a) - place(b))
    .flatMap(({ show, next, still }) => (still ? [{ id: show.show_id, src: still, name: show.name, next }] : []));
  if (frames.length === 0 && fallback) frames.push({ id: 0, src: fallback.src, name: fallback.name, next: null });

  const [shownId, setShownId] = useState<number | null>(null);
  const reelRef = useRef<HTMLUListElement>(null);
  // Logging an episode can finish a show and take its still away, so fall back to the first.
  const index = Math.max(frames.findIndex((frame) => frame.id === shownId), 0);
  const shown = frames.at(index);

  const swipeTo = (position: number) => {
    const reel = reelRef.current;
    reel?.scrollTo({ left: position * reel.clientWidth });
  };

  return (
    <>
      {shown ? (
        <header className="px-4 pt-2 sm:-mt-14 sm:px-0 sm:pt-0">
          <div className="relative aspect-4/3 overflow-hidden rounded-xl bg-neutral-900 after:pointer-events-none after:absolute after:inset-0 after:z-20 after:rounded-xl after:ring-2 after:ring-inset after:ring-white/10 sm:aspect-auto sm:h-[clamp(22rem,64vh,38rem)] sm:rounded-none sm:after:hidden">
            <ul
              ref={reelRef}
              onScroll={(event) => {
                const { scrollLeft, clientWidth } = event.currentTarget;
                setShownId(frames.at(Math.round(scrollLeft / clientWidth))?.id ?? null);
              }}
              className="no-scrollbar flex h-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain sm:block sm:overflow-hidden"
            >
              {frames.map((frame, i) => (
                <li key={frame.id} className={`film-still relative h-full w-full shrink-0 snap-start snap-always sm:absolute sm:inset-0 ${i === index ? "" : "sm:invisible"}`}>
                  <Image src={frame.src} alt="" fill sizes="(min-width: 640px) 100vw, 134vw" loading={i === 0 ? "eager" : "lazy"} fetchPriority={i === 0 ? "high" : "auto"} className="object-cover object-[50%_25%] brightness-[0.82] saturate-[0.85]" />
                </li>
              ))}
            </ul>
            <h1 className="subtitle pointer-events-none absolute inset-x-5 bottom-5 z-10 text-center text-lg leading-6 font-medium text-balance text-white wrap-anywhere sm:inset-x-12 sm:bottom-12 sm:text-3xl sm:leading-10">{greeting}</h1>
          </div>
          {frames.length > 1 && (
            <div className="mt-1 flex sm:hidden">
              {frames.map((frame, i) => (
                <button key={frame.id} type="button" onClick={() => { swipeTo(i); }} aria-label={t("Show still from {0}", frame.name)} aria-current={i === index} className="flex h-6 flex-1 items-center px-0.5 focus-visible:outline-2 focus-visible:outline-accent">
                  <span className={`h-0.5 w-full rounded-full transition-colors ${i === index ? "bg-white/85" : "bg-white/20"}`} />
                </button>
              ))}
            </div>
          )}
          <div className="group/caption mt-1 flex min-h-9 flex-wrap items-center justify-between gap-x-4 text-sm text-white/55 sm:mt-2 sm:px-12 md:px-17">
            {/* On phones the open stars are wide enough to cover the caption, so it steps aside. */}
            <p className="min-w-0 flex-1 basis-40 truncate max-sm:group-has-[[role=group]]/caption:invisible">{shown.name}{shown.next && `, ${episodeCode(shown.next)}`}{shown.next?.name && `, “${shown.next.name}”`}</p>
            {shown.next?.id != null ? (
              <EpisodeRater key={shown.id} showId={shown.id} episode={{ season: shown.next.season, id: shown.next.id, code: episodeCode(shown.next) }} onLogged={() => { setShownId(shown.id); }} />
            ) : shown.id !== 0 && (
              <Link href={`/shows/${shown.id.toString()}?log=1`} prefetch={false} aria-label={t("Log {0}", shown.name)} className="shrink-0 py-1 text-accent underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">[{t("Log")}]</Link>
            )}
          </div>
        </header>
      ) : (
        <h1 className={`pt-8 text-center text-3xl font-medium text-balance text-white/90 wrap-anywhere ${ROW_GUTTER}`}>{greeting}</h1>
      )}
      {items.length > 0 && <ContinueLogging items={items} dropped={dropped} onDrop={(show, drop) => { setDropped((gone) => (drop ? [...gone, show] : gone.filter((other) => other.show_id !== show.show_id))); }} onPoint={setShownId} />}
    </>
  );
}
