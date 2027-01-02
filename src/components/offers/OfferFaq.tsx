"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import type { OfferFaq } from "@/types/offers";
import { cn } from "@/lib/utils";
import FaqAnswer from "@/components/ui/FaqAnswer";

type OfferFaqAccordionProps = {
  faqs: OfferFaq[];
  title: string;
};

export default function OfferFaqAccordion({
  faqs,
  title,
}: OfferFaqAccordionProps) {
  const [openId, setOpenId] = useState<number | null>(faqs[0]?.id ?? null);
  if (!faqs.length) return null;

  return (
    <section>
      <h2 className="mb-4 text-heading-sm font-bold text-brand">{title}</h2>
      <div className="space-y-2.5">
        {faqs.map((faq) => {
          const open = openId === faq.id;
          const panelId = `offer-faq-${faq.id}`;
          const buttonId = `${panelId}-button`;
          return (
            <div
              key={faq.id}
              className={cn(
                "rounded-2xl border bg-white transition-colors",
                open ? "border-sky/40 shadow-soft" : "border-line-soft",
              )}
            >
              <h3>
                <button
                  id={buttonId}
                  type="button"
                  aria-expanded={open}
                  aria-controls={panelId}
                  className="flex min-h-14 w-full items-center justify-between gap-3 rounded-2xl px-4 py-3.5 text-start text-sm font-semibold text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky sm:gap-4 sm:px-5 sm:text-base"
                  onClick={() => setOpenId(open ? null : faq.id)}
                >
                  {faq.question}
                  <ChevronDown
                    aria-hidden
                    className={cn(
                      "size-5 shrink-0 text-sky transition-transform duration-300",
                      open && "rotate-180",
                    )}
                  />
                </button>
              </h3>
              <div
                id={panelId}
                role="region"
                aria-labelledby={buttonId}
                hidden={!open}
                className={cn("px-4 pb-4 text-sm leading-7 text-ink-soft sm:px-5", !open && "hidden")}
              >
                {open ? <FaqAnswer html={faq.answer} className="text-sm" /> : null}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
