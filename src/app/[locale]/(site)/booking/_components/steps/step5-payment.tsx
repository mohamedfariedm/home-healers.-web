"use client";
import { useCallback, useEffect, useState } from "react";
import { CreditCard, Receipt, Tag, Gift, Check, Banknote, Loader2 } from "lucide-react";
import { useTranslation } from "@/lib/i18n/client";
import type { BookingData } from "@/types/booking";
import { toast } from "sonner";
import ClientAPI from "@/lib/api";
import AcceptedCardBrands from "@/components/payments/AcceptedCardBrands";
import TamaraLogo from "@/components/payments/TamaraLogo";
import MispayLogo from "@/components/payments/MispayLogo";
import TabbyLogo from "@/components/payments/TabbyLogo";
import TelrSeamlessPanel from "@/components/payments/TelrSeamlessPanel";
import { parseTamaraConfig } from "@/lib/tamara";
import { parseMispayConfig } from "@/lib/mispay";
import {
  isTelrAlreadyPaidError,
  isTelrReservationNotPayableError,
  isTelrSessionExpiredError,
  startTabbyHostedRedirect,
} from "@/lib/telr-seamless";
import { isClientApiError } from "@/lib/client-api-error";
import {
  applyPaymentMethodToPricing,
  applyPaymentSummaryToBooking,
  extractApiMessage,
  getPaymentMethodAvailability,
  normalizeCheckoutPaymentMethod,
  type PaymentSummaryData,
} from "@/lib/payment-summary";
import BookingStepNav from "../booking-step-nav";

interface Step5Props {
  bookingData: BookingData;
  updateBookingData: (
    updates:
      | Partial<BookingData>
      | ((prev: BookingData) => Partial<BookingData>)
  ) => void;
  reservationId?: number | null;
  onNext: () => void;
  onPrev: () => void;
  isLoading: boolean;
  /** Hosted Telr HPP redirect (Tabby / Apple Pay / full Telr page) */
  onHostedTelrPay?: () => void | Promise<void>;
  /** Start Tamara BNPL checkout (full-page redirect) */
  onTamaraPay?: () => void | Promise<void>;
  /** Start MisPay BNPL checkout (full-page redirect) */
  onMispayPay?: () => void | Promise<void>;
  /** After Seamless pay is backend-verified as paid */
  onSeamlessPaid?: (meta: {
    paymentId?: string | null;
    reservationId: number;
  }) => void;
}

