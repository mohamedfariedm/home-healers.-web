import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type Tone = "neutral" | "success" | "danger" | "warning";

const ICON_TONE: Record<Tone, string> = {
  neutral: "bg-brand-100 text-brand ring-brand-50",
  success: "bg-success-soft text-success ring-success/10",
  danger: "bg-danger-soft text-danger ring-danger/10",
  warning: "bg-warning-soft text-warning ring-warning/10",
};

export function EmptyState({
  icon,
  title,
  description,
  actions,
  tone = "neutral",
  className,
  children,
  as: Heading = "h2",
}: {
  icon?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  tone?: Tone;
  className?: string;
  children?: ReactNode;
  as?: "h1" | "h2" | "h3";
}) {
  return (
    <div
      className={cn(
        "mx-auto flex w-full max-w-xl flex-col items-center gap-5 rounded-4xl border border-line-soft bg-white px-6 py-10 text-center shadow-card animate-fade-up sm:px-10 sm:py-12",
        className,
      )}
    >
      {icon ? (
        <span
          aria-hidden
          className={cn(
            "inline-flex size-16 items-center justify-center rounded-full ring-8 [&_svg]:size-8",
            ICON_TONE[tone],
          )}
        >
          {icon}
        </span>
      ) : null}
      <div className="flex flex-col gap-2">
        <Heading className="text-heading text-ink">{title}</Heading>
        {description ? <p className="text-body text-ink-soft text-pretty">{description}</p> : null}
      </div>
      {children}
      {actions ? <div className="flex w-full flex-col items-stretch justify-center gap-3 sm:w-auto sm:flex-row sm:items-center">{actions}</div> : null}
    </div>
  );
}

export default EmptyState;
