import { getSettings } from "@/lib/cached-api";
import { extractOfferPopups } from "@/types/offer-popup";
import OffersPopupLazy from "./OffersPopupLazy";

export default async function OffersPopupHost({
  locale,
}: {
  locale: string;
}) {
  const settings = await getSettings(locale);
  const popups = extractOfferPopups(settings);

  if (!popups.length) return null;

  return (
    <OffersPopupLazy
      locale={locale === "en" ? "en" : "ar"}
      popups={popups}
    />
  );
}
