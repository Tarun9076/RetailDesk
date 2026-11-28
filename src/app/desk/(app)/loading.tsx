import { Skeleton } from "@/components/kit/skeleton";

/** Shown at once while the next desk screen loads. */
export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <Skeleton className="h-8 w-44" />
      <Skeleton className="mt-2 h-4 w-80 max-w-full" />
      <Skeleton className="mt-6 h-12 w-72 rounded-xl" />
      <div className="mt-4 overflow-hidden rounded-2xl border border-line bg-bg">
        {Array.from({ length: 7 }, (_, i) => (
          <div key={i} className="flex items-center gap-4 border-b border-line px-5 py-4 last:border-0">
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-5 flex-1" />
            <Skeleton className="hidden h-5 w-28 sm:block" />
            <Skeleton className="h-6 w-20 rounded-full" />
            <Skeleton className="h-5 w-20" />
          </div>
        ))}
      </div>
    </div>
  );
}
