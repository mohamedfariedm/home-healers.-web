import type { ReactNode } from "react";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

export function TrustBadge({
  icon,
  label,
  className,
  inverted = false,
}: {
  icon: ReactNode;
  label: ReactNode;
  className?: string;
  inverted?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-body-sm font-medium",
        inverted ? "bg-white/10 text-white ring-1 ring-white/20" : "bg-white text-ink-soft shadow-xs ring-1 ring-line-soft",
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          "inline-flex size-6 items-center justify-center rounded-full [&_svg]:size-3.5",
          inverted ? "bg-white/15 text-white" : "bg-sky-100 text-sky-700",
        )}
      >
        {icon}
      </span>
      {label}
    </span>
  );
}

export function RatingPill({
  rating = 4.9,
  label,
  count,
  className,
}: {
  rating?: number;
  label: ReactNode;
  count?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "inline-flex items-center gap-3 rounded-2xl bg-white px-4 py-2.5 shadow-card ring-1 ring-line-soft",
        className,
      )}
    >
      <span className="text-heading-sm font-bold text-brand tabular-nums">{rating.toFixed(1)}</span>
      <span className="flex flex-col gap-0.5">
        <span className="flex items-center gap-0.5" aria-hidden>
          {Array.from({ length: 5 }).map((_, i) => (
            <Star key={i} className="size-3.5 fill-amber-400 text-amber-400" />
          ))}
        </span>
        <span className="text-caption font-medium text-ink-muted">
          {label}
          {count ? <span className="ms-1 text-ink-subtle">({count})</span> : null}
        </span>
      </span>
    </div>
  );
}

export default TrustBadge;
