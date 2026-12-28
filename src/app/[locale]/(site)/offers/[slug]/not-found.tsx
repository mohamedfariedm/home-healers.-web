import Link from "next/link";
import { headers } from "next/headers";
import { decodeHeaderPath, localeFromHeaderPath } from "@/lib/seo/header-path";

export default async function OfferNotFound() {
  const headerList = await headers();
  const pathname = decodeHeaderPath(headerList.get("x-hh-pathname") || "/");
  const locale = localeFromHeaderPath(pathname);
  const prefix = locale === "ar" ? "" : "/en";
  const copy =
    locale === "en"
      ? {
          title: "This offer is no longer available",
          body: "The offer you are looking for has ended or is not currently published.",
          back: "Back to offers",
        }
      : {
          title: "هذا العرض لم يعد متاحاً",
          body: "العرض الذي تبحث عنه انتهى أو لم يعد منشوراً.",
          back: "العودة إلى العروض",
        };

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-2xl flex-col items-center justify-center px-4 py-20 text-center">
      <h1 className="mb-4 text-3xl font-bold text-brand">{copy.title}</h1>
      <p className="mb-8 text-ink-soft">{copy.body}</p>
      <Link
        href={`${prefix}/offers`}
        className="inline-flex h-12 items-center rounded-2xl bg-brand shadow-cta transition hover:bg-brand-950 px-6 font-semibold text-white"
      >
        {copy.back}
      </Link>
    </div>
  );
}
