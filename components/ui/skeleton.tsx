import { getTranslations } from "@/utils/i18n/server";
/** A grey block standing in for content that is still loading. */
export default function Skeleton({ className }: { className: string }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-xl bg-white/5 motion-reduce:animate-none ${className}`} />;
}

/** Column counts divide a full page of 40, so its last row has no gaps. */
export const POSTER_GRID = "w-full grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-8 gap-x-2 gap-y-5";

export async function PosterGridSkeleton() {
  const t = await getTranslations();
  return (
    <div role="status" aria-label={t("Loading shows")} className={POSTER_GRID}>
      {Array.from({ length: 40 }, (_, i) => (
        // The space below is for the name and year.
        <Skeleton key={i} className="mb-12 aspect-2/3 w-full" />
      ))}
    </div>
  );
}
