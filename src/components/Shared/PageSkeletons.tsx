import { Skeleton } from "@/components/ui/skeleton";

export function ContentPageSkeleton() {
  return (
    <section className="min-h-screen pb-20">
      <div className="px-3 pt-3">
        <div className="mx-auto flex h-56 max-w-[1400px] flex-col items-center justify-center gap-4 rounded-4xl bg-brand-100/60 sm:h-72">
          <Skeleton className="h-4 w-40 rounded-full bg-white/70" />
          <Skeleton className="h-10 w-64 max-w-[80%] bg-white/70" />
        </div>
      </div>
      <div className="mx-auto mt-10 flex w-full max-w-[1200px] flex-col gap-4 px-4 sm:mt-14 sm:px-6">
        <Skeleton className="h-7 w-full max-w-sm" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-11/12" />
        <Skeleton className="h-4 w-4/5" />
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-48 rounded-3xl" />
          ))}
        </div>
      </div>
    </section>
  );
}

export function StatusPageSkeleton() {
  return (
    <section className="flex min-h-[80vh] items-center bg-ice-gradient px-4 py-16">
      <div className="mx-auto flex w-full max-w-xl flex-col items-center gap-5 rounded-4xl border border-line-soft bg-white px-6 py-10 shadow-card sm:px-10 sm:py-12">
        <Skeleton className="size-16 rounded-full" />
        <Skeleton className="h-7 w-56" />
        <Skeleton className="h-4 w-72 max-w-full" />
        <div className="mt-2 w-full space-y-3 rounded-3xl bg-surface-subtle p-5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="flex items-center justify-between gap-4">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-4 w-32" />
            </div>
          ))}
        </div>
        <div className="flex w-full flex-col gap-3 sm:flex-row sm:justify-center">
          <Skeleton className="h-12 w-full rounded-2xl sm:w-40" />
          <Skeleton className="h-12 w-full rounded-2xl sm:w-40" />
        </div>
      </div>
    </section>
  );
}
