"use client";

import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Stethoscope } from "lucide-react";
import type { Category } from "@/types/booking";
import { categoryHrefFrom, getActiveServices } from "@/lib/slugs";
import { toSecureMediaUrl } from "@/lib/image-url";
import EmptyState from "@/components/Shared/EmptyState";

const CategoriesGrid = ({
  locale,
  categories,
  className = "",
}: {
  locale: string;
  categories: Category[];
  className?: string;
}) => {
  if (!categories.length) {
    return (
      <EmptyState
        icon={<Stethoscope />}
        title={locale === "ar" ? "لا توجد تخصصات متاحة." : "No categories available."}
      />
    );
  }

  return (
    <div className={`grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4 ${className}`}>
      {categories.map((category) => {
        const count = getActiveServices(category.services).length;
        return (
          <div className="reveal" key={category.id}>
            <Link
              href={categoryHrefFrom(locale, category)}
              data-gtm-event="category_click"
              data-gtm-location="categories_grid"
              data-gtm-label={category.name}
              className="group flex h-full flex-col items-center gap-3 rounded-3xl border border-line-soft bg-white p-4 text-center shadow-soft transition-all duration-300 ease-out-expo hover:-translate-y-1 hover:border-sky/40 hover:shadow-card-hover sm:gap-4 sm:p-6"
            >
              <span className="flex size-16 items-center justify-center overflow-hidden rounded-2xl bg-sky-50 ring-1 ring-sky-100 sm:size-20">
                <Image
                  src={
                    toSecureMediaUrl(category.icon?.[0]?.original) ||
                    toSecureMediaUrl(category.icon?.[0]?.thumbnail) ||
                    toSecureMediaUrl(category.image?.[0]?.thumbnail) ||
                    toSecureMediaUrl(category.image?.[0]?.original) ||
                    "/assets/images/doctorMale.webp"
                  }
                  alt=""
                  width={48}
                  height={48}
                  className="size-10 object-contain sm:size-12"
                  quality={70}
                />
              </span>
              <span className="flex min-w-0 flex-col items-center gap-2">
                <span className="text-sm font-bold leading-6 text-brand sm:text-base">
                  {category.name}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-1 text-caption font-semibold text-sky-700">
                  {count} {locale === "ar" ? "خدمة" : count === 1 ? "service" : "services"}
                </span>
              </span>
              <span className="mt-auto inline-flex items-center gap-1 text-caption font-semibold text-brand opacity-0 transition-opacity group-hover:opacity-100 max-sm:hidden">
                {locale === "ar" ? "عرض الخدمات" : "View services"}
                <ArrowLeft className="hh-forward size-3.5" aria-hidden />
              </span>
            </Link>
          </div>
        );
      })}
    </div>
  );
};

export default CategoriesGrid;
