"use client";
import Image from "next/image";

import { useMemo } from "react";
import { Star } from "lucide-react";
import { SectionHeader } from "@/components/Shared/Section";

type ClientReview = {
  id: number;
  name: string;
  text: string;
  image: null | Array<{ thumbnail: string; original: string; id: number }>;
  position?: { en?: string; ar?: string };
  rate?: number;
  title?: string;
  created_at?: string;
  updated_at?: string;
};

export default function ClientReviewsSection({
  locale,
  reviews,
}: {
  locale: string;
  reviews: ClientReview[];
}) {
  const isRTL = locale === "ar";

  const visibleReviews = useMemo(() => {
    return (reviews || []).filter((r) => !!r?.text);
  }, [reviews]);

  if (!visibleReviews || visibleReviews.length === 0) {
    return null;
  }

  const clampToFive = (n?: number) => {
    if (typeof n !== "number" || isNaN(n)) return 0;
    if (n < 0) return 0;
    if (n > 5) return 5;
    return Math.round(n);
  };

  // Split reviews across columns for a masonry-like layout
  const columnCount = 3; // will collapse responsively with CSS
  const columns: ClientReview[][] = Array.from({ length: columnCount }, () => []);
  visibleReviews.forEach((r, i) => {
    columns[i % columnCount].push(r);
  });

  const getAvatarUrl = (review: ClientReview) =>
    review.image?.[0]?.original || review.image?.[0]?.thumbnail || null;

  const getInitials = (name?: string) =>
    (name || (isRTL ? "عميل" : "Client"))
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0))
      .join("");

  return (
    <section className="section-shell section-y relative z-[5]" dir={isRTL ? "rtl" : "ltr"}>
      <SectionHeader
        eyebrow={isRTL ? "آراء عملائنا" : "Testimonials"}
        title={isRTL ? "تجارب حقيقية من عملائنا" : "What our clients say"}
        description={
          isRTL
            ? "تجارب حقيقية لخدمات Home Healers المنزلية"
            : "Real experiences with Home Healers home care services"
        }
      />

      {/* Vertical auto-scrolling masonry-like grid */}
      <div className="relative w-full">
        <div className="h-[440px] overflow-hidden [mask-image:linear-gradient(to_bottom,transparent,black_12%,black_88%,transparent)] md:h-[520px]">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 items-start">
            {columns.map((col, colIdx) => {
              // Duplicate column content to enable infinite marquee effect
              const looped = [...col, ...col];
              // Slightly different speeds per column for a natural feel
              const speedClass =
                colIdx === 0 ? "animate-scroll-slow" : colIdx === 1 ? "animate-scroll-med" : "animate-scroll-fast";
              return (
                <div key={colIdx} className="relative column-marquee">
                  <div className={`flex flex-col gap-6 marquee-track ${speedClass}`}>
                    {looped.map((review, i) => {
                      const rating = clampToFive(review.rate);
                      const avatarUrl = getAvatarUrl(review);
                      const role = review.position?.[isRTL ? "ar" : "en"] || (isRTL ? "عميل" : "Client");

                      return (
                        <article
                          key={`${review.id}-${i}`}
                          className="w-full rounded-3xl border border-line-soft bg-white p-5 shadow-card transition-shadow duration-300 hover:shadow-card-hover md:p-6"
                        >
                          <div className="mb-4 flex items-center gap-3">
                            {avatarUrl ? (
                              <Image
                                src={avatarUrl}
                                alt={review.name}
                                width={48}
                                height={48}
                                sizes="48px"
                                className="size-11 rounded-full object-cover ring-2 ring-brand-100 md:size-12"
                              />
                            ) : (
                              <span
                                aria-hidden
                                className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-50 text-body-sm font-bold text-brand ring-2 ring-brand-100 md:size-12"
                              >
                                {getInitials(review.name)}
                              </span>
                            )}
                            <div className="min-w-0">
                              <p className="truncate text-body-sm font-semibold text-ink md:text-body">
                                {review.name}
                              </p>
                              <p className="truncate text-caption text-ink-muted md:text-body-sm">
                                {review.title || role}
                              </p>
                            </div>
                          </div>

                          {rating > 0 && (
                            <div className="flex items-center gap-1.5 mb-3" dir="ltr">
                              {[1, 2, 3, 4, 5].map((s) => (
                                <Star
                                  key={s}
                                  className={`w-4 h-4 ${
                                    s <= rating ? "text-amber-400 fill-amber-400" : "text-line-strong"
                                  }`}
                                />
                              ))}
                            </div>
                          )}

                          <p className="text-body-sm text-ink-soft">
                            {review.text}
                          </p>
                        </article>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Local styles for marquee animation */}
      <style jsx>{`
        @keyframes scroll-up {
          0% { transform: translateY(0); }
          100% { transform: translateY(-50%); }
        }
        /* Faster speeds */
        .animate-scroll-slow {
          animation: scroll-up 46s linear infinite;
        }
        .animate-scroll-med {
          animation: scroll-up 38s linear infinite;
        }
        .animate-scroll-fast {
          animation: scroll-up 32s linear infinite;
        }
        /* Pause on hover anywhere inside the column */
        .column-marquee:hover .marquee-track {
          animation-play-state: paused;
        }
      `}</style>
    </section>
  );
}

