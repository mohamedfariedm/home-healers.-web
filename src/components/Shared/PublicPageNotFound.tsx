import Link from "next/link";
import { headers } from "next/headers";
import { Home, ArrowRight, SearchX } from "lucide-react";
import { withLocale } from "@/lib/i18n/config";
import { decodeHeaderPath, localeFromHeaderPath } from "@/lib/seo/header-path";
import { HistoryBackButton } from "@/components/Shared/HistoryBackButton";

export async function PublicPageNotFound() {
  const headerList = await headers();
  const pathname = decodeHeaderPath(headerList.get("x-hh-pathname") || "/");
  const locale = localeFromHeaderPath(pathname);

  const content = {
    en: {
      title: "Page Not Found",
      description: "Oops! The page you're looking for doesn't exist or has been moved.",
      backHome: "Back to Home",
      goBack: "Go Back",
    },
    ar: {
      title: "الصفحة غير موجودة",
      description: "عذراً! الصفحة التي تبحث عنها غير موجودة أو تم نقلها.",
      backHome: "العودة للرئيسية",
      goBack: "الرجوع",
    },
  };

  const t = content[locale];

  return (
    <div className="relative flex min-h-[80vh] items-center justify-center overflow-hidden bg-ice-gradient px-4 py-16 sm:py-24">
      <div aria-hidden className="pointer-events-none absolute -top-24 start-[-10%] size-[28rem] rounded-full bg-sky/20 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -bottom-32 end-[-10%] size-[28rem] rounded-full bg-brand/10 blur-3xl" />

      <div className="relative z-10 w-full max-w-xl rounded-4xl border border-line-soft bg-white/90 px-6 py-10 text-center shadow-card backdrop-blur animate-fade-up sm:px-12 sm:py-14">
        <div className="relative mx-auto inline-flex items-center justify-center">
          <span aria-hidden className="select-none text-[96px] font-extrabold leading-none text-brand/10 sm:text-[140px]">
            404
          </span>
          <span
            aria-hidden
            className="absolute inset-0 m-auto inline-flex size-16 items-center justify-center rounded-3xl bg-brand-gradient text-white shadow-cta animate-float sm:size-20"
          >
            <SearchX className="size-8 sm:size-10" />
          </span>
        </div>

        <h1 className="mt-6 text-balance text-heading font-bold text-brand sm:text-heading-lg">{t.title}</h1>
        <p className="mx-auto mt-3 max-w-md text-pretty text-body text-ink-soft">{t.description}</p>

        <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row">
          <Link
            href={withLocale(locale, "/")}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-brand px-7 font-semibold text-white shadow-cta transition hover:bg-brand-950 active:scale-[0.98]"
          >
            <Home className="size-4" aria-hidden />
            <span>{t.backHome}</span>
          </Link>
          <HistoryBackButton
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-line bg-white px-7 font-semibold text-brand transition hover:border-brand hover:bg-brand-50 active:scale-[0.98]"
          >
            <ArrowRight className="hh-forward size-4" aria-hidden />
            <span>{t.goBack}</span>
          </HistoryBackButton>
        </div>
      </div>
    </div>
  );
}
