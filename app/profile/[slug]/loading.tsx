import { getTranslations } from "@/utils/i18n/server";
import Skeleton from "@/components/skeleton";

const times = (n: number) => Array.from({ length: n }, (_, i) => i);

function SectionHead() {
  return (
    <div className="flex items-center justify-between border-b border-white/10 pb-3">
      <Skeleton className="h-8 w-32" />
      <Skeleton className="h-5 w-4" />
    </div>
  );
}

function Shelf() {
  return (
    <div className="min-w-0">
      <SectionHead />
      <div className="flex gap-3 overflow-hidden py-4">
        {times(5).map((i) => (
          <div key={i} className="w-28 shrink-0 sm:w-32">
            <Skeleton className="aspect-2/3 w-full" />
            <Skeleton className="mt-2 h-5 w-20" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Same containers and sizes as the profile page, so little moves when the real one arrives. */
export default async function Loading() {
  const t = await getTranslations();
  return (
    <main role="status" aria-label={t("Loading profile")} className="min-h-dvh px-5 py-8 sm:px-10">
      <div className="mx-auto flex max-w-6xl flex-col gap-8">
        <div className="flex flex-col gap-5 border-b border-white/10 pb-8 sm:flex-row sm:items-center sm:gap-7">
          <Skeleton className="size-28 shrink-0 rounded-full sm:size-36" />
          <div>
            <Skeleton className="h-13.75 w-61 sm:h-17.25 sm:w-72" />
            <Skeleton className="mt-1 h-5 w-44" />
            <div className="mt-4 grid w-fit grid-cols-[auto_auto] gap-x-8 gap-y-1 md:flex md:gap-x-6">
              {times(4).map((i) => (
                <Skeleton key={i} className="h-7 w-20" />
              ))}
            </div>
          </div>
        </div>
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[1fr_22rem]">
          <div className="flex min-w-0 flex-col gap-8">
            {times(3).map((i) => (
              <Shelf key={i} />
            ))}
          </div>
          <div>
            <SectionHead />
            <div className="flex flex-col gap-3 pt-4">
              {times(2).map((i) => (
                <Skeleton key={i} className="h-29.5 w-full rounded-2xl" />
              ))}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
