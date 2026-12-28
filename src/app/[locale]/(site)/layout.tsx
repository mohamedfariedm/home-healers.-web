import Header from "@/components/layout/Header";
import { Suspense } from "react";
import ChromeFooter from "@/components/layout/ChromeFooter";
import OffersPopupHost from "@/components/offers/OffersPopupHost";
import NavigationProgress from "@/components/layout/NavigationProgress";

export default async function SiteLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return (
    <>
      <Suspense fallback={null}>
        <NavigationProgress />
      </Suspense>
      <Header locale={locale} />
      <main id="page-content" className="w-full">{children}</main>
      <ChromeFooter locale={locale} />
      <Suspense fallback={null}>
        <OffersPopupHost locale={locale} />
      </Suspense>
    </>
  );
}
