"use client";
import { useTranslations } from "@/utils/i18n/client";
import Link from "next/link";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import Poster from "./poster";
import PosterCard from "./posterCard";
import { StarInput } from "./stars";
import ActionError from "./actionError";
import { ROW_GUTTER } from "./rowGutter";
import { HOME_GRID, HOME_POSTER } from "./homeGrid";
import { rateSeasonOrEpisode, setEpisodeWatched } from "@/utils/data/episodes";
import { run, type FailReason } from "@/utils/data/run";
import type { ContinueItem } from "@/utils/data/home";

const code = (n: { season: number; episode: number }) => `S${n.season.toString()} E${n.episode.toString()}`;

/** The episode tag on a poster's corner, like a channel's on-screen mark. */
export function EpisodeTag({ children }: { children: string }) {
  return <span aria-hidden="true" className="pointer-events-none absolute left-1.5 top-1.5 z-10 rounded-md bg-black/75 px-1.5 py-0.5 text-[0.6875rem] leading-4 font-medium text-white/90">{children}</span>;
}

function Drawer({ item, id, logged, onLogged, onClose }: { item: ContinueItem; id: string; logged: string; onLogged: (message: string) => void; onClose: () => void }) {
  const t = useTranslations();
  const { show, next } = item;
  const router = useRouter();
  const [pending, start] = useTransition();
  const [rating, setRating] = useState(0);
  const [error, setError] = useState<FailReason | null>(null);
  const details = `/shows/${show.show_id.toString()}${next ? `?season=${next.season.toString()}` : ""}`;

  const log = (stars: number | null) => {
    if (!next?.id) return;
    const episodeId = next.id;
    if (stars !== null) setRating(stars);
    start(async () => {
      let result = await run(() => setEpisodeWatched(show.show_id, next.season, episodeId, true));
      if (result.ok && stars !== null) result = await run(() => rateSeasonOrEpisode(show.show_id, next.season, episodeId, stars));
      setError(result.ok ? null : result.reason);
      if (result.ok) {
        onLogged(t("Logged {0}{1}.", code(next), stars !== null ? t(", {0} stars", (stars / 2).toString()) : ""));
        router.refresh();
      }
    });
  };

  return (
    <div id={id} role="region" aria-label={t("Log {0}", show.name)} className="flex h-full min-w-0 flex-col overflow-y-auto rounded-xl bg-neutral-900 p-3 shadow-xl shadow-black ring-1 ring-inset ring-white/10 sm:p-4">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm text-white/55">{show.name}</p>
          {next ? (
            <h3 className="mt-0.5 text-base leading-snug font-semibold text-white/95 sm:text-lg">
              <span className="text-accent">{code(next)}</span>
              {next.name && <span className="block line-clamp-2 text-sm font-medium text-white/75 sm:text-base">{next.name}</span>}
            </h3>
          ) : (
            <h3 className="mt-0.5 text-lg font-semibold text-white/95">{t("You’re caught up")}</h3>
          )}
        </div>
        <button type="button" onClick={onClose} aria-label={t("Close")} className="-m-1 grid size-8 shrink-0 place-items-center rounded-full text-white/55 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-accent">
          <X size={18} />
        </button>
      </div>

      {next?.id ? (
        <div className="mt-auto pt-4">
          <p className="pb-1.5 text-xs text-white/55">{t("Rate the episode to log it")}</p>
          <StarInput rating={rating} onRate={(value) => log(value)} disabled={pending} starClassName="size-6 sm:size-7" />
          <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1">
            <button type="button" disabled={pending} onClick={() => log(null)} title={t("Log it without a rating")} className="rounded-full bg-solid px-4 py-2 text-sm font-medium text-black transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-50">
              {pending ? t("Saving…") : t("Just mark as watched")}
            </button>
            <Link href={details} className="rounded-full px-1 py-2 text-sm text-white/70 underline-offset-4 transition-colors hover:text-white hover:underline">{t("Go to the show page")}</Link>
          </div>
        </div>
      ) : (
        <div className="mt-auto pt-4">
          <p className="text-sm text-white/55">{next ? t("This episode can only be logged from the show page.") : t("New episodes will show up here once they air.")}</p>
          <Link href={details} className="mt-3 inline-block rounded-full bg-solid px-4 py-2 text-sm font-medium text-black transition-colors hover:bg-white">{t("Go to the show page")}</Link>
        </div>
      )}
      <p role="status" className="pt-2 text-xs text-white/60 empty:hidden">{error ? "" : logged}</p>
      <div className="pt-2 empty:hidden"><ActionError reason={error} signedOutText={t("to log episodes.")} /></div>
    </div>
  );
}

/**
 * Where a poster's drawer opens: over the next column, or the one before it when the poster is near the row's end.
 * The grid has 2 columns, then 3 from sm, then 6 from lg, where the drawer covers two. The --from offset slides it out from the poster's side.
 */
function drawerSide(index: number) {
  const base = index % 2 === 1 ? "right-[calc(100%+0.5rem)] [--from:100%]" : "left-[calc(100%+0.5rem)] [--from:-100%]";
  const sm = index % 3 === 2 ? "sm:left-auto sm:right-[calc(100%+0.75rem)] sm:[--from:100%]" : "sm:right-auto sm:left-[calc(100%+0.75rem)] sm:[--from:-100%]";
  const lg = index % 6 >= 4 ? "lg:left-auto lg:right-[calc(100%+0.75rem)] lg:[--from:100%]" : "lg:right-auto lg:left-[calc(100%+0.75rem)] lg:[--from:-100%]";
  return `w-full lg:w-[calc(200%+0.75rem)] ${base} ${sm} ${lg}`;
}

