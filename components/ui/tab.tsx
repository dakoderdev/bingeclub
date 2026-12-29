"use client";
import { useTranslations } from "@/utils/i18n/client";
import { useState } from "react";
import Link from "next/link";

const CHIP = "text-xs py-1 px-2 border border-white/10 rounded-md text-white/80";

export function TabArray({ array }: { array: string[] }) {
  const t = useTranslations();
  if (array.length === 0) return <p className="text-xs text-white/40">{t("Nobody listed yet.")}</p>;
  return (
    <div className="flex flex-wrap gap-2">
      {array.map((person, index) => (
        <a href={`https://www.google.com/search?q=${encodeURIComponent(person)}`} target="_blank" rel="noopener noreferrer" className={CHIP} key={index}>
          {person}
        </a>
      ))}
    </div>
  );
}

function GenreChips({ genres }: { genres: { name: string; slug: string | null }[] }) {
  const t = useTranslations();
  if (genres.length === 0) return <p className="text-xs text-white/40">{t("No genres listed yet.")}</p>;
  return (
    <div className="flex flex-wrap gap-2">
      {genres.map(({ name, slug }) =>
        slug ? (
          <Link prefetch={false} key={name} href={`/shows/all?genre=${slug}`} className={`${CHIP} hover:border-white/30 hover:text-white transition-colors`}>
            {name}
          </Link>
        ) : (
          <span key={name} className={CHIP}>
            {name}
          </span>
        ),
      )}
    </div>
  );
}

export default function Tab({ show }: { show: { cast: string[]; crew: string[]; genres: { name: string; slug: string | null }[] } }) {
  const t = useTranslations();
  const [selected, setSelected] = useState(0);
  const tabArray = [<TabArray key="cast" array={show.cast} />, <TabArray key="crew" array={show.crew} />, <GenreChips key="genres" genres={show.genres} />];

  return (
    <div className="flex flex-col gap-4 pb-6 sm:pb-0">
      <div className="border-b border-white/10 pt-3 flex gap-2">
        {[t("Cast"), t("Crew"), t("Genres")].map((tab, index) => (
          <button key={index} onClick={() => setSelected(index)} className={`${selected === index ? "bg-solid text-black" : "bg-none text-white opacity-40"} py-1 px-2 hover:opacity-80 hover:bg-white hover:text-black rounded-t-lg transition-all`}>
            {tab}
          </button>
        ))}
      </div>
      {tabArray.map((content, index) => (
        <div key={index} className={`${selected === index ? "block" : "hidden"}`}>
          {content}
        </div>
      ))}
    </div>
  );
}
