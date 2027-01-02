"use client";

import React, { useState, useMemo } from "react";
import { AlertCircle, HelpCircle, Search } from "lucide-react";
import type { FaqItem as FaqItemType, FaqSectionData, ContactInfo } from "@/types/faq";
import { faqTranslations, type FaqTranslations } from "@/translations/faq";
import { formatFaqData, parseSubtitle } from "@/utils/faq-helpers";
import { getPlainTextFromHtml } from "@/lib/parse-cms-html";
import { SectionHeader } from "@/components/Shared/Section";
import EmptyState from "@/components/Shared/EmptyState";
import FaqItem from "./faq-item";
import ContactCard from "./contact-card";
import { formatWhatsAppNumber, WHATSAPP_DEFAULT_MESSAGE } from "@/lib/whatsapp";

interface FaqSectionProps {
  data?: FaqSectionData;
  locale: string;
  faqsData: FaqItemType[];
  contactInfo?: ContactInfo;
  showSearch?: boolean;
  maxItems?: number;
  settings?: any;
}

const FaqSection: React.FC<FaqSectionProps> = ({
  data,
  locale = "ar",
  faqsData = [],
  contactInfo,
  showSearch = false,
  maxItems,
  settings,
}) => {
  const [openIndex, setOpenIndex] = useState<number>(0);
  const [searchTerm, setSearchTerm] = useState("");
  const [isLoading] = useState(false);

  const translations: FaqTranslations = faqTranslations[locale as keyof typeof faqTranslations] || faqTranslations.ar;
  const isRTL = locale === "ar";

  const settingsData = settings?.data?.[0]?.setting;
  const businessInfo = settingsData?.business_info || {};

  const whatsappNumber =
    businessInfo.whatsapp || businessInfo.contact || "0118289771";

  const dynamicContactInfo: ContactInfo = useMemo(() => {
    if (settings) {
      return {
        phone: formatWhatsAppNumber(whatsappNumber),
        whatsappMessage: {
          ar: WHATSAPP_DEFAULT_MESSAGE,
          en: WHATSAPP_DEFAULT_MESSAGE,
        },
        image: contactInfo?.image,
      };
    }
    return contactInfo || {
      phone: "966551172232",
      whatsappMessage: {
        ar: WHATSAPP_DEFAULT_MESSAGE,
        en: WHATSAPP_DEFAULT_MESSAGE,
      },
    };
  }, [settings, whatsappNumber, contactInfo]);

  const formattedFaqs = useMemo(() => {
    const formatted = formatFaqData(faqsData, locale);

    let filtered = formatted;
    if (searchTerm.trim()) {
      filtered = formatted.filter(
        (faq) =>
          faq.question.toLowerCase().includes(searchTerm.toLowerCase()) ||
          getPlainTextFromHtml(faq.answer)
            .toLowerCase()
            .includes(searchTerm.toLowerCase()),
      );
    }

    if (maxItems && maxItems > 0) {
      filtered = filtered.slice(0, maxItems);
    }

    return filtered;
  }, [faqsData, locale, searchTerm, maxItems]);

  const subtitle = data?.Posts?.[0]?.title || translations.defaultSubtitle;
  const subtitleParts = parseSubtitle(subtitle);

  const handleToggle = (index: number) => {
    setOpenIndex(index === openIndex ? -1 : index);
  };

  const handleSearch = (term: string) => {
    setSearchTerm(term);
    setOpenIndex(-1);
  };

  if (isLoading) {
    return (
      <div className="section-shell section-y text-center">
        <div className="text-body text-ink-soft">{translations.loading}</div>
      </div>
    );
  }

  if (!Array.isArray(faqsData)) {
    return (
      <div className="section-shell section-y">
        <EmptyState
          tone="danger"
          icon={<AlertCircle />}
          title={translations.error}
        />
      </div>
    );
  }

  return (
    <section className="section-y bg-ice-gradient">
      <div className="section-shell">
        <SectionHeader
          eyebrow={data?.title || translations.sectionTitle}
          title={
            <>
              {subtitleParts.before && <span>{subtitleParts.before} </span>}
              {subtitleParts.highlight && (
                <span className="text-sky-700">{subtitleParts.highlight}</span>
              )}
              {subtitleParts.after && <span> {subtitleParts.after}</span>}
            </>
          }
          description={data?.Posts?.[0]?.description || undefined}
        />

        {showSearch && (
          <div className="mx-auto mb-8 w-full max-w-2xl reveal">
            <div className="relative">
              <Search className="pointer-events-none absolute start-4 top-1/2 size-5 -translate-y-1/2 text-sky-700" />
              <input
                type="search"
                placeholder={`${translations.sectionTitle}...`}
                value={searchTerm}
                onChange={(e) => handleSearch(e.target.value)}
                className="min-h-12 w-full rounded-2xl border border-line bg-white pe-4 ps-12 text-body text-ink shadow-xs outline-none transition focus:border-sky focus:ring-4 focus:ring-sky/20"
                dir={isRTL ? "rtl" : "ltr"}
              />
            </div>
          </div>
        )}

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(16rem,22rem)] lg:gap-8">
          <div className="order-2 min-w-0 lg:order-1">
            {formattedFaqs.length === 0 ? (
              <EmptyState
                icon={<HelpCircle />}
                title={searchTerm ? `No results found for "${searchTerm}"` : translations.noQuestions}
                actions={
                  searchTerm ? (
                    <button
                      type="button"
                      onClick={() => handleSearch("")}
                      className="inline-flex min-h-11 items-center justify-center rounded-2xl bg-brand px-5 text-sm font-semibold text-white shadow-cta transition hover:bg-brand-950"
                    >
                      Clear search
                    </button>
                  ) : undefined
                }
              />
            ) : (
              <div className="flex flex-col gap-3">
                {formattedFaqs.map((item, index) => (
                  <FaqItem
                    key={item.id || index}
                    question={item.question}
                    answer={item.answer}
                    isOpen={index === openIndex}
                    onToggle={() => handleToggle(index)}
                    translations={translations}
                    index={index}
                  />
                ))}
              </div>
            )}
          </div>

          <div className="order-1 lg:order-2 lg:sticky lg:top-28">
            <ContactCard
              translations={translations}
              locale={locale}
              contactInfo={dynamicContactInfo}
            />
          </div>
        </div>
      </div>
    </section>
  );
};

export default FaqSection;
