"use client";

import Link from "next/link";
import { SearchX } from "lucide-react";
import { useParams } from "next/navigation";
import EmptyState from "@/components/Shared/EmptyState";

export default function CategoryServiceNotFound() {
  const params = useParams();
  const locale = (params?.locale as string) || "ar";
  const prefix = locale === "ar" ? "" : "/en";
  const copy =
    locale === "en"
      ? {
          title: "Service not found",
          body: "This service is not available in this specialty, or is no longer published.",
          back: "Back to specialties",
        }
      : {
          title: "الخدمة غير موجودة",
          body: "هذه الخدمة غير متاحة في هذا التخصص أو لم تعد منشورة.",
          back: "العودة إلى التخصصات",
        };

  return (
    <div className="flex min-h-[70vh] items-center bg-ice-gradient px-4 py-16">
      <EmptyState
        as="h1"
        icon={<SearchX />}
        title={copy.title}
        description={copy.body}
        actions={
          <Link
            href={`${prefix}/categories`}
            className="inline-flex min-h-12 items-center rounded-2xl bg-brand px-6 font-semibold text-white shadow-cta transition hover:bg-brand-950"
          >
            {copy.back}
          </Link>
        }
      />
    </div>
  );
}
