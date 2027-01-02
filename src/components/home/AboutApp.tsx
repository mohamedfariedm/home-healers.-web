
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowUpLeft, ArrowUpRight } from "lucide-react";
import AboutAppTwoColumns from "./AboutAppTwoColumns";
import { localePath } from "@/lib/offers";
import { categoryHrefFrom, getActiveServices } from "@/lib/slugs";
import { toSecureMediaUrl } from "@/lib/image-url";

function AboutApp({
  locale,
  section,
  data,
  aboutHomeSection,
}: {
  locale: string;
  section: any;
  data?: any;
  aboutHomeSection?: any;
}) {
  const isRTL = locale === "ar";
  const categories = (data || []).slice(0, 6);

  return (
    <div
      className="section-shell section-y relative z-10 flex flex-col items-stretch gap-16 overflow-hidden xl:gap-24"
      dir={isRTL ? "rtl" : "ltr"}
    >
      <section className="w-full">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-6 reveal">
          <div className="text-start max-w-2xl">
            <span className="hh-eyebrow mb-3">
              {section?.title ||
                (isRTL ? "تخصصاتنا الطبية" : "Our medical specialties")}
            </span>
            <h2 className="text-heading-lg text-brand">
              {isRTL ? (
                <>
                  مجموعة من{" "}
                  <span className="text-sky">التخصصات</span> الطبية
                  المتنوعة
                </>
              ) : (
                <>
                  A range of{" "}
                  <span className="text-sky">medical specialties</span>
                </>
              )}
            </h2>
          </div>
          <Link
            href={localePath(locale, "/categories")}
            data-gtm-event="category_click"
            data-gtm-location="homepage_specialties"
            className="hh-btn shrink-0 border border-line bg-white text-brand hover:border-sky hover:bg-sky-50"
          >
            <span className="text-sm font-semibold">
              {isRTL ? "جميع التخصصات" : "All Specialties"}
            </span>
            <ArrowLeft className="hh-forward h-5 w-5" />
          </Link>
        </div>

        {categories.length > 0 ? (
          <div className="mt-8 grid grid-cols-2 gap-3 pt-1 sm:mt-10 sm:gap-5 lg:grid-cols-3">
            {categories.map((category: any, index: number) => {
              const serviceCount = getActiveServices(category.services).length;
              const href = categoryHrefFrom(locale, category);

              return (
                <div className="reveal" key={category.id ?? index}>
                  <Link
                    href={href}
                    data-gtm-event="category_click"
                    data-gtm-location="homepage_specialty_card"
                    data-gtm-label={category.name}
                    className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-line-soft bg-white p-4 shadow-card transition-all duration-300 ease-out-expo hover:-translate-y-1 hover:border-sky/60 hover:shadow-card-hover sm:p-6"
                  >
                    <div className="pointer-events-none absolute -top-16 -end-16 h-36 w-36 rounded-full bg-sky-100 opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-100" />

                    <div className="relative flex flex-col-reverse items-start gap-3 sm:flex-row sm:justify-between sm:gap-4">
                      <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-sky-100 ring-1 ring-sky-200 transition-transform duration-300 group-hover:scale-105 sm:size-16">
                        <Image
                          src={
                            toSecureMediaUrl(category.icon?.[0]?.original) ||
                            toSecureMediaUrl(category.icon?.[0]?.thumbnail) ||
                            toSecureMediaUrl(category.image?.[0]?.thumbnail) ||
                            toSecureMediaUrl(category.image?.[0]?.original) ||
                            "/assets/images/homehellers/Injury.svg"
                          }
                          alt={category.name || ""}
                          width={40}
                          height={40}
                          sizes="40px"
                          className="size-8 object-contain sm:size-10"
                          />
                      </div>
                      <span className="rounded-full bg-sky-100 px-3 py-1 text-xs font-semibold text-brand">
                        {serviceCount}{" "}
                        {isRTL
                          ? serviceCount === 1
                            ? "خدمة"
                            : "خدمات"
                          : serviceCount === 1
                            ? "service"
                            : "services"}
                      </span>
                    </div>

                    <h3 className="relative mt-4 text-body font-semibold text-ink transition-colors duration-300 group-hover:text-brand sm:mt-6 sm:text-heading-sm">
                      {category.name}
                    </h3>

                    <div className="relative mt-auto flex items-center gap-2 pt-4 text-caption font-semibold text-sky-700 sm:pt-5 sm:text-sm">
                      <span>
                        {isRTL ? "استكشف التخصص" : "Explore specialty"}
                      </span>
                      {isRTL ? (
                        <ArrowUpLeft className="h-4 w-4 transition-transform duration-300 group-hover:-translate-x-0.5 group-hover:-translate-y-0.5" />
                      ) : (
                        <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      )}
                    </div>
                  </Link>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="mt-10 text-center text-ink-muted">
            {isRTL ? "لا توجد تخصصات متاحة." : "No specialties available."}
          </p>
        )}
      </section>

      <AboutAppTwoColumns aboutHomeSection={aboutHomeSection} locale={locale} />
    </div>
  );
}

export default AboutApp;
