import { getTranslations as initTranslations } from "@/lib/i18n";
import AboutAppTwoColumns from "@/components/home/AboutAppTwoColumns";
import Bannar from "@/components/home/Bannar";
import { FaqSection, FeaturesSection, HeroBanner } from "@/components/AboutUs";
import {
  DeferredDoctorsSection,
  DeferredPartnersSection,
} from "@/components/AboutUs/DeferredAboutSections";
import { buildCanonicalUrl, createMetadata } from "@/lib/seo";
import { createFaqPageSchema, createWebPageSchema, renderJsonLd } from "@/lib/seo/structured-data";
import { formatFaqData } from "@/utils/faq-helpers";
import {
  getAboutUs,
  getDoctors,
  getFAQs,
  getSettings,
} from "@/lib/cached-api";
import {
  slimBanner,
  slimDoctorCard,
  slimHomeSection,
  slimSettingsForChrome,
} from "@/lib/public-payload";
import { localePath } from "@/lib/offers";


export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const settings = await getSettings(locale);
  const seo = settings?.data[0]?.setting?.seo["about-us"];

  return createMetadata(seo, locale, "/about", {
    title: "Home Healers | About",
    description: "About Home Healers, our doctors, and in-home healthcare services",
  });
}

async function page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const { t } = await initTranslations(locale, ["aboutUs"]);
  const [aboutData, doctorsData, faqsData, settings] = await Promise.all([
    getAboutUs(locale),
    getDoctors(locale),
    getFAQs(locale),
    getSettings(locale),
  ]);

  const homeBanners = settings?.data?.[0]?.setting?.banners?.filter(
    (banner: any) => banner.page === "about-us"&& banner.type === "web"
  );
  
  // Find sections by ID
  const aboutSection = aboutData?.data?.sections?.find(
    (section: any) => section?.id === 7
  );
  const featuresSection = aboutData?.data?.sections?.find(
    (section: any) => section?.id === 8
  );
  const doctorsSection = aboutData?.data?.sections?.find(
    (section: any) => section?.id === 9
  );
  const faqSection = aboutData?.data?.sections?.find(
    (section: any) => section?.id === 10
  );
  const partnersSection = aboutData?.data?.sections?.find(
    (section: any) => section?.id === 11
  );

  const faqSchema = createFaqPageSchema(formatFaqData(faqsData?.data || [], locale));
  const aboutSchema = createWebPageSchema("AboutPage", {
    name: t("breadcrumb.title"),
    url: buildCanonicalUrl(locale, "/about"),
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: renderJsonLd(aboutSchema) }}
      />
      {faqSchema ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: renderJsonLd(faqSchema) }}
        />
      ) : null}
      <div className="min-h-screen overflow-x-hidden bg-white pb-28 sm:pb-16">
        <HeroBanner
          title={t("breadcrumb.title")}
          breadcrumbItems={[
            { label: t("home"), href: localePath(locale, "/") },
            { label: t("breadcrumb.name"), isActive: true },
          ]}
        />

        <div className="bg-ice-gradient">
          <div className="section-shell py-10 sm:py-14 lg:py-16">
            <AboutAppTwoColumns
              aboutHomeSection={slimHomeSection(aboutSection, 4)}
              locale={locale}
              showCta={false}
            />
          </div>
        </div>

        <FeaturesSection data={slimHomeSection(featuresSection, 8)} locale={locale} />
        {homeBanners?.length > 0 &&
          homeBanners.map((banner: any, index: number) => (
            <div key={index} className="section-shell overflow-hidden py-4">
              <Bannar banner={slimBanner(banner)} />
            </div>
          ))}
        <DeferredDoctorsSection
          doctorsData={(doctorsData?.data || []).slice(0, 24).map(slimDoctorCard)}
          data={slimHomeSection(doctorsSection, 2)}
          locale={locale}
        />
        <FaqSection
          faqsData={faqsData?.data}
          data={slimHomeSection(faqSection, 2)}
          locale={locale}
          settings={slimSettingsForChrome(settings)}
        />
        <DeferredPartnersSection
          data={slimHomeSection(partnersSection, 12)}
          locale={locale}
        />
      </div>
    </>
  );
}

export default page;
