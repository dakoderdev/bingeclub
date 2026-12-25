import { getTranslations } from "@/utils/i18n/server";
import Skeleton from "@/components/skeleton";

/** Same containers and sizes as the reviews page, so little moves when the real one arrives. */
export default async function Loading() {
  const t = await getTranslations();
  return (
    <main role="status" aria-label={t("Loading reviews")} className="min-h-dvh bg-neutral-950 px-5 py-6 sm:px-10">
      <div className="mx-auto max-w-5xl">
        <Skeleton className="mb-8 h-5 w-29" />
        <div className="mb-5 border-b border-white/10 pb-4">
          <Skeleton className="h-12 w-70 max-w-full sm:h-15 sm:w-87" />
          <Skeleton className="mt-2 h-6 w-44" />
        </div>
        <div className="grid gap-3 sm:grid-cols-[repeat(auto-fill,minmax(375px,1fr))]">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-56 w-full rounded-2xl" />
          ))}
        </div>
      </div>
    </main>
  );
}
