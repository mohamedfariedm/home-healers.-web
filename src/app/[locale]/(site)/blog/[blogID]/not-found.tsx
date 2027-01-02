import Link from "next/link";
import { headers } from "next/headers";
import { SearchX } from "lucide-react";
import EmptyState from "@/components/Shared/EmptyState";
import { decodeHeaderPath, localeFromHeaderPath } from "@/lib/seo/header-path";

export default async function BlogNotFound() {
  const headerList = await headers();
  const pathname = decodeHeaderPath(headerList.get("x-hh-pathname") || "/");
  const locale = localeFromHeaderPath(pathname);
  const prefix = locale === "ar" ? "" : "/en";
  const copy =
    locale === "en"
      ? {
          title: "Article not found",
          body: "This article is not available or has been moved.",
          back: "Back to articles",
        }
      : {
          title: "المقال غير موجود",
          body: "هذا المقال غير متاح أو تم نقله.",
          back: "العودة إلى المقالات",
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
            href={`${prefix}/blog`}
            className="inline-flex min-h-12 items-center rounded-2xl bg-brand px-6 font-semibold text-white shadow-cta transition hover:bg-brand-950"
          >
            {copy.back}
          </Link>
        }
      />
    </div>
  );
}
