"use client";

import type { ReactNode } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useTranslation } from "@/lib/i18n/client";

type BookingStepNavProps = {
  onPrev?: () => void;
  onNext?: () => void;
  showPrev?: boolean;
  showNext?: boolean;
  nextDisabled?: boolean;
  prevDisabled?: boolean;
  nextLabel?: string;
  prevLabel?: string;
  nextContent?: ReactNode;
  className?: string;
};

/**
 * Sticks to the bottom of the viewport only while its step section
 * is scrolling past — then leaves with the section (not fixed to the page).
 */
export default function BookingStepNav({
  onPrev,
  onNext,
  showPrev = true,
  showNext = true,
  nextDisabled = false,
  prevDisabled = false,
  nextLabel,
  prevLabel,
  nextContent,
  className = "",
}: BookingStepNavProps) {
  const { t } = useTranslation("booking");

  if (!showPrev && !showNext) return null;

  return (
    <div
      className={`sticky bottom-3 z-30 mt-8 pb-safe sm:bottom-4 ${className}`}
      data-tour="booking-step-nav"
    >
      <div className="hh-glass flex items-center justify-between gap-3 rounded-3xl p-2.5 sm:p-3">
        {showPrev ? (
          <button
            type="button"
            onClick={onPrev}
            disabled={prevDisabled || !onPrev}
            className="inline-flex min-h-12 min-w-[7.5rem] shrink-0 items-center justify-center gap-2 rounded-2xl border border-line bg-white px-5 text-sm font-semibold text-brand transition hover:border-sky hover:bg-sky-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky/30 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
            aria-label={prevLabel || t("step2.previous")}
          >
            <ArrowRight className="hh-forward size-4" aria-hidden />
            {prevLabel || t("step2.previous")}
          </button>
        ) : (
          <span className="min-w-[7.5rem]" aria-hidden />
        )}

        {showNext ? (
          <button
            type="button"
            onClick={onNext}
            disabled={nextDisabled || !onNext}
            className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-brand px-6 text-sm font-bold text-white shadow-cta transition hover:bg-brand-950 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky/40 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-line-strong disabled:shadow-none ${
              showPrev
                ? "min-w-[7.5rem] flex-1 sm:flex-none sm:min-w-[11rem]"
                : "w-full sm:ms-auto sm:w-auto sm:min-w-[12rem]"
            }`}
            aria-label={
              typeof nextLabel === "string" ? nextLabel : t("step2.next")
            }
          >
            {nextContent ?? (
              <>
                {nextLabel || t("step2.next")}
                <ArrowLeft className="hh-forward size-4" aria-hidden />
              </>
            )}
          </button>
        ) : null}
      </div>
    </div>
  );
}
