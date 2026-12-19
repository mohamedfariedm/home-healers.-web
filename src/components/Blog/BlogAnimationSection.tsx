"use client";

import React, { useMemo, useState } from "react";
import { ArrowLeft, ChevronLeft, ChevronRight, Newspaper } from "lucide-react";
import Link from "next/link";
import { getLocalizedImageUrl } from "@/lib/image-url";
import {
  blogLinkAnchorProps,
  blogLinkHref,
  formatApiDate,
  getNewsTitle,
} from "@/lib/slugs";
import EmptyState from "@/components/Shared/EmptyState";
import { cn } from "@/lib/utils";

const ITEMS_PER_PAGE = 9;

type BlogAnimationSectionProps = {
  locale: string;
  data: any[];
};

const BlogAnimationSection = ({
  locale,
  data = [],
}: BlogAnimationSectionProps) => {
  const isRTL = locale === "ar";
  const [activePage, setActivePage] = useState(1);

  const totalPages = useMemo(
    () => Math.max(1, Math.ceil((data?.length || 0) / ITEMS_PER_PAGE)),
    [data],
  );
  const startIndex = (activePage - 1) * ITEMS_PER_PAGE;
  const currentCards = useMemo(
    () => data?.slice(startIndex, startIndex + ITEMS_PER_PAGE) || [],
    [data, startIndex],
  );

  const goTo = (page: number) => {
    setActivePage(page);
    document.getElementById("blog-grid")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const formatDate = (dateString: string) => formatApiDate(dateString, locale);
  const formatPage = (page: number) =>
    page.toLocaleString(isRTL ? "ar-EG" : "en-US");

  const truncateDescription = (html: string, maxLength = 120) => {
    if (!html) return "";
    const text = html
      .replace(/<[^>]+>/g, "")
      .replace(/\s+/g, " ")
      .trim();
    return text.length > maxLength ? text.slice(0, maxLength) + "…" : text;
  };

  const t = {
    prev: isRTL ? "الصفحة السابقة" : "Previous Page",
    next: isRTL ? "الصفحة التالية" : "Next Page",
    read: isRTL ? "اقرأ المقال" : "Read article",
    empty: isRTL ? "لا توجد مقالات حالياً." : "No articles available yet.",
  };

  if (!data || data.length === 0) {
    return (
      <div className="section-shell py-12">
        <EmptyState icon={<Newspaper />} title={t.empty} />
      </div>
    );
  }

  return (
    <div id="blog-grid" className="section-shell scroll-mt-28 py-8 sm:py-12">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
        {currentCards.map((card: any) => {
          const href = blogLinkHref(locale, card);
          const title = getNewsTitle(card, locale);
          const img =
            getLocalizedImageUrl(card?.image, locale) ||
            "/assets/images/placeholder.jpg";
          return (
            <Link
              {...blogLinkAnchorProps(href)}
              key={`${card.id ?? "blog"}-${href}`}
              className="group block h-full overflow-hidden rounded-3xl border border-line-soft bg-white shadow-soft transition-all duration-300 ease-out-expo hover:-translate-y-1 hover:border-sky/40 hover:shadow-card-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-sky reveal"
            >
              <span className="flex h-full flex-col">
                <span className="relative block aspect-[4/3] overflow-hidden bg-sky-50">
                  <img
                    src={img}
                    alt=""
                    className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-[1.04]"
                  />
                </span>
                <span className="flex flex-1 flex-col gap-2 p-4 sm:p-5">
                  <span className="text-caption font-semibold text-sky-700">
                    {formatDate(card?.date)}
                  </span>
                  <span className="line-clamp-2 text-base font-bold leading-7 text-brand sm:text-lg">
                    {title}
                  </span>
                  <span className="line-clamp-3 text-sm leading-6 text-ink-soft">
                    {truncateDescription(card?.description)}
                  </span>
                  <span className="mt-auto inline-flex items-center gap-1.5 pt-3 text-sm font-semibold text-brand">
                    {t.read}
                    <ArrowLeft className="hh-forward size-4" aria-hidden />
                  </span>
                </span>
              </span>
            </Link>
          );
        })}
      </div>

      {totalPages > 1 && (
        <nav className="mt-8 flex items-center justify-center gap-2" aria-label={isRTL ? "ترقيم المقالات" : "Article pages"}>
          <button
            type="button"
            onClick={() => goTo(Math.max(1, activePage - 1))}
            disabled={activePage === 1}
            aria-label={t.prev}
            className="inline-flex size-11 items-center justify-center rounded-full border border-line bg-white text-brand transition hover:border-brand disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isRTL ? <ChevronRight className="size-5" /> : <ChevronLeft className="size-5" />}
          </button>

          {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => {
            const isActive = page === activePage;
            const withinWindow =
              page === 1 ||
              page === totalPages ||
              (page >= activePage - 1 && page <= activePage + 1);
            const showEllipsisBefore = page === activePage - 2 && activePage > 3;
            const showEllipsisAfter = page === activePage + 2 && activePage < totalPages - 2;

            if (withinWindow) {
              return (
                <button
                  key={page}
                  type="button"
                  onClick={() => goTo(page)}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "inline-flex size-11 items-center justify-center rounded-full text-sm font-semibold transition",
                    isActive
                      ? "bg-brand text-white shadow-cta"
                      : "border border-line bg-white text-brand hover:border-brand",
                  )}
                >
                  {formatPage(page)}
                </button>
              );
            }
            if (showEllipsisBefore || showEllipsisAfter) {
              return (
                <span key={`ellipsis-${page}`} className="px-1 text-ink-muted">
                  …
                </span>
              );
            }
            return null;
          })}

          <button
            type="button"
            onClick={() => goTo(Math.min(totalPages, activePage + 1))}
            disabled={activePage === totalPages}
            aria-label={t.next}
            className="inline-flex size-11 items-center justify-center rounded-full border border-line bg-white text-brand transition hover:border-brand disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isRTL ? <ChevronLeft className="size-5" /> : <ChevronRight className="size-5" />}
          </button>
        </nav>
      )}
    </div>
  );
};

export default BlogAnimationSection;
