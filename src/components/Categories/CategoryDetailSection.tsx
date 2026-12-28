"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { isRichTextEmpty, localePath } from "@/lib/offers";
import { getPlainTextFromHtml, parseCmsHtml } from "@/lib/parse-cms-html";
import { getLocalizedValue } from "@/lib/seo";
import { toSecureMediaUrl } from "@/lib/image-url";
import {
  getActiveServices,
  getCategorySlug,
  getServiceSlug,
  serviceHref,
} from "@/lib/slugs";
import type { Category, Service } from "@/types/booking";
import { SectionHeader } from "@/components/Shared/Section";
import EmptyState from "@/components/Shared/EmptyState";
import { Stethoscope } from "lucide-react";

const getLocalized = (value: unknown, loc: string) => {
  if (typeof value === "string") return value;
  if (typeof value === "object" && value !== null && loc in value) {
    return (value as Record<string, string>)[loc];
  }
  if (typeof value === "object" && value !== null && "ar" in value) {
    return (value as Record<string, string>).ar;
  }
  return "";
};

const media = (...urls: Array<string | undefined>) => {
  for (const url of urls) {
    const secure = toSecureMediaUrl(url);
    if (secure) return secure;
  }
  return "/assets/images/homehellers/Injury.svg";
};

const CategoryDetailSection = ({
  locale,
  category,
}: {
  locale: string;
  category: Category;
}) => {
  const isRTL = locale === "ar";
  const categorySlug = getCategorySlug(category, locale);
  const services: Service[] = getActiveServices(category.services);
  const description = getLocalizedValue(category.description, locale);
  const hasDescription = !isRichTextEmpty(description);
  const image = media(
    category.image?.[0]?.original,
    category.icon?.[0]?.original,
  );
  const bookingHref = `${localePath(locale, "/booking")}?categoryId=${category.id}`;

  return (
    <div className="section-shell flex flex-col gap-8 py-8 sm:gap-10 sm:py-12">
      <div className="flex flex-col gap-5 rounded-4xl border border-line-soft bg-white p-5 shadow-card sm:flex-row sm:items-center sm:justify-between sm:p-7 reveal">
        <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:items-center sm:text-start">
          <span className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-3xl bg-sky-50 ring-1 ring-sky-100">
            <img src={image} alt={category.name || ""} className="h-full w-full object-cover" />
          </span>
          <div>
            <h2 className="text-heading font-bold text-brand">{category.name}</h2>
            <p className="mt-1 text-sm font-semibold text-sky-700">
              {services.length}{" "}
              {isRTL
                ? services.length === 1
                  ? "خدمة في هذا التخصص"
                  : "خدمات في هذا التخصص"
                : services.length === 1
                  ? "service in this specialty"
                  : "services in this specialty"}
            </p>
          </div>
        </div>
        <Link
          href={bookingHref}
          data-gtm-event="booking_click"
          data-gtm-location="category_detail"
          data-gtm-label={category.name}
          className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-brand px-6 font-semibold text-white shadow-cta transition hover:bg-brand-950 active:scale-[0.98] sm:w-auto"
        >
          {isRTL ? "احجز جلستك العلاجية الان" : "Book Your Therapy Session Now"}
          <ArrowLeft className="hh-forward size-4" aria-hidden />
        </Link>
      </div>

      {hasDescription ? (
        <div className="rounded-4xl border border-line-soft bg-white p-5 shadow-soft sm:p-8 reveal">
          <div className="offer-prose category-prose max-w-none text-pretty text-ink-soft">
            {parseCmsHtml(description, { keepHeadings: true })}
          </div>
        </div>
      ) : null}

      {services.length > 0 ? (
        <section>
          <SectionHeader
            align="start"
            eyebrow={isRTL ? "خدمات التخصص" : "Specialty services"}
            title={isRTL ? "اختر الخدمة المناسبة" : "Choose the right service"}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {services.map((service) => {
              const serviceName = getLocalized(service.name, locale) || service.name;
              const href = serviceHref(
                locale,
                categorySlug,
                getServiceSlug(service, locale),
              );
              const excerpt = service.description
                ? getPlainTextFromHtml(service.description).slice(0, 140)
                : "";
              const thumb = media(
                service.image?.[0]?.thumbnail,
                service.image?.[0]?.original,
                service.icon?.[0]?.original,
              );

              return (
                <Link
                  key={service.id}
                  href={href}
                  className="group flex h-full flex-col overflow-hidden rounded-3xl border border-line-soft bg-white shadow-soft transition-all duration-300 ease-out-expo hover:-translate-y-1 hover:border-sky/40 hover:shadow-card-hover reveal"
                >
                  <span className="relative block aspect-[16/9] overflow-hidden bg-sky-50">
                    <img
                      src={thumb}
                      alt=""
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                    />
                  </span>
                  <span className="flex flex-1 flex-col p-4 sm:p-5">
                    <span className="text-base font-bold leading-7 text-brand sm:text-lg">
                      {serviceName}
                    </span>
                    {excerpt ? (
                      <span className="mt-2 line-clamp-3 text-sm leading-6 text-ink-soft">
                        {excerpt}
                      </span>
                    ) : null}
                    <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-semibold text-brand">
                      {isRTL ? "عرض تفاصيل الخدمة" : "View service details"}
                      <ArrowLeft className="hh-forward size-4" aria-hidden />
                    </span>
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      ) : (
        <EmptyState
          icon={<Stethoscope />}
          title={
            isRTL
              ? "لا توجد خدمات في هذا التخصص حالياً."
              : "No services in this specialty yet."
          }
        />
      )}
    </div>
  );
};

export default CategoryDetailSection;
