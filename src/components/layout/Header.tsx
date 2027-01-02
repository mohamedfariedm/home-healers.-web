import Link from "next/link";
import { headers } from "next/headers";
import { ArrowLeft, CalendarCheck, Stethoscope } from "lucide-react";
import { getTranslations } from "@/lib/i18n";
import { languageHrefs } from "@/lib/seo/alternate-path";
import { decodeHeaderPath } from "@/lib/seo/header-path";
import { cn } from "@/lib/utils";
import NavLinks from "./NavLinks";
import MobileMenu from "./MobileMenu";
import LanguageChanger from "./LanguageChanger";
import OffersPromoBar from "@/components/offers/OffersPromoBar";

export default async function Header({ locale }: { locale: string }) {
  const { t } = await getTranslations(locale, ["common"]);
  const isRTL = locale === "ar";
  const prefix = isRTL ? "" : "/en";
  const headerList = await headers();
  const pathname = decodeHeaderPath(headerList.get("x-hh-pathname") || (isRTL ? "/" : "/en"));
  const search = decodeHeaderPath(headerList.get("x-hh-search") || "");
  const hrefs = await languageHrefs(locale, `${pathname}${search}`);

  const items = [
    { label: t("home"), href: "/" },
    { label: t("about"), href: "/about" },
    { label: t("specialties"), href: "/categories" },
    { label: t("offers"), href: "/offers" },
    { label: t("blogs"), href: "/blog" },
    { label: t("contact"), href: "/contact" },
  ];

  const bookCta = (where: string, mobile = false) => (
    <Link
      href={`${prefix}/booking`}
      data-gtm-event="booking_click"
      data-gtm-location={where}
      className={cn(
        "hh-btn bg-brand text-white shadow-cta hover:bg-brand-950 hover:shadow-lift",
        mobile ? "h-14 w-full justify-between rounded-2xl px-5 text-base" : "h-11 px-4 xl:px-5",
      )}
    >
      <span className="flex items-center gap-2">
        <CalendarCheck className="size-4 shrink-0" aria-hidden />
        <span className="whitespace-nowrap">{t("cta.book_consultation")}</span>
      </span>
      <ArrowLeft className="hh-forward size-4 shrink-0" aria-hidden />
    </Link>
  );

  const doctorCta = (where: string, mobile = false) => (
    <Link
      href={`${prefix}/doctors-apply`}
      data-gtm-event="doctor_apply_click"
      data-gtm-location={where}
      className={cn(
        "hh-btn border border-line bg-white text-brand hover:border-sky hover:bg-sky-50",
        mobile ? "h-14 w-full justify-between rounded-2xl px-5 text-base" : "h-11 px-3 xl:px-4",
      )}
    >
      <span className="flex items-center gap-2">
        <Stethoscope className="size-4 shrink-0 text-sky-700" aria-hidden />
        <span className="whitespace-nowrap">{t("cta.doctor_registration")}</span>
      </span>
      {mobile ? <ArrowLeft className="hh-forward size-4 shrink-0" aria-hidden /> : null}
    </Link>
  );

  return (
    <header className="sticky top-0 z-[1000] w-full">
      <a
        href="#page-content"
        className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-3 focus:z-[1100] focus:rounded-xl focus:bg-brand focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        {isRTL ? "تخطي إلى المحتوى" : "Skip to content"}
      </a>
      <OffersPromoBar locale={locale} />
      <div className="px-2 pt-2 sm:px-4 sm:pt-3">
        <div className="hh-header-bar hh-glass mx-auto w-full max-w-[1440px] rounded-3xl px-3 sm:px-4 lg:px-5">
          <div className="relative z-[100] flex w-full items-center justify-between gap-3 lg:gap-4">
            <Link
              href={prefix || "/"}
              aria-label={isRTL ? "هوم هيلرز" : "Home Healers"}
              data-gtm-event="nav_click"
              data-gtm-location="header_logo"
              className="relative z-[38] flex shrink-0 items-center gap-2 rounded-xl focus-visible:ring-4 focus-visible:ring-sky/30 sm:gap-2.5"
            >
              <span className="relative h-10 w-[28px] shrink-0 bg-[url(/assets/images/layout/header-logo-symbol.svg)] bg-[length:100%_100%] bg-no-repeat sm:h-12 sm:w-[34px] xl:h-14 xl:w-[40px]" />
              <span className="relative h-9 w-[36px] shrink-0 bg-[url(/assets/images/layout/header-logo-text.svg)] bg-[length:100%_100%] bg-no-repeat sm:h-11 sm:w-[40px] xl:h-12 xl:w-[44px]" />
            </Link>

            <div className="hidden min-w-0 flex-1 items-center justify-center lg:flex">
              <NavLinks items={items} locale={locale} />
            </div>

            <div className="flex shrink-0 items-center justify-center gap-2">
              <div className="hidden items-center gap-2 lg:flex">
                <div className="hidden 2xl:block">{doctorCta("header_desktop")}</div>
                {bookCta("header_desktop")}
              </div>
              <LanguageChanger locale={locale} hrefs={hrefs} />
              <MobileMenu
                isRTL={isRTL}
                openLabel={t("a11y.open_menu")}
                closeLabel={t("a11y.close_menu")}
                footer={
                  <div className="flex w-full flex-col gap-3">
                    {bookCta("header_mobile", true)}
                    {doctorCta("header_mobile", true)}
                  </div>
                }
              >
                <NavLinks items={items} locale={locale} location="header_mobile_nav" variant="stacked" />
              </MobileMenu>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
