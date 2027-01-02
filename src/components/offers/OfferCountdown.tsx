"use client";

import { useEffect, useState } from "react";
import { Clock } from "lucide-react";
import { formatRemaining, remainingMs } from "@/lib/offers";
import { cn } from "@/lib/utils";

type OfferCountdownProps = {
  endsAt: string;
  serverTime: string;
  label: (time: string) => string;
  endedLabel: string;
  className?: string;
  tickMs?: number;
  onEndedChange?: (ended: boolean) => void;
};

export default function OfferCountdown({
  endsAt,
  serverTime,
  label,
  endedLabel,
  className,
  tickMs,
  onEndedChange,
}: OfferCountdownProps) {
  const initial = remainingMs(endsAt, serverTime);
  const [remaining, setRemaining] = useState(initial);
  const ended = remaining <= 0;

  useEffect(() => {
    const offset = Date.parse(serverTime) - Date.now();
    const tick = () => {
      const next = Date.parse(endsAt) - (Date.now() + (Number.isNaN(offset) ? 0 : offset));
      setRemaining(next);
    };
    const intervalMs =
      tickMs ?? (remainingMs(endsAt, serverTime) < 3_600_000 ? 1000 : 60_000);
    const id = window.setInterval(tick, intervalMs);
    return () => window.clearInterval(id);
  }, [endsAt, serverTime, tickMs]);

  useEffect(() => {
    onEndedChange?.(ended);
  }, [ended, onEndedChange]);

  const time = formatRemaining(remaining);

  return (
    <p
      className={cn(
        "inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums",
        ended || !time ? "bg-surface-subtle text-ink-muted" : "bg-warning-soft text-warning-strong",
        className,
      )}
      aria-live="polite"
    >
      <Clock className="size-3.5 shrink-0" aria-hidden />
      {ended || !time ? endedLabel : label(time)}
    </p>
  );
}
