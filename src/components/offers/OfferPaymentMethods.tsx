"use client";

import { useEffect, useState } from "react";
import { Banknote } from "lucide-react";
import { useTranslation } from "@/lib/i18n/client";
import { cn } from "@/lib/utils";
import ClientAPI from "@/lib/api";
import MispayLogo from "@/components/payments/MispayLogo";
import { parseMispayConfig } from "@/lib/mispay";

const LOGO_BASE = "/assets/images/payments";

type OfferPaymentMethodsProps = {
  className?: string;
};

/** Accepted offer checkout methods, shown with the official brand marks. */
export default function OfferPaymentMethods({ className }: OfferPaymentMethodsProps) {
  const { t, i18n } = useTranslation("offers");
  const locale = i18n.language?.startsWith("en") ? "en" : "ar";
  const [mispayEnabled, setMispayEnabled] = useState(false);
  const tamaraSrc =
    i18n.language === "ar"
      ? `${LOGO_BASE}/tamara-badge-ar.svg`
      : `${LOGO_BASE}/tamara-badge-en.svg`;

  useEffect(() => {
    let cancelled = false;
    const loadMispay = async () => {
      try {
        const response = await ClientAPI.getMispayConfig(locale);
        const config = parseMispayConfig(response);
        if (!cancelled) setMispayEnabled(Boolean(config?.enabled));
      } catch {
        if (!cancelled) setMispayEnabled(false);
      }
    };
    void loadMispay();
    return () => {
      cancelled = true;
    };
  }, [locale]);

  const logos = [
    {
      id: "mada",
      label: t("acceptedPayments.mada"),
      src: `${LOGO_BASE}/mada.svg`,
      imgClass: "h-6 w-auto",
    },
    {
      id: "visa",
      label: t("acceptedPayments.visa"),
      src: `${LOGO_BASE}/visa.svg`,
      imgClass: "h-4 w-auto",
    },
    {
      id: "mastercard",
      label: t("acceptedPayments.mastercard"),
      src: `${LOGO_BASE}/mastercard.svg`,
      imgClass: "h-7 w-auto",
    },
    {
      id: "applePay",
      label: t("acceptedPayments.applePay"),
      src: `${LOGO_BASE}/apple-pay-mark.svg`,
      imgClass: "h-8 w-auto",
    },
    {
      id: "tabby",
      label: t("acceptedPayments.tabby"),
      src: `${LOGO_BASE}/tabby-badge.svg`,
      imgClass: "h-7 w-auto",
    },
    {
      id: "tamara",
      label: t("acceptedPayments.tamara"),
      src: tamaraSrc,
      imgClass: "h-7 w-auto",
    },
  ];

  return (
    <section
      className={cn(
        "rounded-[28px] border border-line-soft bg-white p-5 shadow-[0_12px_40px_rgba(20,48,135,0.06)] sm:p-6",
        className,
      )}
      aria-label={t("acceptedPayments.title")}
    >
      <h2 className="mb-4 text-lg font-semibold text-brand">{t("acceptedPayments.title")}</h2>
      <ul className="flex flex-wrap items-center gap-2.5">
        {logos.map((logo) => (
          <li
            key={logo.id}
            className="inline-flex h-12 min-w-[4.75rem] items-center justify-center rounded-2xl border border-line-soft bg-white px-3"
          >
            {/* Official payment marks are local SVGs; next/image does not optimize SVG. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={logo.src}
              alt={logo.label}
              className={cn("max-w-[7.5rem] object-contain", logo.imgClass)}
            />
          </li>
        ))}
        {mispayEnabled ? (
          <li className="inline-flex h-12 min-w-[4.75rem] items-center justify-center rounded-2xl border border-line-soft bg-white px-3">
            <MispayLogo />
            <span className="sr-only">{t("acceptedPayments.mispay")}</span>
          </li>
        ) : null}
        <li className="inline-flex h-12 items-center gap-2 rounded-2xl border border-line-soft bg-white px-3 text-sm font-semibold text-ink">
          <Banknote className="size-5 text-brand" aria-hidden />
          <span>{t("acceptedPayments.cash")}</span>
        </li>
      </ul>
    </section>
  );
}
