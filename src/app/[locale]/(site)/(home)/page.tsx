import { Suspense } from "react";
import dynamic from "next/dynamic";
import Hero from "@/components/home/Hero";
import Bannar from "@/components/home/Bannar";
import HowItWorks from "@/components/home/HowItWorks";
import { DeferredClientReviews, DeferredOffers, DeferredOurStory, DeferredReservationReviews } from "@/components/home/DeferredSections";
import { getHeroImageUrls } from "@/lib/image-url";
import { createMetadata } from "@/lib/seo";
import { createBreadcrumbSchema, renderJsonLd } from "@/lib/seo/structured-data";
import { getCategories, getHomeData, getSettings } from "@/lib/cached-api";
import { resolveAppLinks } from "@/lib/app-links";
import { slimBanner, slimCategoryCard, slimHomeSection } from "@/lib/public-payload";


// Below-the-fold sections are separate chunks (server-rendered, so still in the HTML for SEO).
const AboutApp = dynamic(() => import("@/components/home/AboutApp"));
const BeCloser = dynamic(() => import("@/components/home/BeCloser"));
const DownloadApp = dynamic(() => import("@/components/home/DownloadApp"));
const Card = dynamic(() => import("@/components/home/Card"));

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const settings = await getSettings(locale);
  return createMetadata(settings?.data?.[0]?.setting?.seo?.["home"], locale, "", {
    title: "Home Healers",
    description: "Home Healers — in-home physiotherapy and medical rehabilitation in Saudi Arabia",
  });
}

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const [homeData, settings, categories] = await Promise.all([getHomeData(locale), getSettings(locale), getCategories(locale)]);

  const section = (id: number) => homeData?.data?.sections?.find((s: { id: number }) => s?.id === id);
  const hero = section(12);
  const banners = settings?.data?.[0]?.setting?.banners?.filter((b: { page: string; type: string }) => b.page === "home" && b.type === "web");
  const breadcrumb = createBreadcrumbSchema([{ name: "Home", url: `https://home-healers.com${locale === "ar" ? "" : "/en"}` }]);

  return (
    <div className="page-shell bg-white">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: renderJsonLd(breadcrumb) }} />
      <Hero
        locale={locale}
        section={{
          ...hero,
          Posts: (hero?.Posts || []).map((post: any) => ({
            ...post,
            attachment: getHeroImageUrls(post.attachment, "").map((original) => ({ original, thumbnail: original })),
          })),
        }}
      />
      <HowItWorks locale={locale} />
      <AboutApp
        locale={locale}
        data={(categories?.data || []).slice(0, 6).map(slimCategoryCard)}
        aboutHomeSection={slimHomeSection(section(2), 4)}
        section={slimHomeSection(section(1), 1)}
      />
      <BeCloser locale={locale} section={slimHomeSection(section(3), 6)} />
      <DownloadApp section={slimHomeSection(section(4), 1)} locale={locale} links={resolveAppLinks(settings)} />
      <Suspense fallback={null}>
        <DeferredOffers locale={locale} />
      </Suspense>
      {banners?.map((b: { id?: number }, i: number) => <Bannar key={b.id ?? i} banner={slimBanner(b)} />)}
      <Suspense fallback={null}>
        <DeferredOurStory locale={locale} />
      </Suspense>
      <Suspense fallback={null}>
        <DeferredClientReviews locale={locale} />
      </Suspense>
      <Suspense fallback={null}>
        <DeferredReservationReviews locale={locale} />
      </Suspense>
      <Card locale={locale} section={slimHomeSection(section(5), 8)} />
    </div>
  );
}
