"use client";
import { useState } from "react";

export function TabArray({ array }: { array: string[] }) {
  const newArray = array || [];
  if (newArray.length === 0) return <p className="text-xs text-white/40">Nobody listed yet.</p>;
  return (
    <div className="flex flex-wrap gap-2">
      {newArray.map((person, index) => (
        <a href={`https://www.google.com/search?q=${encodeURIComponent(person)}`} target="_blank" rel="noopener noreferrer" className="text-xs py-1 px-2 border border-white/10 rounded-md text-white/80" key={index}>
          {person}
        </a>
      ))}
    </div>
  );
}

export default function Tab({ show }: { show: { cast: string[]; crew: string[] } }) {
  const [selected, setSelected] = useState(0);
  const tabArray = [<TabArray key="cast" array={show?.cast ?? []} />, <TabArray key="crew" array={show?.crew ?? []} />];

  return (
    <div className="flex flex-col gap-4 pb-6 sm:pb-0">
      <div className="border-b border-white/10 pt-3 flex gap-2">
        {["Cast", "Crew"].map((tab, index) => (
          <button key={index} onClick={() => setSelected(index)} className={`${selected === index ? "bg-white text-black opacity-80" : "bg-none text-white opacity-40"} py-1 px-2 hover:opacity-80 hover:bg-white hover:text-black rounded-t-lg transition-all`}>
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
