import Skeleton, { PosterGridSkeleton } from "@/components/skeleton";

export default function Loading() {
  return (
    <section className="w-full py-4 sm:px-12 md:px-17">
      <div className="flex w-full flex-col gap-4 px-4 pb-4 sm:px-0">
        <Skeleton className="h-5 w-29" />
        <Skeleton className="h-15 w-80 max-w-full" />
        <PosterGridSkeleton />
      </div>
    </section>
  );
}
