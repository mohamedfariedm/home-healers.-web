import { getTranslations as initTranslations } from "@/lib/i18n";
import BlogAnimationSection from "@/components/Blog/BlogAnimationSection";
import Bannar from "@/components/home/Bannar";
import { createMetadata } from "@/lib/seo";
import { getBlogs, getSettings } from "@/lib/cached-api";
import { slimBanner, slimBlogForHome } from "@/lib/public-payload";
import { PageHero } from "@/components/Shared/PageHero";
import { localePath } from "@/lib/offers";

type props = {
  params: { locale: string };
  searchParams: {
    page: string | undefined;
    tag: string | undefined;
    sort: string | undefined;
  };
};

interface ArticleData {
  name: string;
  description: string;
  url: string;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const settings = await getSettings(locale);
  const seo = settings?.data[0]?.setting?.seo["blogs"];

  return createMetadata(
    seo,
    locale,
    "/blog",
    {
      title: "Home Healers | Blog",
      description: "Health articles and physiotherapy tips from Home Healers",
    },
  );
}
async function page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const { t } = await initTranslations(locale, ["blog"]);
  const [{ data }, settings] = await Promise.all([
    getBlogs(locale).catch(() => ({ data: [] })),
    getSettings(locale),
  ]);

  const homeBanners = settings?.data?.[0]?.setting?.banners?.filter(
    (banner: any) => banner.page === "blogs"&& banner.type === "web"
  );

  return (
    <>
      <div className="page-shell bg-ice-gradient pb-24 sm:pb-12">
        <PageHero
          title={t("hero.title")}
          breadcrumbItems={[
            {
              label: t("hero.home"),
              href: localePath(locale, "/"),
            },
            {
              label: t("hero.breadcrumb"),
              isActive: true,
            },
          ]}
        />

        <BlogAnimationSection
          data={(data || []).map(slimBlogForHome)}
          locale={locale}
        />

        {homeBanners?.length > 0 &&
          homeBanners.map((banner: any, index: number) => (
            <div key={index} className="section-shell pb-8">
              <Bannar banner={slimBanner(banner)} />
            </div>
          ))}
      </div>
    </>
  );
}

export default page;
