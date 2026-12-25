import { getTranslations } from "@/utils/i18n/server";
import Skeleton from "@/components/skeleton";

const times = (n: number) => Array.from({ length: n }, (_, i) => i);

function PosterColumn() {
  return (
    <div className="flex h-fit shrink-0 flex-col items-center gap-2 sm:items-stretch">
      <Skeleton className="-mt-5 h-120 w-80 max-w-full rounded-2xl sm:mt-0 sm:w-72 md:w-80" />
      <div className="flex items-center gap-3 sm:flex-col sm:items-stretch sm:gap-2">
        <Skeleton className="h-4 w-34 sm:self-center" />
        <Skeleton className="h-5 w-14 sm:h-25.5 sm:w-full sm:rounded-2xl" />
      </div>
    </div>
  );
}

function Details() {
  return (
    <div className="w-full max-w-204">
      <div className="mb-6 flex justify-center gap-1 sm:mb-4 sm:justify-start">
        {times(3).map((i) => (
          <Skeleton key={i} className="h-5 w-20 rounded-full" />
        ))}
      </div>
      {/* The description wraps onto more lines on phones. */}
      <div className="flex flex-col gap-2 pb-2">
        {times(7).map((i) => (
          <Skeleton key={i} className={`h-5 ${i > 3 ? "sm:hidden" : ""} ${i === 3 ? "w-full sm:w-2/3" : i === 6 ? "w-2/3" : "w-full"}`} />
        ))}
      </div>
      <div className="mb-4 flex gap-2 border-b border-white/10 pt-3">
        <Skeleton className="h-8 w-12 rounded-b-none" />
        <Skeleton className="h-8 w-14 rounded-b-none" />
      </div>
      <div className="flex flex-wrap gap-2 pb-6 sm:pb-0">
        {times(6).map((i) => (
          <Skeleton key={i} className="h-6.5 w-24 rounded-md" />
        ))}
      </div>
    </div>
  );
}

function Seasons() {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-white/10 pb-3">
        <Skeleton className="h-9 w-30" />
        <Skeleton className="h-5 w-60" />
      </div>
      <div className="flex gap-1.5 overflow-hidden">
        {times(5).map((i) => (
          <Skeleton key={i} className="h-7.5 w-21 shrink-0 rounded-full" />
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Skeleton className="h-5 w-52" />
        <Skeleton className="h-8.5 w-44 rounded-full" />
      </div>
      <div className="divide-y divide-white/5 rounded-2xl border border-white/10">
        {times(3).map((i) => (
          <div key={i} className="flex h-16 items-center gap-4 px-4">
            <Skeleton className="h-5 w-6" />
            <div className="flex flex-1 flex-col gap-1.5">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-3.5 w-20" />
            </div>
            <Skeleton className="h-8 w-8 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Same containers and sizes as the show page, so little moves when the real one arrives. */
export default async function Loading() {
  const t = await getTranslations();
  return (
    <main role="status" aria-label={t("Loading show")} className="flex min-h-[200vh] flex-col gap-4 px-8 sm:flex-row sm:px-12 md:px-17">
      <PosterColumn />
      <div className="min-w-0 flex-1">
        <div className="mb-2 flex flex-wrap items-end justify-center gap-x-4 border-white/10 sm:justify-start sm:border-b sm:pb-4 lg:gap-x-6">
          <Skeleton className="h-15 w-72 max-w-full md:h-18 md:w-104" />
          <Skeleton className="h-10 w-18" />
        </div>
        <div className="mb-12 flex flex-col justify-between gap-4 lg:flex-row">
          <Details />
          <div className="flex shrink-0 flex-col items-center gap-3 pt-2 sm:gap-2 md:items-stretch lg:w-50.5">
            <Skeleton className="h-25 w-full max-w-80 rounded-2xl sm:h-22" />
            <Skeleton className="h-18.5 w-full max-w-80 rounded-2xl sm:h-14.5" />
            <Skeleton className="h-11.5 w-full max-w-80 rounded-2xl" />
          </div>
        </div>
        <Seasons />
      </div>
    </main>
  );
}
