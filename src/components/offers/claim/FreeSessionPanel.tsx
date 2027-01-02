"use client";

import { Gift, Loader2 } from "lucide-react";
import { useTranslation } from "@/lib/i18n/client";
import { formatOfferPrice } from "@/lib/offers";

type FreeSessionPanelProps = {
  locale: string;
  offerTitle: string;
  subTotal: number;
  discount: number;
  onConfirm: () => void | Promise<void>;
  isConfirming: boolean;
};

/**
 * Checkout for a free-session offer: the coupon brings the total to 0, so no
 * payment methods are shown, only the invoice and a confirm button.
 */
export default function FreeSessionPanel({
  locale,
  offerTitle,
  subTotal,
  discount,
  onConfirm,
  isConfirming,
}: FreeSessionPanelProps) {
  const { t } = useTranslation(["offers", "booking"]);

  return (
    <div className="grid w-full grid-cols-1 gap-4 md:gap-5">
      <section className="rounded-[28px] border border-line-soft bg-white p-5 shadow-[0_12px_40px_rgba(20,48,135,0.06)] sm:p-6">
        <div className="mb-4 flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-[linear-gradient(135deg,#62a0f6_0%,#2f6fd6_55%,#143087_100%)] text-white">
            <Gift className="size-5" aria-hidden />
          </span>
          <div>
            <h2 className="text-lg font-bold text-brand">
              {t("claim.freeTitle")}
            </h2>
            <p className="text-sm text-ink-soft">{t("claim.freeHint")}</p>
          </div>
        </div>

        <dl className="space-y-3 text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-ink-soft">{t("booking.offer")}</dt>
            <dd className="font-medium text-ink">{offerTitle}</dd>
          </div>
          {subTotal > 0 ? (
            <div className="flex justify-between gap-3">
              <dt className="text-ink-soft">
                {t("step5.baseAmount", { ns: "booking" })}
              </dt>
              <dd className="text-[#94a3b8] line-through">
                {formatOfferPrice(subTotal, "SAR", locale)}
              </dd>
            </div>
          ) : null}
          {discount > 0 ? (
            <div className="flex justify-between gap-3">
              <dt className="text-ink-soft">{t("claim.freeDiscount")}</dt>
              <dd className="font-medium text-success">
                − {formatOfferPrice(discount, "SAR", locale)}
              </dd>
            </div>
          ) : null}
          <div className="flex justify-between gap-3 border-t border-line-soft pt-3 text-base">
            <dt className="font-bold text-brand">{t("claim.freeTotal")}</dt>
            <dd className="font-bold text-brand">{t("claim.free")}</dd>
          </div>
        </dl>
      </section>

      <button
        type="button"
        onClick={() => void onConfirm()}
        disabled={isConfirming}
        className="inline-flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-[linear-gradient(135deg,#62a0f6_0%,#2f6fd6_55%,#143087_100%)] text-base font-semibold text-white shadow-[0_14px_30px_rgba(47,111,214,0.28)] transition hover:brightness-105 disabled:opacity-60"
      >
        {isConfirming ? (
          <Loader2 className="size-5 animate-spin" />
        ) : (
          t("claim.confirmFree")
        )}
      </button>
    </div>
  );
}
