"use client";

import React, { useState } from "react";
import { ChevronDown } from "lucide-react";
import type { FaqTranslations } from "@/translations/faq";
import FaqAnswer from "@/components/ui/FaqAnswer";
import { getPlainTextFromHtml } from "@/lib/parse-cms-html";
import { cn } from "@/lib/utils";

interface FaqItemProps {
  question: string;
  answer: string;
  isOpen: boolean;
  onToggle: () => void;
  translations: FaqTranslations;
  index: number;
}

const FaqItem: React.FC<FaqItemProps> = ({
  question,
  answer,
  isOpen,
  onToggle,
  translations,
  index,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const shouldTruncate = getPlainTextFromHtml(answer).length > 200;
  const panelId = `faq-answer-${index}`;
  const buttonId = `faq-question-${index}`;

  return (
    <div
      className={cn(
        "overflow-hidden rounded-3xl border bg-white transition-all duration-300 reveal",
        isOpen ? "border-sky/40 shadow-card" : "border-line-soft shadow-xs hover:border-sky/30 hover:shadow-soft",
      )}
    >
      <h3>
        <button
          id={buttonId}
          type="button"
          className="flex min-h-14 w-full items-center gap-3 px-4 py-4 text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky sm:gap-4 sm:px-5"
          onClick={onToggle}
          aria-expanded={isOpen}
          aria-controls={panelId}
          aria-label={isOpen ? translations.collapseAnswer : translations.expandAnswer}
        >
          <span
            className={cn(
              "inline-flex size-9 shrink-0 items-center justify-center rounded-2xl text-sm font-bold",
              isOpen ? "bg-brand text-white" : "bg-sky-50 text-brand",
            )}
            aria-hidden
          >
            {String(index + 1).padStart(2, "0")}
          </span>
          <span className="min-w-0 flex-1 text-base font-semibold text-ink sm:text-lg">
            {question}
          </span>
          <span
            className={cn(
              "inline-flex size-9 shrink-0 items-center justify-center rounded-full transition-colors",
              isOpen ? "bg-brand text-white" : "bg-surface-subtle text-brand",
            )}
          >
            <ChevronDown
              className={cn("size-4 transition-transform duration-300", isOpen && "rotate-180")}
              aria-hidden
            />
          </span>
        </button>
      </h3>

      <div
        id={panelId}
        role="region"
        aria-labelledby={buttonId}
        hidden={!isOpen}
        className={cn("border-t border-line-soft px-4 pb-5 pt-4 sm:px-5", !isOpen && "hidden")}
      >
        <div className="ps-0 text-ink-soft leading-relaxed sm:ps-[3.25rem]">
          <FaqAnswer html={answer} clamp={shouldTruncate && !isExpanded} />
          {shouldTruncate && (
            <button
              type="button"
              onClick={() => setIsExpanded(!isExpanded)}
              className="mt-3 text-sm font-semibold text-sky-700 transition-colors hover:text-brand"
            >
              {isExpanded ? translations.readLess : translations.readMore}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default FaqItem;
