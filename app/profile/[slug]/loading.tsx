import { getTranslations } from "@/utils/i18n/server";
import { PROFILE_COLUMN, PROFILE_GUTTER } from "@/components/ui/rowGutter";
import Skeleton from "@/components/ui/skeleton";

const times = (n: number) => Array.from({ length: n }, (_, i) => i);

/** Same containers and sizes as the profile page, so little moves when the real one arrives. */
export default async function Loading() {
  const t = await getTranslations();
  return (
    <main role="status" aria-label={t("Loading profile")} className={`flex min-h-dvh flex-col gap-6 pt-6 pb-16 sm:gap-8 sm:pt-8 ${PROFILE_COLUMN}`}>
      <div className={`flex flex-col items-start gap-4 sm:flex-row sm:gap-6 ${PROFILE_GUTTER}`}>
        <Skeleton className="size-24 shrink-0 rounded-full sm:size-28" />
        <div className="flex w-full flex-col items-start">
          <Skeleton className="h-9 w-48 sm:h-10" />
          <Skeleton className="mt-1 h-5 w-44" />
          <Skeleton className="mt-5 h-11 w-full sm:mt-3 sm:h-7 sm:w-72" />
        </div>
      </div>
      <div className={`grid items-start gap-x-8 gap-y-10 py-5 lg:grid-cols-[minmax(0,1fr)_22rem] ${PROFILE_GUTTER}`}>
        <div>
          <Skeleton className="mb-3 h-8 w-32 sm:h-9" />
          <div className="grid grid-cols-2 gap-2 min-[480px]:grid-cols-4 sm:gap-3">
            {times(4).map((i) => <Skeleton key={i} className="aspect-2/3 w-full" />)}
          </div>
          <Skeleton className="mt-10 mb-3 h-8 w-40 sm:h-9" />
          <div className="grid grid-cols-2 gap-2 min-[480px]:grid-cols-4 sm:gap-3">
            {times(4).map((i) => <Skeleton key={i} className="aspect-2/3 w-full" />)}
          </div>
        </div>
        <div>
          <Skeleton className="mb-3 h-8 w-48 sm:h-9" />
          <div className="grid gap-5">
            {times(3).map((i) => <Skeleton key={i} className="h-24 w-full" />)}
          </div>
        </div>
      </div>
      <div className="py-5">
        <div className={PROFILE_GUTTER}><Skeleton className="mb-3 h-8 w-32 sm:h-9" /></div>
        <div className={`flex gap-2 overflow-hidden sm:gap-3 ${PROFILE_GUTTER}`}>
          {times(9).map((i) => <Skeleton key={i} className="aspect-2/3 w-32 shrink-0 sm:w-44" />)}
        </div>
      </div>
    </main>
  );
}
