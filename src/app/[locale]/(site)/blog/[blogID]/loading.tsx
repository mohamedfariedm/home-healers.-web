import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="page-shell bg-ice-gradient pb-16">
      <div className="px-3 pt-3">
        <div className="mx-auto h-44 max-w-[1400px] rounded-4xl bg-brand-100/60 sm:h-56" />
      </div>
      <div className="section-shell grid gap-8 py-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex flex-col gap-4">
          <Skeleton className="aspect-[16/10] w-full rounded-4xl" />
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-10 w-full max-w-xl" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-11/12" />
          <Skeleton className="h-4 w-4/5" />
          <Skeleton className="h-32 w-full rounded-3xl" />
        </div>
        <div className="hidden flex-col gap-3 lg:flex">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-24 rounded-3xl" />
          <Skeleton className="h-24 rounded-3xl" />
          <Skeleton className="h-24 rounded-3xl" />
        </div>
      </div>
    </div>
  );
}
