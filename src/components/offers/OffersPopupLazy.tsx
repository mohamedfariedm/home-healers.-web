"use client";

import dynamic from "next/dynamic";
import type { OfferPopup } from "@/types/offer-popup";

const OffersPopup = dynamic(() => import("./OffersPopup"), {
  ssr: false,
  loading: () => null,
});

export default function OffersPopupLazy({
  locale,
  popups,
}: {
  locale: "ar" | "en";
  popups: OfferPopup[];
}) {
  return <OffersPopup locale={locale} popups={popups} />;
}
