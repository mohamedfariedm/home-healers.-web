import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, BadgeCheck, CreditCard, House, ShieldCheck, Sparkles, Star } from "lucide-react";
import { getHeroImageUrls } from "@/lib/image-url";
import { getTranslations } from "@/lib/i18n";
import { TrustBadge } from "@/components/Shared/TrustBadge";
import HeroCarousel from "./HeroCarousel";

const HERO_IMAGE_QUALITY = 75;

async function Hero({ locale, section }: { locale: string; section: any }) {
  const { t } = await getTranslations(locale, ["homepage", "common"]);
  const post = section?.Posts?.[0];
  const heroImages = getHeroImageUrls(post?.attachment);
  const alt = post?.title || "Physical therapy and rehabilitation services";
  const prefix = locale === "ar" ? "" : "/en";

  return (
    <section className="relative isolate overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[90%] bg-ice-gradient" />
      <div aria-hidden className="pointer-events-none absolute -top-24 end-[-10%] -z-10 size-[28rem] rounded-full bg-sky/20 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute bottom-0 start-[-8%] -z-10 size-[22rem] rounded-full bg-brand/10 blur-3xl" />

      <div className="section-shell grid items-center gap-10 pb-12 pt-6 sm:pt-10 lg:grid-cols-12 lg:gap-12 lg:pb-20 lg:pt-14">
        <div className="relative z-10 flex flex-col gap-6 lg:col-span-6 xl:gap-7">
          <span className="hh-eyebrow w-fit animate-fade-up">
            <Sparkles className="size-3.5" aria-hidden />
            {t("hh_home.hero_eyebrow")}
          </span>

          <h1 className="text-display text-brand animate-fade-up [animation-delay:60ms]">
            {post?.title || "Physical Therapy and Rehabilitation Services"}
          </h1>

          <p className="max-w-xl text-body-lg text-ink-soft text-pretty animate-fade-up [animation-delay:120ms]">
            {post?.description ||
              "A specialized application and website providing in-home physical therapy and medical rehabilitation services through highly qualified specialists."}
          </p>

          <div className="flex flex-col gap-3 animate-fade-up [animation-delay:180ms] xs:flex-row xs:items-center">
            <Link
              href={`${prefix}/booking`}
              data-gtm-event="booking_click"
              data-gtm-location="homepage_hero"
              className="hh-btn h-14 bg-brand px-7 text-base text-white shadow-cta hover:bg-brand-950 hover:shadow-lift sm:text-lg"
            >
              {t("hh_home.hero_cta")}
              <ArrowLeft className="hh-forward size-5" aria-hidden />
            </Link>
            <Link
              href={`${prefix}/categories`}
              data-gtm-event="category_click"
              data-gtm-location="homepage_hero_secondary"
              className="hh-btn h-14 border border-line bg-white px-6 text-base text-brand hover:border-sky hover:bg-sky-50"
            >
              {t("hh_home.hero_secondary")}
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-1 animate-fade-up [animation-delay:240ms]">
            <div className="flex items-center gap-3">
              <div className="h-11 w-[150px] bg-[url(/assets/images/homehellers/rating.webp)] bg-contain bg-no-repeat rtl:bg-right ltr:bg-left" aria-hidden />
              <div className="flex flex-col gap-0.5">
                <span className="flex items-center gap-0.5" aria-hidden>
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="size-4 fill-amber-400 text-amber-400" />
                  ))}
                </span>
                <span className="text-body-sm font-semibold text-ink">{t("hh_home.rating_label")}</span>
              </div>
            </div>
          </div>

          <ul className="flex flex-wrap gap-2 animate-fade-up [animation-delay:300ms]" aria-label={t("hh_home.hero_eyebrow")}>
            <li><TrustBadge icon={<BadgeCheck />} label={t("trust.licensed")} /></li>
            <li><TrustBadge icon={<House />} label={t("trust.at_home")} /></li>
            <li><TrustBadge icon={<CreditCard />} label={t("trust.secure_pay")} /></li>
          </ul>
        </div>

        <div className="relative z-10 lg:col-span-6">
          <div className="relative mx-auto aspect-[5/4] w-full max-w-[640px] overflow-hidden rounded-4xl bg-brand-100 shadow-lift ring-1 ring-white/60 lg:aspect-[11/12] xl:aspect-[1/1]">
            <Image
              src={heroImages[0]}
              alt={alt}
              fill
              priority
              quality={HERO_IMAGE_QUALITY}
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover object-center"
            />
            {heroImages.length > 1 ? (
              <HeroCarousel images={heroImages} alt={alt} quality={HERO_IMAGE_QUALITY} />
            ) : null}
          </div>

          <div className="hh-glass absolute -bottom-5 start-4 hidden items-center gap-3 rounded-2xl px-4 py-3 animate-float sm:flex lg:-start-6">
            <span className="inline-flex size-10 items-center justify-center rounded-xl bg-success-soft text-success" aria-hidden>
              <ShieldCheck className="size-5" />
            </span>
            <span className="flex flex-col">
              <span className="text-body-sm font-semibold text-ink">{t("hh_home.floating_title")}</span>
              <span className="text-caption text-ink-muted">{t("hh_home.floating_body")}</span>
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

export default Hero;
