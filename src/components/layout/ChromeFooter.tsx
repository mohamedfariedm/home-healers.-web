import Footer from "./Footer";
import DeferredFloatingContact from "@/components/DeferredFloatingContact";
import { getHomeData, getSettings } from "@/lib/cached-api";
import { slimHomeSection, slimSettingsForChrome } from "@/lib/public-payload";

export default async function ChromeFooter({ locale }: { locale: string }) {
  const [homeData, settings] = await Promise.all([getHomeData(locale), getSettings(locale)]);
  const footerSection = slimHomeSection(homeData?.data?.sections?.find((s: { id?: number }) => s?.id === 6), 2);
  const chrome = slimSettingsForChrome(settings);
  return (
    <>
      <Footer settings={chrome} section={footerSection} locale={locale} />
      <DeferredFloatingContact settings={chrome} locale={locale} />
    </>
  );
}
