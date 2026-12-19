"use client";

import { Banknote, CreditCard } from "lucide-react";
import { useTranslation } from "@/lib/i18n/client";
import AcceptedCardBrands from "@/components/payments/AcceptedCardBrands";
import TabbyLogo from "@/components/payments/TabbyLogo";
import TamaraLogo from "@/components/payments/TamaraLogo";
import { cn } from "@/lib/utils";

/** Same methods the offer checkout (OfferPaymentPanel) accepts. */
export default function OfferPaymentMethods({ className }: { className?: string }) {
  const { t } = useTranslation("offers");

  const chip =
    "inline-flex h-8 items-center gap-1.5 rounded-xl border border-line-soft bg-white px-2.5 text-xs font-semibold text-ink";

  return (
    <section className={cn("flex flex-col gap-2", className)} aria-label={t("acceptedPayments.title")}>
      <p className="text-sm font-semibold text-ink-soft">{t("acceptedPayments.title")}</p>
      <ul className="flex flex-wrap items-center gap-2">
        <li className={chip}>
          <CreditCard className="size-4 text-brand" aria-hidden />
          <span>{t("acceptedPayments.card")}</span>
          <AcceptedCardBrands />
        </li>
        <li className={chip}>
          <span
            className="inline-flex h-5 items-center rounded bg-black px-1.5 text-[10px] font-semibold text-white"
            aria-hidden
          >
            Pay
          </span>
          <span>{t("acceptedPayments.applePay")}</span>
        </li>
        <li className={chip}>
          <TabbyLogo />
          <span className="sr-only">{t("acceptedPayments.tabby")}</span>
        </li>
        <li className={chip}>
          <TamaraLogo />
          <span className="sr-only">{t("acceptedPayments.tamara")}</span>
        </li>
        <li className={chip}>
          <Banknote className="size-4 text-brand" aria-hidden />
          <span>{t("acceptedPayments.cash")}</span>
        </li>
      </ul>
    </section>
  );
}
