"use client";

import { createContext, useContext, useOptimistic, type ReactNode } from "react";
import type { PosterActivity } from "@/utils/data/posterActivity";

const empty: PosterActivity = { liked: false, started: false, ticked: 0, aired: 0 };
const PosterActivityContext = createContext<{
  activity: Record<number, PosterActivity | undefined>;
  setLiked: (id: number, liked: boolean) => void;
}>({ activity: {}, setLiked: () => {} });

export function PosterActivityProvider({ activity, children }: { activity: Record<number, PosterActivity>; children: ReactNode }) {
  const [visibleActivity, update] = useOptimistic<Record<number, PosterActivity | undefined>, { id: number; liked: boolean }>(
    activity,
    (current, { id, liked }) => ({ ...current, [id]: { ...(current[id] ?? empty), liked } }),
  );
  return (
    <PosterActivityContext.Provider value={{ activity: visibleActivity, setLiked: (id, liked) => update({ id, liked }) }}>
      {children}
    </PosterActivityContext.Provider>
  );
}

export function usePosterActivity(id: number) {
  const { activity, setLiked } = useContext(PosterActivityContext);
  return { activity: activity[id] ?? empty, setLiked };
}
