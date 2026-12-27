"use client";
import { useTranslations } from "@/utils/i18n/client";

import { useRouter } from "next/navigation";
import { useState, type ComponentPropsWithoutRef } from "react";
import { ChevronDown, Search } from "lucide-react";
import { BROWSABLE_GENRES } from "@/utils/genres";

type Selection = { q?: string; year?: string; rating?: string; genre?: string; popular?: string; isNew?: boolean };

/** Picking a filter goes straight to the matching shows. `toolbar` is only the filters, as plain text, to sit beside a page title. */
export default function ShowsBrowseFilters({ initial = {}, toolbar = false }: { initial?: Selection; toolbar?: boolean }) {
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
  // Popularity over a period can't be combined with a search or another filter.
  const canPickPopular = !query && !year && !rating && !genre && !isNew;

  function navigate(next: Selection = {}) {
    const filters = { year, rating, genre, popular, isNew, ...next };
    const sp = new URLSearchParams();

    if (query) sp.set("q", query);
    if (!profilesOnly) {
      if (filters.year) sp.set("year", filters.year);
      if (filters.rating) sp.set("rating", filters.rating);
      if (filters.genre) sp.set("genre", filters.genre);
      if (filters.isNew) sp.set("new", "this-year");
      if (sp.size === 0 && filters.popular) sp.set("popular", filters.popular);
    }

    const params = sp.toString();
    router.push(params ? `/shows/all?${params}` : "/shows/all");
  }

  function applySearch(e: React.FormEvent) {
    e.preventDefault();
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    navigate();
  }

  function changeFilter(key: "year" | "rating" | "genre" | "popular", value: string, setValue: (value: string) => void) {
    setValue(value);
    navigate({ [key]: value });
  }

  function clearFilters() {
    setYear("");
    setRating("");
    setGenre("");
    setPopular("");
    setIsNew(false);
    navigate({ year: "", rating: "", genre: "", popular: "", isNew: false });
  }

  const hasActiveFilters = year || rating || genre || isNew || (canPickPopular && popular);

  return (
    <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
      {!toolbar && (
        <form role="search" aria-label={t("Search results")} onSubmit={applySearch} className="flex h-10 w-full shrink-0 items-center rounded-full border border-white/15 bg-neutral-900 pr-0.5 focus-within:border-white/45 sm:w-80">
          <input type="search" maxLength={100} enterKeyHint="search" aria-label={t("Search shows or usernames")} value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder={t("Shows or usernames")} className="min-w-0 flex-1 bg-transparent pl-4 pr-2 text-base text-white placeholder:text-white/60 focus:outline-none" />
          <button type="submit" aria-label={t("Search")} className="grid h-8 w-9 shrink-0 place-items-center rounded-full text-white/75 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-white">
            <Search size={17} aria-hidden />
          </button>
        </form>
      )}
      {/* Stays on one line: narrow screens scroll it sideways, out to the screen edge. */}
      {!profilesOnly && <div role="group" aria-label={t("Show filters")} className={`no-scrollbar flex min-w-0 items-center ${toolbar ? "gap-5" : "gap-2"} overflow-x-auto max-sm:-mx-4 max-sm:px-4`}>
        <FilterSelect bare={toolbar} aria-label={t("Year")} value={year} onChange={(e) => changeFilter("year", e.target.value, setYear)}>
          <option value="">{t("Year")}</option>
          <option value="2020">{t("2020s")}</option>
          <option value="2010">{t("2010s")}</option>
          <option value="2000">{t("2000s")}</option>
          <option value="1990">{t("1990s")}</option>
        </FilterSelect>

        <FilterSelect bare={toolbar} aria-label={t("Rating")} value={rating} onChange={(e) => changeFilter("rating", e.target.value, setRating)}>
          <option value="">{t("Rating")}</option>
          <option value="4.5">{t("4.5+ (avg)")}</option>
          <option value="4">{t("4+ (avg)")}</option>
          <option value="3">{t("3+ (avg)")}</option>
        </FilterSelect>

        <FilterSelect bare={toolbar} aria-label={t("Genres")} value={genre} onChange={(e) => changeFilter("genre", e.target.value, setGenre)}>
          <option value="">{t("Genres")}</option>
          {BROWSABLE_GENRES.map(({ slug, name }) => <option key={slug} value={slug}>{t(name)}</option>)}
        </FilterSelect>

        {canPickPopular && <FilterSelect bare={toolbar} aria-label={t("Popular")} value={popular} onChange={(e) => changeFilter("popular", e.target.value, setPopular)}>
          <option value="">{t("Popular")}</option>
          <option value="all-time">{t("All Time")}</option>
          <option value="this-year">{t("This Year")}</option>
          <option value="this-month">{t("This Month")}</option>
          <option value="this-week">{t("This Week")}</option>
        </FilterSelect>}

        {hasActiveFilters && (
          <button type="button" onClick={clearFilters} className="shrink-0 px-2 py-1.5 text-sm text-white/60 transition-colors hover:text-white focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent">
            {t("Clear filters")}
          </button>
        )}
      </div>}
    </div>
  );
}

function FilterSelect({ bare, ...props }: ComponentPropsWithoutRef<"select"> & { bare: boolean }) {
  return (
    <div className="relative shrink-0">
      <select {...props} className={`block h-10 cursor-pointer appearance-none field-sizing-content text-sm transition-colors ${bare ? "rounded-sm bg-transparent pr-5 text-white/65 hover:text-white" : "rounded-full border border-white/15 bg-neutral-900 pr-9 pl-3 text-white/80"} focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white forced-colors:appearance-auto`} />
      <ChevronDown aria-hidden size={14} className={`pointer-events-none absolute top-1/2 -translate-y-1/2 forced-colors:hidden ${bare ? "right-0 text-white/45" : "right-3 text-white/70"}`} />
    </div>
  );
}
