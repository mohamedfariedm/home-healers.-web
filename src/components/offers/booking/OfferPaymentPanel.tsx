"use client";

import { useCallback, useEffect, useState } from "react";
import { Banknote, CreditCard, Loader2 } from "lucide-react";
import { useTranslation } from "@/lib/i18n/client";
import ClientAPI from "@/lib/api";
import AcceptedCardBrands from "@/components/payments/AcceptedCardBrands";
import TamaraLogo from "@/components/payments/TamaraLogo";
import MispayLogo from "@/components/payments/MispayLogo";
import TabbyLogo from "@/components/payments/TabbyLogo";
import TelrSeamlessPanel from "@/components/payments/TelrSeamlessPanel";
import type { BookingData } from "@/types/booking";
import { isClientApiError } from "@/lib/client-api-error";
import {
  isReservationNotPayableError,
} from "@/lib/payment-api";
import {
  applyPaymentMethodToPricing,
  applyPaymentSummaryToBooking,
  extractApiMessage,
  getPaymentMethodAvailability,
  normalizeCheckoutPaymentMethod,
  type PaymentSummaryData,
} from "@/lib/payment-summary";
import {
  isTelrAlreadyPaidError,
  isTelrReservationNotPayableError,
  isTelrSessionExpiredError,
  startTabbyHostedRedirect,
} from "@/lib/telr-seamless";
import { parseTamaraConfig } from "@/lib/tamara";
import { parseMispayConfig } from "@/lib/mispay";
import { formatOfferPrice, localizedName } from "@/lib/offers";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

type OfferPaymentPanelProps = {
  locale: string;
  reservationId: number;
  bookingData: BookingData;
  updateBookingData: (
    updates:
      | Partial<BookingData>
      | ((prev: BookingData) => Partial<BookingData>),
  ) => void;
  onPay: () => void;
  isPaying: boolean;
  onHostedTelrPay?: () => void | Promise<void>;
  onTamaraPay?: () => void | Promise<void>;
  onMispayPay?: () => void | Promise<void>;
  onSeamlessPaid?: (meta: {
    paymentId?: string | null;
    reservationId: number;
  }) => void;
  customerEmail?: string | null;
  /** Shown in the invoice "offer" row. The doctor's name is never shown. */
  offerTitle?: string | null;
};

