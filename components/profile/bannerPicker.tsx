"use client";
import { useRef, useState, type FormEvent } from "react";
import { Search, X } from "lucide-react";
import { saveBanner } from "@/utils/data/banner";
import { run, type FailReason } from "@/utils/data/run";
import type { ShowCard } from "@/utils/data/shows";
import { searchTopShows } from "@/utils/data/topShows";
import { useTranslations } from "@/utils/i18n/client";
import ActionError from "@/components/ui/actionError";
import Poster from "@/components/posters/poster";

const control = "inline-flex min-h-9 shrink-0 items-center justify-center rounded-full border border-white/15 px-3 text-sm text-white/80 transition-colors hover:border-white/30 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-40";

/** The button on your own banner, and the dialog where you pick the show it comes from. Starts with shows you've already logged. */
export default function BannerPicker({ current, suggestions }: { current: number | null; suggestions: ShowCard[] }) {
  const t = useTranslations();
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ShowCard[] | null>(null);
  const [pending, setPending] = useState<"search" | "save" | null>(null);
  const [searchError, setSearchError] = useState(false);
  const [saveError, setSaveError] = useState<FailReason | null>(null);

  const open = () => {
    setQuery("");
    setResults(null);
    setSearchError(false);
    setSaveError(null);
    dialog.current?.showModal();
  };

  const search = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!query.trim() || pending) return;
    setPending("search");
    setSearchError(false);
    setSaveError(null);
    try {
      setResults(await searchTopShows(query));
    } catch (error) {
      console.error(error);
      setSearchError(true);
    } finally {
      setPending(null);
    }
  };

  const save = async (showId: number | null) => {
    if (pending) return;
    setPending("save");
    setSaveError(null);
    const result = await run(() => saveBanner(showId));
    setPending(null);
    if (result.ok) dialog.current?.close();
    else setSaveError(result.reason);
  };

  const shows = results ?? suggestions;
  return (
    <>
      <button type="button" onClick={open} className={current === null ? `absolute top-3 right-3 z-10 ${control}` : "absolute top-3 right-3 z-10 rounded-full bg-black/60 px-3 py-1.5 text-sm text-white/90 transition-colors hover:bg-black/80 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"}>
        {current === null ? t("Add banner") : t("Change banner")}
      </button>
      <dialog ref={dialog} aria-label={t("Choose a banner")} className="m-auto max-h-[90dvh] w-[min(92vw,34rem)] overflow-y-auto rounded-2xl border border-white/15 bg-neutral-950 p-5 text-left text-white backdrop:bg-black/75">
        <div className="space-y-4">
          <header className="flex items-center justify-between">
            <h2 className="text-xl font-medium">{t("Choose a banner")}</h2>
            <button type="button" aria-label={t("Close")} onClick={() => dialog.current?.close()}><X size={20} /></button>
          </header>
          <form onSubmit={(event) => void search(event)} className="flex items-stretch rounded-full border border-white/15 bg-neutral-900 focus-within:border-white/40">
            <Search size={16} aria-hidden="true" className="my-auto ml-4 shrink-0 text-white/50" />
            <input type="search" enterKeyHint="search" aria-label={t("Search shows")} placeholder={t("Search shows")} value={query} onChange={(event) => setQuery(event.target.value)} maxLength={100} className="min-w-0 flex-1 rounded-l-full bg-transparent px-3 py-2.5 text-sm outline-none placeholder:text-white/50" />
            <button type="submit" disabled={pending !== null || !query.trim()} className="min-h-10 shrink-0 rounded-r-full border-l border-white/15 px-4 text-sm font-medium text-white/85 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent disabled:opacity-40">{pending === "search" ? t("Searching…") : t("Search")}</button>
          </form>
          {searchError && <p role="alert" className="text-sm text-red-300">{t("Couldn’t search shows. Try again.")}</p>}
          {results?.length === 0 && <p role="status" className="text-sm text-white/60">{t("No shows found.")}</p>}
          {shows.length > 0 && (
            <ul aria-busy={pending === "save"} className={`grid max-h-[50dvh] grid-cols-4 gap-2 overflow-y-auto sm:grid-cols-5 ${pending === "save" ? "opacity-50" : ""}`}>
              {shows.map((show) => (
                <li key={show.show_id}>
                  <button type="button" disabled={pending !== null} aria-label={show.name} aria-pressed={show.show_id === current} title={show.name} onClick={() => void save(show.show_id)} className="relative block aspect-2/3 w-full overflow-hidden rounded-lg after:absolute after:inset-0 after:rounded-lg after:ring-2 after:ring-inset after:ring-white/10 hover:after:ring-white/40 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent aria-pressed:after:ring-accent">
                    <Poster src={show.img_vertical} name={show.name} fill sizes="110px" className="object-cover" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          {saveError === "invalid"
            ? <p role="alert" className="text-sm text-red-300">{t("There's no banner image for that show. Try another one.")}</p>
            : <ActionError reason={saveError} signedOutText={t("to change your banner.")} />}
          {current !== null && <button type="button" disabled={pending !== null} onClick={() => void save(null)} className={control}>{t("Remove banner")}</button>}
        </div>
      </dialog>
    </>
  );
}