/** Flips the arrow to point left on posters whose drawer opens to the left. Same columns as drawerSide. */
function drawerOpensLeft(index: number) {
  return [index % 2 === 1 ? "-scale-x-100" : "", index % 3 === 2 ? "sm:-scale-x-100" : "sm:scale-x-100", index % 6 >= 4 ? "lg:-scale-x-100" : "lg:scale-x-100"].join(" ");
}

/** Shows in progress. Opening one slides a drawer out beside its poster to log the next episode. */
export default function ContinueLogging({ items }: { items: ContinueItem[] }) {
  const t = useTranslations();
  const [open, setOpen] = useState<number | null>(null);
  const [logged, setLogged] = useState("");
  const toggle = (id: number | null) => {
    setOpen(id);
    setLogged("");
  };
  const baseId = useId();
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (open === null) return;
    const close = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(null); };
    // A tap anywhere but the open card closes it.
    const outside = (event: PointerEvent) => {
      const card = listRef.current?.querySelector("[data-open]");
      if (card && event.target instanceof Node && !card.contains(event.target)) setOpen(null);
    };
    window.addEventListener("keydown", close);
    document.addEventListener("pointerdown", outside);
    return () => {
      window.removeEventListener("keydown", close);
      document.removeEventListener("pointerdown", outside);
    };
  }, [open]);

  return (
    <section aria-labelledby={`${baseId}-title`} className={`py-5 ${ROW_GUTTER}`}>
      <h2 id={`${baseId}-title`} className="pb-3 text-2xl font-semibold tracking-tight text-foreground/90 sm:text-3xl">{t("Continue logging")}</h2>
      <ul ref={listRef} className={HOME_GRID}>
        {items.map((item, index) => {
          const { show, ticked, aired, next } = item;
          const isOpen = open === show.show_id;
          const drawerId = `${baseId}-${show.show_id.toString()}`;
          const share = aired > 0 ? Math.min(ticked / aired, 1) : 0;
          return (
            <li key={show.show_id} data-open={isOpen || undefined} className={`relative min-w-0 transition-opacity duration-300 motion-reduce:transition-none ${isOpen ? "z-30" : open !== null ? "opacity-40" : ""}`}>
              <div className="relative">
                <PosterCard
                  show={show}
                  className={`${HOME_POSTER} z-10 ${isOpen ? "before:ring-accent/70 hover:before:ring-accent/70" : ""}`}
                >
                  <Poster src={show.img_vertical} name={show.name} fill sizes="(min-width: 1024px) 16vw, (min-width: 640px) 33vw, 50vw" className="object-cover" />
                  {next && <EpisodeTag>{code(next)}</EpisodeTag>}
                  <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-1 bg-black/0">
                    <span className="block h-full rounded-r-full bg-accent" style={{ width: `${(share * 100).toString()}%` }} />
                  </span>
                  {/* Its own pill, styled like the poster's action bar, that shows on hover like it. Touch screens have no hover, so there it stays. */}
                  <div className={`absolute right-2 bottom-2 z-30 rounded-2xl bg-neutral-950/95 p-1 text-white shadow-lg [@media(hover:hover)]:pointer-events-none [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/poster:pointer-events-auto [@media(hover:hover)]:group-hover/poster:opacity-100 [@media(hover:hover)]:group-focus-within/poster:pointer-events-auto [@media(hover:hover)]:group-focus-within/poster:opacity-100 ${isOpen ? "[@media(hover:hover)]:pointer-events-auto [@media(hover:hover)]:opacity-100" : ""}`}>
                    <button
                      type="button"
                      onClick={() => toggle(isOpen ? null : show.show_id)}
                      aria-expanded={isOpen}
                      aria-controls={isOpen ? drawerId : undefined}
                      title={isOpen ? t("Close") : next ? t("Log {0}", code(next)) : t("Log next episode")}
                      aria-label={`${isOpen ? t("Close") : next ? t("Log {0}", code(next)) : t("Log next episode")}: ${show.name}`}
                      className="grid size-7 place-items-center rounded-full hover:bg-white/15 focus-visible:outline-accent"
                    >
                      <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`transition-transform duration-300 ${isOpen ? "rotate-180 text-accent" : ""} ${drawerOpensLeft(index)}`}><path d="M5 12l14 0" /><path d="M13 18l6 -6" /><path d="M13 6l6 6" /></svg>
                    </button>
                  </div>
                </PosterCard>
                {/* The frame holds the drawer's open position and clips it, so the drawer seems to slide out from behind the poster. Nothing in the grid moves. */}
                {isOpen && (
                  <div className={`absolute inset-y-0 overflow-hidden rounded-xl ${drawerSide(index)}`}>
                    <div className="drawer-slide h-full">
                      {/* Keyed by episode: once one is logged the card moves on to the next, and the drawer starts fresh without sliding again. */}
                      <Drawer key={next?.id ?? "none"} item={item} id={drawerId} logged={logged} onLogged={setLogged} onClose={() => toggle(null)} />
                    </div>
                  </div>
                )}
              </div>
              <div>
                <p className="mt-2 truncate text-sm font-medium text-white/85">{show.name}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