export default function OfferPaymentPanel({
  locale,
  reservationId,
  bookingData,
  updateBookingData,
  onPay,
  isPaying,
  onHostedTelrPay,
  onTamaraPay,
  onMispayPay,
  onSeamlessPaid,
  customerEmail,
  offerTitle,
}: OfferPaymentPanelProps) {
  const { t } = useTranslation(["offers", "booking"]);
  const [isSummaryLoading, setIsSummaryLoading] = useState(false);
  const [seamlessOpen, setSeamlessOpen] = useState(false);
  const [tamaraEnabled, setTamaraEnabled] = useState(false);
  const [mispayEnabled, setMispayEnabled] = useState(false);
  const [mispayMinAmount, setMispayMinAmount] = useState<number | null>(145);
  const [tabbyBusy, setTabbyBusy] = useState(false);
  const [paymentBlockedReason, setPaymentBlockedReason] = useState<string | null>(
    null,
  );

  const selectedPaymentMethod = normalizeCheckoutPaymentMethod(
    bookingData.paymentMethod,
  );
  const showCardCheckout = selectedPaymentMethod === "card";
  const showTabbyCheckout = selectedPaymentMethod === "tabby";
  const showApplePayCheckout = selectedPaymentMethod === "apple_pay";
  const showTamaraCheckout = selectedPaymentMethod === "tamara";
  const showMispayCheckout = selectedPaymentMethod === "mispay";
  const paymentsBlocked = Boolean(paymentBlockedReason);

  const refreshPaymentSummary = useCallback(async () => {
    setIsSummaryLoading(true);
    setPaymentBlockedReason(null);
    try {
      const response = await ClientAPI.getPaymentSummary(reservationId, locale);
      const httpStatus = Number(response?._httpStatus);
      if (
        response?.status === false ||
        !response?.data ||
        httpStatus === 422 ||
        httpStatus === 404
      ) {
        const message = extractApiMessage(
          response,
          t("messages.reservationWithoutClient", { ns: "booking" }),
        );
        setPaymentBlockedReason(message);
        toast.error(message);
        return;
      }
      updateBookingData((prev) =>
        applyPaymentSummaryToBooking(
          prev,
          response.data as PaymentSummaryData,
          prev.paymentMethod,
        ),
      );
    } catch (error) {
      console.error("Failed to load payment summary:", error);
      if (
        isReservationNotPayableError(error) ||
        (isClientApiError(error) &&
          (error.status === 422 || error.status === 404))
      ) {
        const message = t("messages.reservationWithoutClient", { ns: "booking" });
        setPaymentBlockedReason(message);
        toast.error(message);
      }
    } finally {
      setIsSummaryLoading(false);
    }
  }, [locale, reservationId, t, updateBookingData]);

  useEffect(() => {
    refreshPaymentSummary();
  }, [refreshPaymentSummary]);

  useEffect(() => {
    if (bookingData.paymentMethod === "telr") {
      updateBookingData((prev) => applyPaymentMethodToPricing(prev, "card"));
    }
  }, [bookingData.paymentMethod, updateBookingData]);

  useEffect(() => {
    let cancelled = false;
    const loadTamara = async () => {
      try {
        const response = await ClientAPI.getTamaraConfig(locale);
        const config = parseTamaraConfig(response);
        if (!cancelled) setTamaraEnabled(Boolean(config?.enabled));
      } catch {
        if (!cancelled) setTamaraEnabled(false);
      }
    };
    void loadTamara();
    return () => {
      cancelled = true;
    };
  }, [locale]);

  useEffect(() => {
    let cancelled = false;
    const loadMispay = async () => {
      try {
        const response = await ClientAPI.getMispayConfig(locale);
        const config = parseMispayConfig(response);
        if (!cancelled) {
          setMispayEnabled(Boolean(config?.enabled));
          if (config?.min_amount != null) setMispayMinAmount(config.min_amount);
        }
      } catch {
        if (!cancelled) setMispayEnabled(false);
      }
    };
    void loadMispay();
    return () => {
      cancelled = true;
    };
  }, [locale]);

  const summaryHasTamara =
    !bookingData.paymentSummaryMethods?.length ||
    bookingData.paymentSummaryMethods.some((m) => m.type === "tamara");
  const summaryHasMispay =
    !bookingData.paymentSummaryMethods?.length ||
    bookingData.paymentSummaryMethods.some((m) => m.type === "mispay");

  const methods = [
    {
      id: "card",
      name: t("step5.cardPayment", { ns: "booking" }),
      icon: <CreditCard className="size-5" />,
      description: t("step5.cardDesc", { ns: "booking" }),
      brands: true as const,
    },
    {
      id: "tabby",
      name: t("step5.tabbyPayment", { ns: "booking" }),
      icon: <TabbyLogo />,
      description: t("step5.tabbyDesc", { ns: "booking" }),
    },
    {
      id: "apple_pay",
      name: t("step5.applePayPayment", { ns: "booking" }),
      icon: (
        <span className="inline-flex h-6 min-w-[2.25rem] items-center justify-center rounded bg-black px-1.5 text-[10px] font-semibold text-white">
          Pay
        </span>
      ),
      description: t("step5.applePayDesc", { ns: "booking" }),
    },
    ...(tamaraEnabled && summaryHasTamara
      ? [
          {
            id: "tamara",
            name: t("step5.tamaraPayment", { ns: "booking" }),
            icon: <TamaraLogo />,
            description: t("step5.tamaraDesc", { ns: "booking" }),
          },
        ]
      : []),
    ...(mispayEnabled && summaryHasMispay
      ? [
          {
            id: "mispay",
            name: t("step5.mispayPayment", { ns: "booking" }),
            icon: <MispayLogo />,
            description: t("step5.mispayDesc", { ns: "booking" }),
          },
        ]
      : []),
    {
      id: "cash",
      name: t("step5.cash", { ns: "booking" }),
      icon: <Banknote className="size-5" />,
      description: t("step5.cashDesc", { ns: "booking" }),
    },
  ];

  const summaryMethods = bookingData.paymentSummaryMethods?.map((method) => ({
    type: method.type,
    discount: method.discount,
    fees: method.fees,
    total: method.total,
    available: method.available,
    insufficient_balance: method.insufficient_balance,
    min_amount: method.min_amount,
    max_amount: method.max_amount,
  }));

  const isMethodSelectable = (methodId: string) => {
    const { available, insufficientBalance } = getPaymentMethodAvailability(
      summaryMethods,
      methodId,
    );
    return available && !insufficientBalance;
  };

  const getMethodDisabledReason = (methodId: string) => {
    const { available, insufficientBalance } = getPaymentMethodAvailability(
      summaryMethods,
      methodId,
    );
    if (insufficientBalance) {
      return t("step5.walletInsufficient", { ns: "booking" });
    }
    if (!available && methodId === "mispay") {
      const summaryMin = summaryMethods?.find((m) => m.type === "mispay")
        ?.min_amount;
      const min = summaryMin ?? mispayMinAmount ?? 145;
      return t("step5.mispayMinAmount", { ns: "booking", min });
    }
    if (!available) return t("step5.methodUnavailable", { ns: "booking" });
    return "";
  };

  useEffect(() => {
    if (!bookingData.paymentSummaryMethods?.length) return;
    if (isMethodSelectable(selectedPaymentMethod)) return;
    const fallback = methods.find((method) => isMethodSelectable(method.id));
    if (fallback && fallback.id !== selectedPaymentMethod) {
      updateBookingData((prev) =>
        applyPaymentMethodToPricing(prev, fallback.id),
      );
    }
  }, [bookingData.paymentSummaryMethods, selectedPaymentMethod, updateBookingData]);

  const startTabbyPay = async () => {
    if (tabbyBusy) return;
    setTabbyBusy(true);
    try {
      const { redirectUrl } = await startTabbyHostedRedirect({
        reservationId,
        locale,
      });
      if (typeof window !== "undefined") {
        window.location.assign(redirectUrl);
      }
    } catch (error: unknown) {
      if (isTelrAlreadyPaidError(error)) {
        onSeamlessPaid?.({ paymentId: null, reservationId });
        return;
      }
      if (isTelrSessionExpiredError(error)) {
        toast.error(t("seamless.sessionExpired", { ns: "booking" }));
        return;
      }
      if (isTelrReservationNotPayableError(error)) {
        toast.error(t("messages.reservationWithoutClient", { ns: "booking" }));
        return;
      }
      toast.error(
        (isClientApiError(error) && error.message) ||
          (error instanceof Error
            ? error.message
            : t("messages.paymentFailed", { ns: "booking" })),
      );
    } finally {
      setTabbyBusy(false);
    }
  };

  const invoiceTotal = bookingData.pricing.total;
  const offerLabel =
    offerTitle?.trim() ||
    bookingData.selectedPackage?.name ||
    localizedName(bookingData.selectedCategory?.name, locale) ||
    "";

  return (
    <div className="grid w-full grid-cols-1 gap-4 md:grid-cols-2 md:gap-5 lg:gap-6">
      <section className="rounded-[28px] border border-line-soft bg-white p-5 shadow-[0_12px_40px_rgba(20,48,135,0.06)] sm:p-6 md:col-span-2">
        <h2 className="mb-4 text-lg font-bold text-brand">
          {t("booking.paymentMethods")}
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {methods.map((method) => {
            const selectable = isMethodSelectable(method.id);
            const disabledReason = getMethodDisabledReason(method.id);
            const active = selectedPaymentMethod === method.id;
            return (
              <button
                key={method.id}
                type="button"
                disabled={!selectable}
                onClick={() =>
                  updateBookingData((prev) =>
                    applyPaymentMethodToPricing(prev, method.id),
                  )
                }
                className={cn(
                  "flex min-h-[7rem] w-full flex-col items-start gap-3 rounded-2xl border p-4 text-start transition-all",
                  active
                    ? "border-brand bg-brand text-white shadow-soft shadow-brand/20"
                    : "border-line-soft bg-brand-50 text-ink hover:border-brand/40 hover:bg-white",
                  !selectable && "cursor-not-allowed opacity-50",
                )}
              >
                <span
                  className={cn(
                    "rounded-xl p-2",
                    active ? "bg-white/15 text-white" : "bg-white text-primary",
                  )}
                >
                  {method.icon}
                </span>
                <span className="w-full">
                  <span className="flex flex-wrap items-center gap-2 font-semibold">
                    <span>{method.name}</span>
                    {"brands" in method && method.brands ? (
                      <AcceptedCardBrands
                        className={active ? "[&_span]:border-white/30 [&_span]:bg-white/10 [&_span]:text-white" : undefined}
                      />
                    ) : null}
                  </span>
                  <span
                    className={cn(
                      "mt-0.5 block text-sm",
                      active ? "text-white/80" : "text-ink-soft",
                    )}
                  >
                    {method.description}
                  </span>
                  {!selectable && disabledReason ? (
                    <span
                      className={cn(
                        "mt-0.5 block text-xs",
                        active ? "text-white/80" : "text-danger",
                      )}
                    >
                      {disabledReason}
                    </span>
                  ) : null}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="rounded-[28px] border border-line-soft bg-white p-5 shadow-[0_12px_40px_rgba(20,48,135,0.06)] sm:p-6 md:col-span-2">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-brand">
            {t("booking.invoice")}
          </h2>
          {isSummaryLoading ? (
            <Loader2 className="size-4 animate-spin text-brand" />
          ) : null}
        </div>
        <dl className="space-y-3 text-sm">
          {offerLabel ? (
            <div className="flex justify-between gap-3">
              <dt className="text-ink-soft">{t("booking.offer")}</dt>
              <dd className="font-medium text-ink">{offerLabel}</dd>
            </div>
          ) : null}
          <div className="flex justify-between gap-3">
            <dt className="text-ink-soft">{t("step5.baseAmount", { ns: "booking" })}</dt>
            <dd>
              {formatOfferPrice(bookingData.pricing.subTotal, "SAR", locale)}
            </dd>
          </div>
          {bookingData.pricing.tax > 0 ? (
            <div className="flex justify-between gap-3">
              <dt className="text-ink-soft">
                {t("step5.nationalityTax", { ns: "booking" })}
              </dt>
              <dd>{formatOfferPrice(bookingData.pricing.tax, "SAR", locale)}</dd>
            </div>
          ) : null}
          {bookingData.pricing.fees > 0 ? (
            <div className="flex justify-between gap-3">
              <dt className="text-ink-soft">{t("step5.fees", { ns: "booking" })}</dt>
              <dd>{formatOfferPrice(bookingData.pricing.fees, "SAR", locale)}</dd>
            </div>
          ) : null}
          {(bookingData.pricing.couponDiscount ?? 0) > 0 ||
          bookingData.couponCode ? (
            <div className="flex justify-between gap-3 text-success-strong">
              <dt>
                {t("step5.couponDiscount", { ns: "booking" })}
                {bookingData.couponCode
                  ? ` (${bookingData.couponCode})`
                  : ""}
              </dt>
              <dd>
                -
                {formatOfferPrice(
                  bookingData.pricing.couponDiscount || 0,
                  "SAR",
                  locale,
                )}
              </dd>
            </div>
          ) : null}
          <div className="flex justify-between gap-3 border-t pt-3 text-base font-bold text-brand">
            <dt>{t("step5.total", { ns: "booking" })}</dt>
            <dd>{formatOfferPrice(invoiceTotal, "SAR", locale)}</dd>
          </div>
        </dl>
      </section>

      {paymentBlockedReason ? (
        <div className="rounded-2xl border border-warning/30 bg-warning-soft px-4 py-3 text-sm text-warning-strong md:col-span-2">
          {paymentBlockedReason}
        </div>
      ) : null}

      {showCardCheckout && !paymentsBlocked ? (
        <TelrSeamlessPanel
          open={seamlessOpen}
          onOpenChange={setSeamlessOpen}
          reservationId={reservationId}
          amount={invoiceTotal}
          locale={locale}
          initialMethod="card"
          methodsFilter={["card"]}
          customerEmail={
            customerEmail ||
            bookingData.selectedPatients?.find((p) => p.email?.trim())
              ?.email ||
            null
          }
          onHostedFallback={async () => {
            if (onHostedTelrPay) {
              await onHostedTelrPay();
              return;
            }
            onPay();
          }}
          onMethodRedirect={(url) => {
            if (typeof window !== "undefined") {
              window.location.assign(url);
            }
          }}
          onPaid={(meta) => {
            setSeamlessOpen(false);
            if (onSeamlessPaid) {
              onSeamlessPaid(meta);
              return;
            }
            onPay();
          }}
        />
      ) : null}

      <button
        type="button"
        onClick={() => {
          if (paymentsBlocked) {
            toast.error(
              paymentBlockedReason ||
                t("messages.reservationWithoutClient", { ns: "booking" }),
            );
            return;
          }
          if (showCardCheckout) {
            setSeamlessOpen(true);
            return;
          }
          if (showTabbyCheckout) {
            void startTabbyPay();
            return;
          }
          if (showApplePayCheckout && onHostedTelrPay) {
            void onHostedTelrPay();
            return;
          }
          if (showTamaraCheckout && onTamaraPay) {
            void onTamaraPay();
            return;
          }
          if (showMispayCheckout && onMispayPay) {
            void onMispayPay();
            return;
          }
          onPay();
        }}
        disabled={
          isPaying ||
          tabbyBusy ||
          !selectedPaymentMethod ||
          paymentsBlocked ||
          !isMethodSelectable(selectedPaymentMethod)
        }
        data-gtm-event="reservation_payment"
        data-gtm-location="offer_payment_panel"
        className="inline-flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-[linear-gradient(135deg,#62a0f6_0%,#2f6fd6_55%,#143087_100%)] text-base font-semibold text-white shadow-[0_14px_30px_rgba(47,111,214,0.28)] transition hover:brightness-105 disabled:opacity-60 md:col-span-2"
      >
        {isPaying || tabbyBusy ? (
          <Loader2 className="size-5 animate-spin" />
        ) : selectedPaymentMethod === "cash" ? (
          t("step5.confirmCash", { ns: "booking" })
        ) : showTamaraCheckout ? (
          <>
            <TamaraLogo light />
            {t("step5.payWithTamara", { ns: "booking" })}
          </>
        ) : showMispayCheckout ? (
          <>
            <MispayLogo light />
            {t("step5.payWithMispay", { ns: "booking" })}
          </>
        ) : showTabbyCheckout ? (
          <>
            <TabbyLogo className="bg-white/20 [&_span:not(.sr-only)]:text-white" />
            {t("step5.payWithTabby", { ns: "booking" })}
          </>
        ) : showApplePayCheckout ? (
          <>
            <span className="inline-flex h-5 items-center rounded bg-black/80 px-1.5 text-[10px] font-semibold">
              Pay
            </span>
            {t("step5.payWithApplePay", { ns: "booking" })}
          </>
        ) : (
          <>
            <CreditCard className="size-5" />
            {t("step5.payWithCard", { ns: "booking" })}
          </>
        )}
      </button>
    </div>
  );
}
