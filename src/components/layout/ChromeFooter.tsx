import Footer from "./Footer";
import DeferredFloatingContact from "@/components/DeferredFloatingContact";
import StickyCta from "@/components/Shared/StickyCta";
import { getHomeData, getSettings } from "@/lib/cached-api";
import { getTranslations } from "@/lib/i18n";
import { slimHomeSection, slimSettingsForChrome } from "@/lib/public-payload";

export default async function ChromeFooter({ locale }: { locale: string }) {
  const [homeData, settings, { t }] = await Promise.all([getHomeData(locale), getSettings(locale), getTranslations(locale, ["common"])]);
  const footerSection = slimHomeSection(homeData?.data?.sections?.find((s: { id?: number }) => s?.id === 6), 2);
  const chrome = slimSettingsForChrome(settings);
  return (
    <>
      <Footer settings={chrome} section={footerSection} locale={locale} />
      <StickyCta
        locale={locale}
        label={t("book_session")}
        title={t("sticky_cta.title")}
        subtitle={t("sticky_cta.subtitle")}
      />
      <DeferredFloatingContact settings={chrome} locale={locale} />
    </>
  );
}
