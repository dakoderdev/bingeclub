"use client";
import { useTranslations } from "@/utils/i18n/client";

import { useRouter } from "next/navigation";
import { useState, type ComponentPropsWithoutRef } from "react";
import { ChevronDown, Search } from "lucide-react";
import { BROWSABLE_GENRES } from "@/utils/genres";

type Selection = { q?: string; year?: string; rating?: string; genre?: string; popular?: string; isNew?: boolean };

export default function ShowsBrowseFilters({ initial = {}, compact = false }: { initial?: Selection; compact?: boolean }) {
  const t = useTranslations();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState(initial.q ?? "");
  const [year, setYear] = useState(initial.year ?? "");
  const [rating, setRating] = useState(initial.rating ?? "");
  const [genre, setGenre] = useState(initial.genre ?? "");
  const [popular, setPopular] = useState(initial.popular ?? "");
  const [isNew, setIsNew] = useState(initial.isNew ?? false);
  const query = searchQuery.trim();
  const profilesOnly = query.startsWith("@");

  function navigate(next: Selection = {}) {
    const filters = { year, rating, genre, popular, isNew, ...next };
    const sp = new URLSearchParams();

    if (query) sp.set("q", query);
    if (!profilesOnly) {
      if (filters.year) sp.set("year", filters.year);
      if (filters.rating) sp.set("rating", filters.rating);
      if (filters.genre) sp.set("genre", filters.genre);
      if (filters.isNew) sp.set("new", "this-year");
      if (!query && filters.popular) sp.set("popular", filters.popular);
    }

    const params = sp.toString();
    router.push(params ? `/shows/all?${params}` : "/shows/all");
  }

  function applyFilters(e: React.FormEvent) {
    e.preventDefault();
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    navigate();
  }

  function changeFilter(key: "year" | "rating" | "genre" | "popular", value: string, setValue: (value: string) => void) {
    setValue(value);
    if (compact) navigate({ [key]: value });
  }

  const hasActiveFilters = year || rating || genre || isNew || (!query && popular);

  return (
    <div className={compact ? "flex flex-col gap-2.5" : "flex flex-col gap-3 w-full max-w-2xl"}>
      <div className={compact ? "flex flex-wrap items-center gap-2.5" : "contents"}>
        {compact ? (
          <form role="search" aria-label={t("Search results")} onSubmit={applyFilters} className="flex h-10 w-full items-center rounded-full border border-white/15 bg-neutral-900 pr-0.5 focus-within:border-white/45 sm:w-80">
            <input type="search" maxLength={100} enterKeyHint="search" aria-label={t("Search shows or usernames")} value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder={t("Shows or usernames")} className="min-w-0 flex-1 bg-transparent pl-4 pr-2 text-base text-white placeholder:text-white/60 focus:outline-none" />
            <button type="submit" aria-label={t("Search")} className="grid h-8 w-9 shrink-0 place-items-center rounded-full text-white/75 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-white">
              <Search size={17} aria-hidden />
            </button>
          </form>
        ) : (
        <form role="search" onSubmit={applyFilters} className="relative flex items-center">
          <div className="z-10 absolute left-4 text-neutral-500">
            <Search size={20} />
          </div>
          <input type="search" maxLength={100} enterKeyHint="search" aria-label={t("Search shows or usernames")} value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder={t("Shows or usernames")} className="w-full min-w-0 py-4 pl-12 pr-28 rounded-full border border-white/10 bg-neutral-900/60 backdrop-blur-sm text-white placeholder:text-white/40 focus:outline-none focus:border-white/25 transition-colors [&::-webkit-search-cancel-button]:appearance-none" />
          <button type="submit" className="absolute right-2 px-5 py-2 rounded-full bg-solid text-black text-sm font-medium hover:bg-white/90 transition-colors">
            {t("Search")}
          </button>
        </form>
        )}
        {!profilesOnly && <div role="group" aria-label={t("Show filters")} className={compact ? "flex flex-wrap items-center gap-1.5 sm:gap-2" : "flex flex-wrap items-center gap-3 px-2"}>
          {!compact && <span className="text-sm text-white/60 hidden sm:inline-block">{t("Show filters")}</span>}

          <FilterSelect aria-label={t("Year")} className={compact ? compactSelectClass : selectClass} value={year} onChange={(e) => changeFilter("year", e.target.value, setYear)}>
            <option value="">{t("Year")}</option>
            <option value="2020">{t("2020s")}</option>
            <option value="2010">{t("2010s")}</option>
            <option value="2000">{t("2000s")}</option>
            <option value="1990">{t("1990s")}</option>
          </FilterSelect>

          <FilterSelect aria-label={t("Rating")} className={compact ? compactSelectClass : selectClass} value={rating} onChange={(e) => changeFilter("rating", e.target.value, setRating)}>
            <option value="">{t("Rating")}</option>
            <option value="5">{t("5 (avg)")}</option>
            <option value="4">{t("4+ (avg)")}</option>
            <option value="3">{t("3+ (avg)")}</option>
          </FilterSelect>

          <FilterSelect aria-label={t("Genres")} className={compact ? compactSelectClass : selectClass} value={genre} onChange={(e) => changeFilter("genre", e.target.value, setGenre)}>
            <option value="">{t("Genres")}</option>
            {BROWSABLE_GENRES.map(({ slug, name }) => <option key={slug} value={slug}>{t(name)}</option>)}
          </FilterSelect>

          {!query && <FilterSelect aria-label={t("Popular")} className={compact ? compactSelectClass : selectClass} value={popular} onChange={(e) => changeFilter("popular", e.target.value, setPopular)}>
            <option value="">{t("Popular")}</option>
            <option value="all-time">{t("All Time")}</option>
            <option value="this-year">{t("This Year")}</option>
            <option value="this-month">{t("This Month")}</option>
            <option value="this-week">{t("This Week")}</option>
          </FilterSelect>}

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setYear("");
                setRating("");
                setGenre("");
                setPopular("");
                setIsNew(false);
                if (compact) navigate({ year: "", rating: "", genre: "", popular: "", isNew: false });
              }}
              className="px-3 py-1.5 text-sm rounded-full text-white/60 hover:text-white/80 transition-colors"
            >
              {t("Clear filters")}
            </button>
          )}
        </div>}
      </div>
      {compact && <p className="text-sm text-white/60">{t("Use @username to search profiles only.")}</p>}
    </div>
  );
}

const selectClass = "px-3 py-1.5 text-sm rounded-full bg-neutral-900/60 backdrop-blur-sm border border-white/10 text-white/80 focus:outline-none focus:border-white/25 transition-colors";
const compactSelectClass = "h-8 max-w-32 rounded-full border border-white/15 bg-neutral-900 px-2 text-xs text-white/80 focus-visible:outline-2 focus-visible:outline-white sm:h-10 sm:max-w-full sm:px-3 sm:text-sm";

function FilterSelect({ className, ...props }: ComponentPropsWithoutRef<"select">) {
  return (
    <div className="relative max-w-full">
      <select {...props} className={`block appearance-none ${className} pr-8 sm:pr-9 forced-colors:appearance-auto`} />
      <ChevronDown aria-hidden size={14} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-white/70 sm:right-3 forced-colors:hidden" />
    </div>
  );
}
