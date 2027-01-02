import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <section className="min-h-screen bg-ice-gradient px-3 pb-24 pt-6 sm:px-6 sm:pt-10">
      <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-5">
        <div className="rounded-4xl border border-line-soft bg-white p-5 shadow-card sm:p-8">
          <Skeleton className="mb-3 h-4 w-28 rounded-full" />
          <Skeleton className="mb-4 h-8 w-full max-w-sm" />
          <div className="flex flex-wrap gap-2">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-8 w-32 rounded-full" />
            ))}
          </div>
          <div className="mt-6 hidden items-center justify-between gap-3 md:flex">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="flex flex-1 flex-col items-center gap-2">
                <Skeleton className="size-10 rounded-full" />
                <Skeleton className="h-3 w-16" />
              </div>
            ))}
          </div>
          <Skeleton className="mt-6 h-2 w-full rounded-full md:hidden" />
        </div>

        <div className="rounded-4xl border border-line-soft bg-white p-5 shadow-card sm:p-8">
          <Skeleton className="mb-6 h-6 w-48" />
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Skeleton key={i} className="h-32 rounded-3xl sm:h-40" />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
