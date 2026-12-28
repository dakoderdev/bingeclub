import { PROFILE_COLUMN } from "@/components/ui/rowGutter";
import Skeleton from "@/components/ui/skeleton";
import { getTranslations } from "@/utils/i18n/server";

/** Same containers and sizes as ProfileSubpage. */
export default async function ProfileSubpageSkeleton() {
  const t = await getTranslations();
  return (
    <main role="status" aria-label={t("Loading profile")} className={`flex min-h-dvh flex-col gap-6 pt-6 pb-16 sm:gap-8 sm:pt-8 px-4 sm:px-12 ${PROFILE_COLUMN}`}>
      <div>
        <Skeleton className="h-5 w-32" />
        <div className="mt-3 flex items-center gap-3">
          <Skeleton className="size-11 rounded-full" />
          <Skeleton className="h-9 w-48 sm:h-10" />
        </div>
        <Skeleton className="mt-6 h-10 w-80 max-w-full rounded-2xl" />
      </div>
      <div className="grid gap-x-8 gap-y-4 md:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-11 w-full" />)}
      </div>
    </main>
  );
}
