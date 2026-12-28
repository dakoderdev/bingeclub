import type { ReactNode } from "react";
import { getPosterActivity } from "@/utils/data/posterActivity";
import { PosterActivityProvider } from "@/components/posters/posterActivityContext";

export default async function PosterActivityBoundary({ ids, children }: { ids: number[]; children: ReactNode }) {
  const activity = await getPosterActivity([...new Set(ids)]);
  return <PosterActivityProvider activity={activity}>{children}</PosterActivityProvider>;
}
