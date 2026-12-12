import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getTranslations } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import NavLinks from "./NavLinks";
import MobileMenu from "./MobileMenu";
import LanguageChanger from "./LanguageChanger";

export default async function Header({ locale }: { locale: string }) {
  const { t } = await getTranslations(locale, ["common"]);
  const isRTL = locale === "ar";
  const prefix = isRTL ? "" : "/en";

  const items = [
    { label: t("home"), href: "/" },
    { label: t("about"), href: "/about" },
    { label: t("specialties"), href: "/categories" },
    { label: t("offers"), href: "/offers" },
    { label: t("blogs"), href: "/blog" },
    { label: t("contact"), href: "/contact" },
  ];

  const cta = (href: string, label: string, event: string, where: string, tone: "primary" | "brand", mobile = false) => (
    <Link
      className={cn("transition-transform duration-300", mobile ? "w-full hover:scale-[1.02]" : "hover:scale-[1.03]")}
      href={`${prefix}${href}`}
      data-gtm-event={event}
      data-gtm-location={where}
    >
      <div
        className={cn(
          "flex items-center justify-center text-white",
          mobile ? "h-12 w-full justify-between gap-3 rounded-2xl px-4 py-2" : "h-10 gap-1.5 rounded-xl px-3 py-2 xl:h-11 xl:gap-2 xl:px-4",
          tone === "primary" ? "bg-[#62a0f6] shadow-[0_8px_18px_rgba(98,160,246,0.28)]" : "bg-[#143087] shadow-[0_8px_18px_rgba(20,48,135,0.22)]",
        )}
      >
        <span className={cn("whitespace-nowrap font-semibold leading-5", mobile ? "text-sm" : "text-xs xl:text-sm")}>{label}</span>
        <ArrowLeft className={cn("shrink-0", mobile ? "h-4 w-4" : "h-3.5 w-3.5 xl:h-4 xl:w-4", !isRTL && "rotate-180")} />
      </div>
    </Link>
  );

  return (
    <header className="sticky top-0 z-[1000] w-full">
      <a
        href="#page-content"
        className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-3 focus:z-[1100] focus:rounded-xl focus:bg-[#143087] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        {isRTL ? "تخطي إلى المحتوى" : "Skip to content"}
      </a>
      <div className="w-full border-b border-[#d7e4f8]/80 bg-white/85 px-3 py-2 shadow-[0_10px_36px_rgba(16,24,40,0.08)] backdrop-blur-xl sm:px-5 sm:py-2.5 md:px-6 lg:px-8">
        <div className="relative z-[100] mx-auto flex w-full max-w-[1440px] items-center justify-between gap-3 lg:gap-4 xl:gap-6">
          <Link
            href={prefix || "/"}
            aria-label={isRTL ? "هوم هيلرز" : "Home Healers"}
            data-gtm-event="nav_click"
            data-gtm-location="header_logo"
            className="relative z-[38] flex shrink-0 items-center gap-2 sm:gap-3"
          >
            <div className="relative z-40 h-10 w-[22px] shrink-0 bg-[url(/assets/images/layout/header-logo-symbol.svg)] bg-[length:100%_100%] bg-no-repeat sm:h-[52px] sm:w-[36px] lg:h-[64px] lg:w-[48px] xl:h-[72px] xl:w-[57px]" />
            <div className="relative z-[39] h-8 w-[32px] shrink-0 bg-[url(/assets/images/layout/header-logo-text.svg)] bg-[length:100%_100%] bg-no-repeat sm:h-[44px] sm:w-[40px] lg:h-[54px] lg:w-[48px] xl:h-[60px] xl:w-[52px]" />
          </Link>

          <div className="hidden min-w-0 flex-1 items-center justify-center lg:flex">
            <NavLinks items={items} locale={locale} />
          </div>

          <div className="flex shrink-0 items-center justify-center gap-2 sm:gap-3">
            <div className="hidden items-center gap-2 lg:flex xl:gap-2.5">
              {cta("/booking", t("cta.book_consultation"), "booking_click", "header_desktop", "primary")}
              {cta("/doctors-apply", t("cta.doctor_registration"), "doctor_apply_click", "header_desktop", "brand")}
            </div>
            <LanguageChanger locale={locale} />
            <MobileMenu isRTL={isRTL} openLabel={t("a11y.open_menu")} closeLabel={t("a11y.close_menu")}>
              <div className="flex flex-col items-stretch gap-6">
                <NavLinks
                  items={items}
                  locale={locale}
                  location="header_mobile_nav"
                  className="!flex-col !items-stretch gap-1 [&_a]:h-12 [&_a]:justify-start [&_a]:rounded-2xl [&_a]:px-4 [&_span]:text-base"
                />
                <div className="mt-2 flex w-full flex-col gap-3">
                  {cta("/booking", t("cta.book_consultation"), "booking_click", "header_mobile", "primary", true)}
                  {cta("/doctors-apply", t("cta.doctor_registration"), "doctor_apply_click", "header_mobile", "brand", true)}
                </div>
              </div>
            </MobileMenu>
          </div>
        </div>
      </div>
    </header>
  );
}