export default function Step5Payment({
  bookingData,
  updateBookingData,
  reservationId,
  onNext,
  onPrev,
  isLoading,
  onHostedTelrPay,
  onTamaraPay,
  onMispayPay,
  onSeamlessPaid,
}: Step5Props) {
  const { t, i18n } = useTranslation("booking");
  const authToken = undefined;

  const [couponInput, setCouponInput] = useState("");
  const [couponError, setCouponError] = useState("");
  const [coupons, setCoupons] = useState<any[]>([]);
  const [isCouponsLoading, setIsCouponsLoading] = useState(false);
  const [isApplyingCoupon, setIsApplyingCoupon] = useState(false);
  const [isRemovingCoupon, setIsRemovingCoupon] = useState(false);
  const [isSummaryLoading, setIsSummaryLoading] = useState(false);
  const [seamlessOpen, setSeamlessOpen] = useState(false);
  const [tamaraEnabled, setTamaraEnabled] = useState(false);
  const [mispayEnabled, setMispayEnabled] = useState(false);
  const [mispayMinAmount, setMispayMinAmount] = useState<number | null>(145);
  const [tabbyBusy, setTabbyBusy] = useState(false);

  const locale = i18n.language?.startsWith("en") ? "en" : "ar";
  const selectedPaymentMethod = normalizeCheckoutPaymentMethod(
    bookingData.paymentMethod
  );
  const showCardCheckout =
    Boolean(reservationId) && selectedPaymentMethod === "card";
  const showTabbyCheckout =
    Boolean(reservationId) && selectedPaymentMethod === "tabby";
  const showApplePayCheckout =
    Boolean(reservationId) && selectedPaymentMethod === "apple_pay";
  const showTamaraCheckout =
    Boolean(reservationId) && selectedPaymentMethod === "tamara";
  const showMispayCheckout =
    Boolean(reservationId) && selectedPaymentMethod === "mispay";

  const summaryHasTamara =
    !bookingData.paymentSummaryMethods?.length ||
    bookingData.paymentSummaryMethods.some((m) => m.type === "tamara");
  const summaryHasMispay =
    !bookingData.paymentSummaryMethods?.length ||
    bookingData.paymentSummaryMethods.some((m) => m.type === "mispay");

  const paymentMethods = [
    {
      id: "card",
      name: t("step5.cardPayment"),
      icon: <CreditCard className="w-6 h-6 text-sky" />,
      description: t("step5.cardDesc"),
      brands: true as const,
    },
    {
      id: "tabby",
      name: t("step5.tabbyPayment"),
      icon: <TabbyLogo />,
      description: t("step5.tabbyDesc"),
    },
    {
      id: "apple_pay",
      name: t("step5.applePayPayment"),
      icon: (
        <span className="inline-flex h-6 min-w-[2.25rem] items-center justify-center rounded bg-black px-1.5 text-[10px] font-semibold text-white">
          Pay
        </span>
      ),
      description: t("step5.applePayDesc"),
    },
    ...(tamaraEnabled && summaryHasTamara
      ? [
          {
            id: "tamara",
            name: t("step5.tamaraPayment"),
            icon: <TamaraLogo className="rounded-lg" />,
            description: t("step5.tamaraDesc"),
          },
        ]
      : []),
    ...(mispayEnabled && summaryHasMispay
      ? [
          {
            id: "mispay",
            name: t("step5.mispayPayment"),
            icon: <MispayLogo className="rounded-lg" />,
            description: t("step5.mispayDesc"),
          },
        ]
      : []),
    {
      id: "cash",
      name: t("step5.cash"),
      icon: <Banknote className="w-6 h-6 text-sky" />,
      description: t("step5.cashDesc"),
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
      methodId
    );
    return available && !insufficientBalance;
  };

  const getMethodDisabledReason = (methodId: string) => {
    const { available, insufficientBalance } = getPaymentMethodAvailability(
      summaryMethods,
      methodId
    );
    if (insufficientBalance) return t("step5.walletInsufficient");
    if (!available && methodId === "mispay") {
      const summaryMin = summaryMethods?.find((m) => m.type === "mispay")
        ?.min_amount;
      const min = summaryMin ?? mispayMinAmount ?? 145;
      return t("step5.mispayMinAmount", { min });
    }
    if (!available) return t("step5.methodUnavailable");
    return "";
  };

  const refreshPaymentSummary = useCallback(async () => {
    if (!reservationId) return;

    setIsSummaryLoading(true);
    try {
      const response = await ClientAPI.getPaymentSummary(
        reservationId,
        locale,
        authToken
      );
      if (response?.status === false || !response?.data) {
        if (response?.status === false) {
          toast.error(
            extractApiMessage(response, t("messages.reservationWithoutClient"))
          );
        }
        return;
      }
      updateBookingData((prev) =>
        applyPaymentSummaryToBooking(
          prev,
          response.data as PaymentSummaryData,
          prev.paymentMethod
        )
      );
    } catch (error) {
      console.error("Failed to load payment summary:", error);
    } finally {
      setIsSummaryLoading(false);
    }
  }, [reservationId, locale, authToken, updateBookingData, t]);

  useEffect(() => {
    if (bookingData.couponCode) {
      setCouponInput(bookingData.couponCode);
    }
  }, [bookingData.couponCode]);

  useEffect(() => {
    if (reservationId) {
      refreshPaymentSummary();
    }
    // Load summary once when reservation is ready
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reservationId]);

  useEffect(() => {
    let cancelled = false;
    const loadTamara = async () => {
      try {
        const response = await ClientAPI.getTamaraConfig(locale);
        const config = parseTamaraConfig(response);
        if (!cancelled) {
          setTamaraEnabled(Boolean(config?.enabled));
        }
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

  useEffect(() => {
    const loadCoupons = async () => {
      try {
        setIsCouponsLoading(true);
        const response = await ClientAPI.getCoupons(locale, undefined, authToken);
        const list = Array.isArray(response?.data) ? response.data : [];
        setCoupons(list);
      } catch (error) {
        console.error("Failed to load coupons:", error);
        setCoupons([]);
      } finally {
        setIsCouponsLoading(false);
      }
    };
    loadCoupons();
  }, [locale, authToken]);

  useEffect(() => {
    if (!bookingData.selectedPackage) return;
    if (
      bookingData.couponCode ||
      bookingData.couponId ||
      bookingData.couponType ||
      bookingData.couponValue
    ) {
      updateBookingData({
        couponCode: "",
        couponId: undefined,
        couponType: undefined,
        couponValue: undefined,
      });
    }
    setCouponInput("");
    setCouponError("");
  }, [
    bookingData.selectedPackage,
    bookingData.couponCode,
    bookingData.couponId,
    bookingData.couponType,
    bookingData.couponValue,
    updateBookingData,
  ]);

  const handlePaymentMethodChange = (method: string) => {
    if (!isMethodSelectable(method)) return;
    updateBookingData((prev) => applyPaymentMethodToPricing(prev, method));
  };

  useEffect(() => {
    if (bookingData.paymentMethod === "telr") {
      updateBookingData((prev) => applyPaymentMethodToPricing(prev, "card"));
    }
  }, [bookingData.paymentMethod, updateBookingData]);

  useEffect(() => {
    if (!bookingData.paymentSummaryMethods?.length) return;
    if (isMethodSelectable(selectedPaymentMethod)) return;

    const fallback = paymentMethods.find((method) =>
      isMethodSelectable(method.id)
    );
    if (fallback && fallback.id !== selectedPaymentMethod) {
      updateBookingData((prev) =>
        applyPaymentMethodToPricing(prev, fallback.id)
      );
    }
  }, [
    selectedPaymentMethod,
    bookingData.paymentSummaryMethods,
    updateBookingData,
  ]);

  const startTabbyPay = async () => {
    if (!reservationId || tabbyBusy) return;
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
        toast.error(t("seamless.sessionExpired"));
        return;
      }
      if (isTelrReservationNotPayableError(error)) {
        toast.error(t("messages.reservationWithoutClient"));
        return;
      }
      toast.error(
        (isClientApiError(error) && error.message) ||
          (error instanceof Error ? error.message : t("messages.paymentFailed"))
      );
    } finally {
      setTabbyBusy(false);
    }
  };

  const findCouponByCode = (code: string) =>
    coupons.find((coupon: any) => {
      const candidate = String(
        coupon?.code ?? coupon?.coupon_code ?? coupon?.name ?? ""
      ).trim();
      return candidate.toLowerCase() === code.toLowerCase();
    });

  const applyCoupon = async () => {
    if (bookingData.selectedPackage) return;

    const code = couponInput.trim();
    if (!code) {
      setCouponError(t("step5.enterCouponCode"));
      return;
    }

    if (!reservationId) {
      const message = t("step5.reservationIdMissing");
      setCouponError(message);
      toast.error(message);
      return;
    }

    let matched = findCouponByCode(code);

    if (!matched) {
      try {
        const searchResponse = await ClientAPI.getCoupons(
          locale,
          { name: code, limit: 20, page: 1 },
          authToken
        );
        const searchList = Array.isArray(searchResponse?.data)
          ? searchResponse.data
          : [];
        matched =
          searchList.find(
            (coupon: any) =>
              String(coupon?.code ?? "").toLowerCase() === code.toLowerCase()
          ) ??
          searchList.find((coupon: any) =>
            String(coupon?.code ?? coupon?.name ?? "")
              .toLowerCase()
              .includes(code.toLowerCase())
          );
      } catch {
        // Fall through to not-found handling below
      }
    }

    if (!matched?.id) {
      const message = t("step5.couponNotFound");
      setCouponError(message);
      toast.error(message);
      return;
    }

    setIsApplyingCoupon(true);
    setCouponError("");

    try {
      const applyResponse = await ClientAPI.applyCouponOnReservation(
        { reservationId, coupon_id: String(matched.id) },
        locale,
        authToken
      );

      const appliedCode = String(
        matched.code ?? matched.coupon_code ?? code
      );

      updateBookingData((prev) => ({
        ...prev,
        couponCode: appliedCode,
        couponId: String(matched.id),
      }));
      setCouponInput(appliedCode);

      const summaryResponse = await ClientAPI.getPaymentSummary(
        reservationId,
        locale,
        authToken
      );

      if (summaryResponse?.data) {
        updateBookingData((prev) =>
          applyPaymentSummaryToBooking(
            prev,
            summaryResponse.data as PaymentSummaryData,
            prev.paymentMethod
          )
        );
      }

      const successMessage = extractApiMessage(
        applyResponse,
        t("step5.couponApplied")
      );
      toast.success(successMessage);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : t("step5.couponApplyFailed");
      setCouponError(message);
      toast.error(message);
    } finally {
      setIsApplyingCoupon(false);
    }
  };

  const removeCoupon = async () => {
    if (bookingData.selectedPackage) return;

    if (!reservationId || !bookingData.couponId) {
      updateBookingData({
        couponCode: "",
        couponId: undefined,
        couponType: undefined,
        couponValue: undefined,
      });
      setCouponInput("");
      setCouponError("");
      return;
    }

    setIsRemovingCoupon(true);
    setCouponError("");

    try {
      const removeResponse = await ClientAPI.removeCouponFromReservation(
        { reservationId, coupon_id: bookingData.couponId },
        locale,
        authToken
      );

      const summaryResponse = await ClientAPI.getPaymentSummary(
        reservationId,
        locale,
        authToken
      );

      if (summaryResponse?.data) {
        updateBookingData((prev) =>
          applyPaymentSummaryToBooking(
            prev,
            summaryResponse.data as PaymentSummaryData,
            prev.paymentMethod
          )
        );
      } else {
        updateBookingData({
          couponCode: "",
          couponId: undefined,
          couponType: undefined,
          couponValue: undefined,
        });
      }

      const successMessage = extractApiMessage(
        removeResponse,
        t("step5.couponRemoved")
      );
      toast.success(successMessage);
      setCouponInput("");
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : t("step5.couponRemoveFailed");
      setCouponError(message);
      toast.error(message);
    } finally {
      setIsRemovingCoupon(false);
    }
  };

  const displayBaseAmount = bookingData.pricing.subTotal;
  const couponDiscountAmount = bookingData.pricing.couponDiscount ?? 0;
  const nationalityTax = bookingData.pricing.tax ?? 0;
  const providerDiscount = bookingData.pricing.discount ?? 0;
  const providerFees = bookingData.pricing.fees ?? 0;
  const invoiceTotal = bookingData.pricing.total;

  const packageListPrice =
    bookingData.selectedPackage &&
    Number.parseFloat(String(bookingData.selectedPackage.discount)) > 0
      ? Number.parseFloat(String(bookingData.selectedPackage.discount))
      : 0;

  const couponBusy = isApplyingCoupon || isRemovingCoupon;
  const hasAppliedCoupon =
    Boolean(bookingData.couponCode && bookingData.couponId) ||
    (bookingData.pricing.couponDiscount ?? 0) > 0;

  return (
    <div className="relative" data-tour="tour-payment" data-booking-step>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:gap-6">
      {/* Left Column - Booking Summary & Payment Methods */}
      <div className="space-y-5">
        {/* Booking Summary */}
        <div className="rounded-4xl border border-line-soft bg-white p-4 shadow-card sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-2xl bg-sky-100 text-sky-700"><Receipt className="size-5" aria-hidden /></span>
            <h2 className="text-heading-sm font-bold text-brand">{t("step5.bookingSummary")}</h2>
          </div>
          <div className="space-y-3 rounded-3xl bg-surface-subtle p-4 text-sm">
            <div className="flex items-baseline justify-between gap-4">
              <span className="text-ink-muted">{t("step5.patientName")}</span>
              <span className="text-end font-bold text-ink">
                {bookingData.selectedPatients?.[0]?.name || t("step5.patient")}
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-4">
              <span className="text-ink-muted">{t("step5.healthIssue")}</span>
              <span className="text-end font-bold text-ink">
                {bookingData.healthInfo.painLocation || t("step5.notSpecified")}
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-4">
              <span className="text-ink-muted">{t("step5.visitLocation")}</span>
              <span className="text-end font-bold text-ink">
                {bookingData.selectedLocation?.title || t("step5.notSpecified")}
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-4">
              <span className="text-ink-muted">{t("step5.appointmentsCount")}</span>
              <span className="text-end font-bold text-ink">
                {bookingData.selectedDates.length} {t("step5.appointment")}
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-4">
              <span className="text-ink-muted">{t("step5.sessionsCount")}</span>
              <span className="text-end font-bold text-ink">
                {bookingData.sessionsCount} {t("step5.session")}
              </span>
            </div>
            {bookingData.selectedPackage && (
              <div className="flex items-baseline justify-between gap-4">
                <span className="text-ink-muted">{t("step5.selectedPackage")}</span>
                <span className="text-end font-bold text-ink">
                  {bookingData.selectedPackage.name || t("step5.notSpecified")}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Payment Methods */}
        <div className="rounded-4xl border border-line-soft bg-white p-4 shadow-card sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-2xl bg-sky-100 text-sky-700"><CreditCard className="size-5" aria-hidden /></span>
            <h2 className="text-heading-sm font-bold text-brand">{t("step5.paymentMethod")}</h2>
          </div>
          <div className="space-y-3" role="radiogroup" aria-label={t("step5.paymentMethod")}>
            {paymentMethods.map((method) => {
              const selectable = isMethodSelectable(method.id);
              const disabledReason = getMethodDisabledReason(method.id);
              const isSelected = selectedPaymentMethod === method.id;

              return (
              <button
                key={method.id}
                type="button"
                onClick={() => handlePaymentMethodChange(method.id)}
                disabled={isSummaryLoading || couponBusy || !selectable}
                role="radio"
                aria-checked={isSelected}
                className={`w-full min-h-[4.5rem] p-4 rounded-3xl border-2 transition-all flex items-center gap-3 sm:gap-4 text-start focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky/30 ${
                  isSelected
                    ? "border-brand bg-sky-50 shadow-soft"
                    : selectable
                      ? "border-line-soft bg-white hover:border-sky/60"
                      : "border-line-soft bg-surface-subtle opacity-60 cursor-not-allowed"
                }`}
              >
                <span
                  className={`flex size-6 shrink-0 items-center justify-center rounded-full border-2 transition ${
                    isSelected ? "border-brand bg-brand text-white" : "border-line bg-white"
                  }`}
                  aria-hidden
                >
                  {isSelected && <Check className="size-3.5" />}
                </span>
                <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl border border-line-soft bg-white">{method.icon}</span>
                <div className="flex-1 min-w-0">
                  <span className="flex flex-wrap items-center gap-2 font-bold text-ink">
                    <span>{method.name}</span>
                    {"brands" in method && method.brands ? (
                      <AcceptedCardBrands />
                    ) : null}
                  </span>
                  {method.description && (
                    <span className="text-sm text-ink-muted block mt-0.5">
                      {method.description}
                    </span>
                  )}
                  {disabledReason && (
                    <span className="text-sm text-danger block mt-0.5">
                      {disabledReason}
                    </span>
                  )}
                </div>
              </button>
            );
            })}
          </div>
        </div>
      </div>

      {/* Right Column - Pricing & Coupon */}
      <div className="space-y-5 lg:sticky lg:top-28 lg:self-start">
        {/* Coupon Section (hidden for package bookings) */}
        {!bookingData.selectedPackage && (
          <div className="rounded-4xl border border-line-soft bg-white p-4 shadow-card sm:p-6">
            <div className="mb-5 flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-2xl bg-sky-100 text-sky-700"><Tag className="size-5" aria-hidden /></span>
              <h2 className="text-heading-sm font-bold text-brand">{t("step5.couponSection")}</h2>
            </div>
            <div className="space-y-4">
              <div className="flex min-w-0 flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => {
                    if (hasAppliedCoupon) return;
                    setCouponInput(e.target.value);
                    if (couponError) setCouponError("");
                  }}
                  placeholder={t("step5.enterCouponCode")}
                  readOnly={hasAppliedCoupon}
                  disabled={
                    couponBusy ||
                    !reservationId ||
                    isCouponsLoading ||
                    hasAppliedCoupon
                  }
                  className={`min-h-12 min-w-0 flex-1 rounded-2xl border px-4 py-3 text-start uppercase tracking-wide focus:border-sky focus:outline-none focus:ring-4 focus:ring-sky/20 disabled:bg-brand-50 ${
                    hasAppliedCoupon
                      ? "border-success/40 bg-success-soft text-success-strong"
                      : "border-line"
                  }`}
                />
                {hasAppliedCoupon ? (
                  <button
                    type="button"
                    onClick={removeCoupon}
                    disabled={isRemovingCoupon || !reservationId}
                    className="min-h-12 shrink-0 px-4 sm:px-6 py-3 border border-danger/40 text-danger font-semibold rounded-2xl hover:bg-danger-soft disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {isRemovingCoupon && (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    )}
                    {t("step5.removeCoupon")}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={applyCoupon}
                    disabled={
                      couponBusy || !reservationId || isCouponsLoading
                    }
                    className="min-h-12 shrink-0 px-4 sm:px-6 py-3 bg-brand text-white font-semibold rounded-2xl hover:bg-brand-950 disabled:bg-line disabled:text-ink-muted disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {isApplyingCoupon && (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    )}
                    {t("step5.applyCoupon")}
                  </button>
                )}
              </div>
              {hasAppliedCoupon && (
                <p className="text-sm font-medium text-success-strong">{t("step5.couponApplied")}</p>
              )}
              {couponError && (
                <p className="text-danger text-sm">{couponError}</p>
              )}
            </div>
          </div>
        )}

        {/* Pricing Summary */}
        <div className="rounded-4xl border border-line-soft bg-white p-4 shadow-card sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-2xl bg-sky-100 text-sky-700"><Gift className="size-5" aria-hidden /></span>
            <h2 className="text-heading-sm font-bold text-brand">{t("step5.invoiceSummary")}</h2>
            {isSummaryLoading && (
              <Loader2 className="w-4 h-4 animate-spin text-sky" />
            )}
          </div>
          <div className="space-y-3 rounded-3xl bg-surface-subtle p-4 text-sm">
            <div className="flex items-baseline justify-between gap-4">
              <span className="text-ink-muted">{t("step5.baseAmount")}</span>
              <span className="text-end font-bold text-ink">
                {displayBaseAmount} {t("step5.currency")}
              </span>
            </div>
            {bookingData.selectedPackage &&
              packageListPrice > displayBaseAmount && (
                <p className="text-sm text-ink-muted text-start">
                  {t("step2.insteadOf")}{" "}
                  <span className="line-through">
                    {packageListPrice} {t("step5.currency")}
                  </span>
                </p>
              )}

            {bookingData.selectedPackage && bookingData.pricing.discount > 0 && (
              <div className="flex items-baseline justify-between gap-4">
                <span className="text-ink-muted">{t("step5.packageSavings")}</span>
                <span className="text-end font-bold text-success-strong">
                  {bookingData.pricing.discount} {t("step5.currency")}
                </span>
              </div>
            )}

            {!bookingData.selectedPackage && providerDiscount > 0 && (
              <div className="flex items-baseline justify-between gap-4">
                <span className="text-ink-muted">{t("step5.paymentMethodDiscount")}</span>
                <span className="text-end font-bold text-success-strong">
                  -{providerDiscount} {t("step5.currency")}
                </span>
              </div>
            )}

            {couponDiscountAmount > 0 && (
              <div className="flex items-baseline justify-between gap-4">
                <span className="text-ink-muted">{t("step5.couponDiscount")}</span>
                <span className="text-end font-bold text-success-strong">
                  -{couponDiscountAmount} {t("step5.currency")}
                </span>
              </div>
            )}

            {nationalityTax > 0 && (
              <div className="flex items-baseline justify-between gap-4">
                <span className="text-ink-muted">{t("step5.nationalityTax")}</span>
                <span className="text-end font-bold text-ink">
                  {nationalityTax} {t("step5.currency")}
                </span>
              </div>
            )}

            {providerFees > 0 && (
              <div className="flex items-baseline justify-between gap-4">
                <span className="text-ink-muted">{t("step5.providerFees")}</span>
                <span className="text-end font-bold text-ink">
                  {providerFees} {t("step5.currency")}
                </span>
              </div>
            )}

            <div className="border-t border-dashed border-line pt-4">
              <div className="flex items-baseline justify-between gap-4">
                <span className="text-base font-bold text-ink">{t("step5.totalAmount")}</span>
                <span className="text-heading-sm font-bold text-brand">
                  {invoiceTotal} {t("step5.currency")}
                </span>
              </div>
            </div>
          </div>
        </div>

        {showCardCheckout && reservationId ? (
          <TelrSeamlessPanel
            open={seamlessOpen}
            onOpenChange={setSeamlessOpen}
            reservationId={reservationId}
            amount={invoiceTotal}
            locale={locale}
            initialMethod="card"
            methodsFilter={["card"]}
            customerEmail={
              bookingData.selectedPatients?.find((p) => p.email?.trim())
                ?.email || null
            }
            onHostedFallback={async () => {
              if (onHostedTelrPay) {
                await onHostedTelrPay();
                return;
              }
              onNext();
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
              onNext();
            }}
          />
        ) : null}

        {/* Payment Button - moved to floating nav */}
      </div>
    </div>

    <BookingStepNav
      onPrev={onPrev}
      onNext={() => {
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
        onNext();
      }}
      prevDisabled={isLoading || couponBusy || tabbyBusy}
      nextDisabled={
        !selectedPaymentMethod ||
        !isMethodSelectable(selectedPaymentMethod) ||
        isLoading ||
        couponBusy ||
        isSummaryLoading ||
        tabbyBusy
      }
        nextContent={
          isLoading || tabbyBusy ? (
            <>
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white" />
              {t("step5.processing")}
            </>
          ) : selectedPaymentMethod === "cash" ? (
            <>
              <Banknote className="w-5 h-5" />
              {t("step5.confirmCash")}
            </>
          ) : showTamaraCheckout ? (
            <>
              <TamaraLogo light />
              {t("step5.payWithTamara")}
            </>
          ) : showMispayCheckout ? (
            <>
              <MispayLogo light />
              {t("step5.payWithMispay")}
            </>
          ) : showTabbyCheckout ? (
            <>
              <TabbyLogo className="bg-white/20 [&_span:not(.sr-only)]:text-white" />
              {t("step5.payWithTabby")}
            </>
          ) : showApplePayCheckout ? (
            <>
              <span className="inline-flex h-5 items-center rounded bg-black/80 px-1.5 text-[10px] font-semibold">
                Pay
              </span>
              {t("step5.payWithApplePay")}
            </>
          ) : showCardCheckout ? (
            <>
              <CreditCard className="w-5 h-5" />
              {t("step5.payWithCard")}
            </>
          ) : (
            <>
              <CreditCard className="w-5 h-5" />
              {t("step5.confirmPayment")}
            </>
          )
        }
        nextLabel={
          selectedPaymentMethod === "cash"
            ? t("step5.confirmCash")
            : showTamaraCheckout
              ? t("step5.payWithTamara")
              : showMispayCheckout
                ? t("step5.payWithMispay")
              : showTabbyCheckout
                ? t("step5.payWithTabby")
                : showApplePayCheckout
                  ? t("step5.payWithApplePay")
                  : showCardCheckout
                    ? t("step5.payWithCard")
                    : t("step5.confirmPayment")
        }
      />
    </div>
  );
}
