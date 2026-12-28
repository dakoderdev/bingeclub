"use client";
import { useTranslations } from "@/utils/i18n/client";

import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, Plus, Search, X } from "lucide-react";
import { saveTopShows, searchTopShows } from "@/utils/data/topShows";
import { run, type FailReason } from "@/utils/data/run";
import type { ShowCard } from "@/utils/data/shows";
import ActionError from "@/components/ui/actionError";
import ShareTopFour from "@/components/profile/shareTopFour";
import Poster from "@/components/posters/poster";

const control = "inline-flex min-h-9 shrink-0 items-center justify-center rounded-full border border-white/15 px-3 text-sm text-white/80 transition-colors hover:border-white/30 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-40";
const iconControl = "inline-flex size-8 items-center justify-center rounded-full text-white/60 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-30";
const posterFrame = "relative aspect-2/3 overflow-hidden rounded-xl before:pointer-events-none before:absolute before:inset-0 before:z-10 before:rounded-[inherit] before:ring-2 before:ring-inset before:ring-white/10";

export default function ProfileTopFour({ shows, username, editable, children }: { username: string; shows: (ShowCard | null)[]; editable: boolean; children: ReactNode }) {
  const t = useTranslations();
  const [draft, setDraft] = useState<(ShowCard | null)[] | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ShowCard[] | null>(null);
  const [pending, setPending] = useState<"search" | "save" | null>(null);
  const [searchError, setSearchError] = useState(false);
  const [saveError, setSaveError] = useState<FailReason | null>(null);
  const searchInput = useRef<HTMLInputElement>(null);

  const hasShows = shows.some(Boolean);
  if (!editable && !hasShows) return null;

  const activeSlot = draft && selectedSlot !== null && draft[selectedSlot] === null
    ? selectedSlot
    : draft?.indexOf(null) ?? -1;

  const start = () => {
    setDraft(shows);
    setSelectedSlot(null);
    setQuery("");
    setResults(null);
    setSearchError(false);
    setSaveError(null);
  };

  const search = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!query.trim() || pending || activeSlot < 0) return;
    setPending("search");
    setSearchError(false);
    setResults(null);
    try {
      setResults(await searchTopShows(query));
    } catch (error) {
      console.error(error);
      setSearchError(true);
    } finally {
      setPending(null);
    }
  };

  const move = (index: number, direction: -1 | 1) => {
    if (!draft) return;
    const next = [...draft];
    const target = index + direction;
    [next[index], next[target]] = [next[target], next[index]];
    setDraft(next);
  };

  const add = (show: ShowCard) => {
    if (!draft || activeSlot < 0) return;
    setDraft(draft.map((pick, index) => index === activeSlot ? show : pick));
    setSelectedSlot(null);
  };

  const save = async () => {
    if (!draft || pending) return;
    setPending("save");
    setSaveError(null);
    const result = await run(() => saveTopShows(draft.map((show) => show?.show_id ?? null)));
    setPending(null);
    if (result.ok) setDraft(null);
    else setSaveError(result.reason);
  };

  return (
    <section className="min-w-0">
      <div className="flex items-center justify-between gap-4 pb-3">
        <h2 className="text-2xl font-semibold tracking-tight text-foreground/90 sm:text-3xl">{editable ? t("My top 4") : t("Top 4")}</h2>
        <div className="flex shrink-0 gap-2">
          {hasShows && !draft && <ShareTopFour triggerClassName={control} shows={shows} username={username} />}
          {editable && hasShows && !draft && <button type="button" onClick={start} aria-label={t("Edit Top 4")} className={control}>{t("Edit")}</button>}
        </div>
      </div>
      {draft ? (
        <div className="space-y-4">
          <form onSubmit={(event) => void search(event)} className="flex items-stretch rounded-full border border-white/15 bg-neutral-900 focus-within:border-white/40">
            <Search size={16} aria-hidden="true" className="my-auto ml-4 shrink-0 text-white/50" />
            <input ref={searchInput} type="search" enterKeyHint="search" aria-label={t("Search shows")} placeholder={t("Search shows")} value={query} onChange={(event) => setQuery(event.target.value)} maxLength={100} disabled={pending !== null || activeSlot < 0} className="min-w-0 flex-1 rounded-l-full bg-transparent px-3 py-2.5 text-sm outline-none placeholder:text-white/50 disabled:opacity-40" />
            <button type="submit" className="min-h-10 shrink-0 rounded-r-full border-l border-white/15 px-4 text-sm font-medium text-white/85 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent disabled:opacity-40" disabled={pending !== null || !query.trim() || activeSlot < 0}>{pending === "search" ? t("Searching…") : t("Search")}</button>
          </form>
          <p role="status" className="text-sm text-white/65">{activeSlot < 0 ? t("All four slots are filled.") : t("Your next pick goes in slot {0}.", (activeSlot + 1).toString())}</p>
          <ol className="grid grid-cols-2 gap-3 min-[480px]:grid-cols-4">
            {draft.map((show, index) => show ? (
              <li key={show.show_id} className="min-w-0">
                <div className={posterFrame}>
                  <Poster src={show.img_vertical} name={show.name} fill sizes="(min-width: 1024px) 200px, (min-width: 480px) 25vw, 50vw" className="object-cover" />
                </div>
                <p className="mt-2 truncate text-sm text-white/80" title={show.name}>{show.name}</p>
                <div className="mt-1 flex flex-wrap items-center">
                  <button type="button" className={iconControl} onClick={() => move(index, -1)} disabled={pending !== null || index === 0} aria-label={t("Move {0} earlier", show.name)}><ArrowLeft size={16} /></button>
                  <button type="button" className={iconControl} onClick={() => move(index, 1)} disabled={pending !== null || index === draft.length - 1} aria-label={t("Move {0} later", show.name)}><ArrowRight size={16} /></button>
                  <button type="button" className={iconControl} onClick={() => setDraft(draft.map((pick, position) => position === index ? null : pick))} disabled={pending !== null} aria-label={t("Remove {0}", show.name)}><X size={16} /></button>
                </div>
              </li>
            ) : (
              <li key={`empty-${index}`} className="min-w-0">
                <button type="button" onClick={() => {
                  setSelectedSlot(index);
                  searchInput.current?.focus();
                }} disabled={pending !== null} aria-label={t("Add a show to slot {0}", (index + 1).toString())} aria-pressed={activeSlot === index} className={`flex aspect-2/3 w-full flex-col items-center justify-center gap-2 rounded-xl border focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-40 ${activeSlot === index ? "border-accent bg-accent/10 text-accent ring-1 ring-inset ring-accent" : "border-dashed border-white/20 bg-white/5 text-white/55 hover:border-white/40 hover:text-white"}`}>
                  <Plus size={22} />
                  <span className="text-xs">{t("Slot")} {index + 1}</span>
                </button>
              </li>
            ))}
          </ol>
          {searchError && <p role="alert" className="text-sm text-red-300">{t("Couldn’t search shows. Try again.")}</p>}
          {results?.length === 0 && <p role="status" className="text-sm text-white/60">{t("No shows found.")}</p>}
          {results && results.length > 0 && activeSlot >= 0 && (
            <ul className="max-h-56 divide-y divide-white/10 overflow-y-auto">
              {results.map((show) => {
                const selected = draft.some((pick) => pick?.show_id === show.show_id);
                return (
                  <li key={show.show_id} className="flex items-center justify-between gap-3 py-2 text-sm">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="relative aspect-2/3 w-8 shrink-0 overflow-hidden rounded-md bg-neutral-800">
                        {show.img_vertical && <Poster src={show.img_vertical} name="" fill sizes="32px" className="object-cover" />}
                      </div>
                      <span className="min-w-0 wrap-anywhere">{show.name} {show.release_year !== null && <span className="text-white/50">({show.release_year})</span>}</span>
                    </div>
                    <button type="button" className={control} disabled={selected || pending !== null} aria-label={t("Add {0} to slot {1}", show.name, (activeSlot + 1).toString())} onClick={() => add(show)}>{selected ? t("Added") : t("Add")}</button>
                  </li>
                );
              })}
            </ul>
          )}
          <ActionError reason={saveError} signedOutText={t("to edit your Top 4.")} />
          <div className="flex justify-end gap-2">
            <button type="button" className={control} onClick={() => setDraft(null)} disabled={pending !== null}>{t("Cancel")}</button>
            <button type="button" className="min-h-9 rounded-full bg-solid px-4 text-sm font-medium text-black hover:bg-white disabled:opacity-40" onClick={() => void save()} disabled={pending !== null}>{pending === "save" ? t("Saving…") : t("Save Top 4")}</button>
          </div>
        </div>
      ) : hasShows ? children : (
        <div className="grid min-h-64 place-items-center rounded-xl border-2 border-dashed border-white/10">
          <button type="button" onClick={start} className={control}>{t("Choose shows")}</button>
        </div>
      )}
    </section>
  );
}
