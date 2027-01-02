"use client";

import { useMemo } from "react";
import { ArrowLeft, Stethoscope } from "lucide-react";
import Link from "next/link";
import { parseCmsHtml } from "@/lib/parse-cms-html";
import { localePath } from "@/lib/offers";
import { toSecureMediaUrl } from "@/lib/image-url";
import {
  getActiveServices,
  getCategorySlug,
  getServiceSlug,
  serviceHref,
} from "@/lib/slugs";
import type { Category, Service } from "@/types/booking";
import EmptyState from "@/components/Shared/EmptyState";
import { cn } from "@/lib/utils";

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

const CategoryServicesSection = ({
  locale,
  category,
  activeServiceSlug,
}: {
  locale: string;
  category: Category;
  activeServiceSlug?: string;
}) => {
  const isRTL = locale === "ar";
  const categorySlug = getCategorySlug(category, locale);
  const services: Service[] = getActiveServices(category.services);

  const activeIndex = useMemo(() => {
    if (!services.length) return 0;
    if (!activeServiceSlug) return 0;
    const decoded = decodeURIComponent(activeServiceSlug);
    const found = services.findIndex(
      (service) => getServiceSlug(service, locale) === decoded,
    );
    return found !== -1 ? found : 0;
  }, [services, activeServiceSlug, locale]);

  const activeService = services[activeIndex] || ({} as Service);
  const serviceTitle =
    getLocalized(activeService.name, locale) ||
    (locale === "ar" ? "خدمة غير متوفرة" : "Service unavailable");
  const heroImage = media(
    activeService.image?.[0]?.original,
    activeService.image?.[0]?.thumbnail,
    category.image?.[0]?.original,
  );

  const bookingHref = `${localePath(locale, "/booking")}?categoryId=${category.id}${
    activeService?.id ? `&serviceId=${activeService.id}` : ""
  }`;

  if (!services.length) {
    return (
      <div className="section-shell py-10">
        <EmptyState
          icon={<Stethoscope />}
          title={
            isRTL
              ? "لا توجد خدمات في هذا التخصص حالياً."
              : "No services in this category yet."
          }
        />
      </div>
    );
  }

  return (
    <div className="section-shell py-6 sm:py-10">
      <div className="mb-5 flex gap-2 overflow-x-auto pb-1 scrollbar-none lg:hidden">
        {services.map((service, idx) => {
          const isActive = idx === activeIndex;
          const serviceName = getLocalized(service.name, locale);
          return (
            <Link
              key={service.id}
              href={serviceHref(locale, categorySlug, getServiceSlug(service, locale))}
              className={cn(
                "inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 text-sm font-semibold transition",
                isActive
                  ? "border-brand bg-brand text-white shadow-cta"
                  : "border-line bg-white text-brand hover:border-sky",
              )}
            >
              {serviceName}
            </Link>
          );
        })}
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(16rem,20rem)_minmax(0,1fr)] lg:gap-8">
        <aside className="hidden lg:block lg:sticky lg:top-28">
          <div className="rounded-4xl border border-line-soft bg-white p-4 shadow-card">
            <p className="mb-3 px-2 text-sm font-semibold text-ink-soft">
              {services.length}{" "}
              {isRTL ? "خدمة في هذا التخصص" : "services in this category"}
            </p>
            <div className="flex max-h-[70vh] flex-col gap-2 overflow-y-auto pe-1">
              {services.map((service, idx) => {
                const isActive = idx === activeIndex;
                const serviceName = getLocalized(service.name, locale);
                return (
                  <Link
                    key={service.id}
                    href={serviceHref(
                      locale,
                      categorySlug,
                      getServiceSlug(service, locale),
                    )}
                    className={cn(
                      "flex items-center gap-3 rounded-2xl border px-3 py-2.5 text-start transition",
                      isActive
                        ? "border-brand bg-brand text-white shadow-cta"
                        : "border-transparent bg-surface-subtle text-brand hover:border-sky/40 hover:bg-sky-50",
                    )}
                  >
                    <img
                      src={media(
                        service.icon?.[0]?.original,
                        service.image?.[0]?.thumbnail,
                      )}
                      alt=""
                      className="size-10 shrink-0 rounded-xl object-cover"
                    />
                    <span className="text-sm font-semibold leading-5">{serviceName}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </aside>

        <article className="min-w-0 overflow-hidden rounded-4xl border border-line-soft bg-white shadow-card reveal">
          <div className="relative aspect-[16/9] bg-sky-50 sm:aspect-[2/1]">
            <img
              src={heroImage}
              alt={serviceTitle}
              className="h-full w-full object-cover"
            />
          </div>
          <div className="flex flex-col gap-5 p-5 sm:p-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="hh-eyebrow">{category.name}</p>
                <h2 className="mt-3 text-heading font-bold text-brand">{serviceTitle}</h2>
              </div>
              <Link
                href={bookingHref}
                data-gtm-event="booking_click"
                data-gtm-location="category_services"
                data-gtm-label={activeService?.name || category.name}
                className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-2xl bg-brand px-5 font-semibold text-white shadow-cta transition hover:bg-brand-950 active:scale-[0.98]"
              >
                {isRTL ? "احجز جلستك العلاجية الان" : "Book Your Therapy Session Now"}
                <ArrowLeft className="hh-forward size-4" aria-hidden />
              </Link>
            </div>
            <div className="offer-prose category-prose max-w-none text-pretty text-ink-soft">
              {activeService.description
                ? parseCmsHtml(activeService.description)
                : isRTL
                  ? "وصف الخدمة غير متوفر حالياً."
                  : "Service description is not available."}
            </div>
          </div>
        </article>
      </div>
    </div>
  );
};

export default CategoryServicesSection;
