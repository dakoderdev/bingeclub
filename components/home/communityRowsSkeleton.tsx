import { getTranslations } from "@/utils/i18n/server";
import { RANKED_ITEM } from "@/components/home/homeGrid";
import { ROW_GUTTER } from "@/components/ui/rowGutter";
import Skeleton from "@/components/ui/skeleton";

const times = (n: number) => Array.from({ length: n }, (_, i) => i);
const ROW = `flex gap-2 overflow-hidden sm:gap-3 ${ROW_GUTTER}`;

function Heading({ className = "" }: { className?: string }) {
  return <div className={`pb-3 ${className}`}><Skeleton className="h-8 w-64 max-w-full sm:h-9" /></div>;
}

/** Same containers and sizes as the home page's community rows, so nothing moves when they arrive. */
export default async function CommunityRowsSkeleton({ reviews }: { reviews: boolean }) {
  const t = await getTranslations();
  return (
    <div role="status" aria-label={t("Loading shows")} className="contents">
      <div className="py-5">
        <Heading className={ROW_GUTTER} />
        <div className={ROW}>
          {times(5).map((i) => (
            <div key={i} className={RANKED_ITEM}>
              <Skeleton className="aspect-2/3 w-full" />
              <Skeleton className="mt-3 h-11 w-3/4" />
            </div>
          ))}
        </div>
      </div>
      {reviews && (
        <div className={`py-5 ${ROW_GUTTER}`}>
          <Heading />
          <div className="grid gap-x-2 gap-y-3 sm:gap-x-3 lg:grid-cols-3">
            {times(3).map((i) => <Skeleton key={i} className="min-h-60 lg:aspect-video lg:min-h-0" />)}
          </div>
        </div>
      )}
      {times(2).map((row) => (
        <div key={row} className="py-5">
          <Heading className={ROW_GUTTER} />
          <div className={ROW}>
            {times(12).map((i) => <Skeleton key={i} className="aspect-2/3 w-32 shrink-0 sm:w-44" />)}
          </div>
        </div>
      ))}
    </div>
  );
}
