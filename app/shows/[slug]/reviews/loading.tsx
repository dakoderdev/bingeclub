import { getTranslations } from "@/utils/i18n/server";
import { ROW_GUTTER } from "@/components/ui/rowGutter";
import Skeleton from "@/components/ui/skeleton";

/** Same containers and sizes as the reviews page, so little moves when the real one arrives. */
export default async function Loading() {
  const t = await getTranslations();
  return (
    <main role="status" aria-label={t("Loading reviews")} className={`min-h-dvh w-full pt-6 pb-16 sm:pt-8 ${ROW_GUTTER}`}>
      <div>
        <Skeleton className="mb-3 h-5 w-29" />
        <Skeleton className="h-9 w-70 max-w-full sm:h-10" />
        <Skeleton className="mt-5 h-9 w-full max-w-xl" />
        <Skeleton className="mt-8 h-64 w-full md:w-1/2 xl:w-1/3" />
      </div>
    </main>
  );
}
