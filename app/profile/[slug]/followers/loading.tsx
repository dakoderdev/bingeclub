import Skeleton from "@/components/skeleton";

export default function Loading() {
  return (
    <main className="min-h-dvh px-5 py-8 sm:px-10">
      <div className="mx-auto flex max-w-xl flex-col gap-5">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-8 w-full" />
        {[0, 1, 2].map((i) => <Skeleton key={i} className="h-13.5 w-full" />)}
      </div>
    </main>
  );
}
