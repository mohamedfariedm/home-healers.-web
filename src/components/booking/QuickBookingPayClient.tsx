"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslation } from "@/lib/i18n/client";
import { toast } from "sonner";
import { CheckCircle, Loader2 } from "lucide-react";
import ClientAPI from "@/lib/api";
import OfferPaymentPanel from "@/components/offers/booking/OfferPaymentPanel";
import { isClientApiError } from "@/lib/client-api-error";
import {
  clearCheckoutStorage,
  persistPendingPayment,
  persistReservationId,
} from "@/lib/checkout-storage";
import { GTM_EVENTS, trackEvent } from "@/lib/gtm";
import { localePath } from "@/lib/offers";
import { extractTelrRedirectUrl } from "@/lib/payment-api";
import {
  applyPaymentSummaryToBooking,
  extractApiMessage,
  type PaymentSummaryData,
} from "@/lib/payment-summary";
import {
  bookingDataFromQuickCheckout,
  clearQuickBookingCheckout,
  readQuickBookingCheckout,
} from "@/lib/quick-booking-checkout";
import {
  mapTamaraStartError,
  startTamaraCheckoutRedirect,
  TamaraAlreadyPaidError,
} from "@/lib/tamara";
import {
  mapMispayStartError,
  startMispayCheckoutRedirect,
  MispayAlreadyPaidError,
} from "@/lib/mispay";
import type { BookingData } from "@/types/booking";

type QuickBookingPayClientProps = {
  locale: string;
  reservationId: number;
};

export default function QuickBookingPayClient({
  locale,
  reservationId,
}: QuickBookingPayClientProps) {
  const { t } = useTranslation(["booking", "offers"]);
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [done, setDone] = useState(false);
  const [paying, setPaying] = useState(false);
  const [bookingData, setBookingData] = useState<BookingData | null>(null);
  const [customerEmail, setCustomerEmail] = useState<string | null>(null);

  useEffect(() => {
    const stored = readQuickBookingCheckout(reservationId);
    persistReservationId(reservationId);

    if (stored) {
      setBookingData(bookingDataFromQuickCheckout(stored));
      setCustomerEmail(stored.guest.email?.trim() || null);
      setReady(true);
      return;
    }

    // Fallback: reservation id only (e.g. refreshed page without sessionStorage)
    setBookingData({
      selectedCategory: null,
      selectedPatients: [],
      selectedService: null,
      selectedSymptoms: [],
      selectedDoctor: null,
      selectedPackage: null,
      searchFilters: {
        cityId: "",
        gender: "",
        district: "",
        specialty: "",
        experience: "",
        rating: 0,
        priceRange: [0, 1000],
      },
      selectedLocation: null,
      selectedDates: [],
      sessionsCount: 1,
      patients: [],
      healthInfo: {
        painLocation: "",
        symptoms: "",
        medicalHistory: "",
        currentMedications: "",
        allergies: "",
        notes: "",
        attachments: [],
      },
      paymentMethod: "card",
      couponCode: "",
      pricing: {
        subTotal: 0,
        fees: 0,
        tax: 0,
        discount: 0,
        couponDiscount: 0,
        total: 0,
      },
    });
    setReady(true);
  }, [reservationId]);

  const updateBookingData = useCallback(
    (
      updates:
        | Partial<BookingData>
        | ((prev: BookingData) => Partial<BookingData>),
    ) => {
      setBookingData((prev) => {
        if (!prev) return prev;
        const patch = typeof updates === "function" ? updates(prev) : updates;
        return { ...prev, ...patch };
      });
    },
    [],
  );

  const startHostedTelrPay = async () => {
    const isApplePay = bookingData?.paymentMethod === "apple_pay";
    persistReservationId(reservationId);
    persistPendingPayment({
      reservationId,
      provider: "telr",
      method: isApplePay ? "apple_pay" : "hpp",
    });
    const telrResponse = await ClientAPI.payReservationWithTelr(
      reservationId,
      locale,
    );
    trackEvent(GTM_EVENTS.RESERVATION_PAYMENT, {
      reservation_id: reservationId,
      payment_method: isApplePay ? "apple_pay" : "telr",
      source: "quick_booking",
      checkout: "hosted",
    });
    router.push(extractTelrRedirectUrl(telrResponse));
  };

  const startTamaraPay = async () => {
    persistReservationId(reservationId);
    try {
      trackEvent(GTM_EVENTS.RESERVATION_PAYMENT, {
        reservation_id: reservationId,
        payment_method: "tamara",
        source: "quick_booking",
        checkout: "tamara",
      });
      await startTamaraCheckoutRedirect({
        reservationId,
        locale,
        customerEmail: customerEmail || undefined,
      });
    } catch (error: unknown) {
      if (error instanceof TamaraAlreadyPaidError) {
        clearQuickBookingCheckout();
        router.push(
          `/${locale}/success/${encodeURIComponent(String(reservationId))}`,
        );
        return;
      }
      throw new Error(
        mapTamaraStartError(error, {
          alreadyPaid: t("tamara.alreadyPaid"),
          inProgress: t("tamara.paymentInProgress"),
          rejected:
            (isClientApiError(error) && error.message) || t("tamara.rejected"),
          unavailable: t("tamara.unavailable"),
          fallback: t("messages.paymentFailed"),
        }),
      );
    }
  };

  const startMispayPay = async () => {
    persistReservationId(reservationId);
    try {
      trackEvent(GTM_EVENTS.RESERVATION_PAYMENT, {
        reservation_id: reservationId,
        payment_method: "mispay",
        source: "quick_booking",
        checkout: "mispay",
      });
      await startMispayCheckoutRedirect({
        reservationId,
        locale,
        customerEmail: customerEmail || undefined,
      });
    } catch (error: unknown) {
      if (error instanceof MispayAlreadyPaidError) {
        clearQuickBookingCheckout();
        router.push(
          `/${locale}/success/${encodeURIComponent(String(reservationId))}`,
        );
        return;
      }
      throw new Error(
        mapMispayStartError(error, {
          alreadyPaid: t("mispay.alreadyPaid"),
          inProgress: t("mispay.paymentInProgress"),
          rejected:
            (isClientApiError(error) && error.message) || t("mispay.rejected"),
          unavailable: t("mispay.unavailable"),
          outOfRange:
            (isClientApiError(error) && error.message) || t("mispay.outOfRange"),
          fallback: t("messages.paymentFailed"),
        }),
      );
    }
  };

  const handleSeamlessPaid = (meta: {
    paymentId?: string | null;
    reservationId: number;
  }) => {
    trackEvent(GTM_EVENTS.RESERVATION_PAYMENT, {
      reservation_id: meta.reservationId,
      payment_method: "telr",
      source: "quick_booking",
      checkout: "seamless",
    });
    clearQuickBookingCheckout();
    clearCheckoutStorage();
    const ref = meta.paymentId || String(meta.reservationId);
    router.push(`/${locale}/success/${encodeURIComponent(ref)}`);
  };

  const handlePay = async () => {
    if (!bookingData) return;
    setPaying(true);
    try {
      persistReservationId(reservationId);

      const summaryResponse = await ClientAPI.getPaymentSummary(
        reservationId,
        locale,
      );
      if (summaryResponse?.data) {
        updateBookingData((prev) =>
          applyPaymentSummaryToBooking(
            prev,
            summaryResponse.data as PaymentSummaryData,
            prev.paymentMethod,
          ),
        );
      }

      if (bookingData.paymentMethod === "cash") {
        const cashResponse = await ClientAPI.payReservationWithCash(
          reservationId,
          locale,
        );
        updateBookingData({
          paymentMethod: "cash",
          paymentStatus: "cash_pending",
        });
        clearQuickBookingCheckout();
        clearCheckoutStorage();
        trackEvent(GTM_EVENTS.RESERVATION_PAYMENT, {
          reservation_id: reservationId,
          payment_method: "cash",
          source: "quick_booking",
        });
        toast.success(
          extractApiMessage(cashResponse, t("messages.cashPendingConfirmed")),
        );
        setDone(true);
      } else if (bookingData.paymentMethod === "tamara") {
        await startTamaraPay();
      } else if (bookingData.paymentMethod === "mispay") {
        await startMispayPay();
      } else {
        await startHostedTelrPay();
      }
    } catch (error: unknown) {
      toast.error(
        error instanceof Error ? error.message : t("messages.paymentFailed"),
      );
    } finally {
      setPaying(false);
    }
  };

  if (!ready || !bookingData) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="size-8 animate-spin text-brand" />
      </div>
    );
  }

  if (done) {
    return (
      <div className="mx-auto w-full max-w-xl px-4 py-16 text-center">
        <div className="mx-auto mb-6 flex size-20 items-center justify-center rounded-full bg-success-soft">
          <CheckCircle className="size-10 text-success" />
        </div>
        <h1 className="mb-3 text-2xl font-bold text-brand">
          {t("step6.title")}
        </h1>
        <p className="mb-6 text-ink-soft">{t("step6.cashPendingMessage")}</p>
        <p className="mb-8 font-semibold text-ink">
          {t("step6.reservationNumber")}: HH-{reservationId}
        </p>
        <Link
          href={localePath(locale, "/")}
          className="inline-flex h-12 items-center rounded-2xl bg-brand shadow-cta transition hover:bg-brand-950 px-6 font-semibold text-white"
        >
          {t("step6.goHome")}
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full min-w-0 max-w-[1280px] px-4 pb-16 pt-4 sm:px-6 sm:pt-8 lg:px-8">
      <nav className="mb-5 text-sm text-ink-soft">
        <Link
          href={localePath(locale, "/booking")}
          className="inline-flex items-center rounded-full bg-white px-3 py-1.5 shadow-xs hover:text-primary"
        >
          ← {t("step1.quickBooking") || "Quick booking"}
        </Link>
      </nav>

      <section className="mb-5 rounded-[28px] border border-line-soft bg-white p-5 shadow-[0_12px_40px_rgba(20,48,135,0.06)] sm:p-6">
        <p className="mb-1 text-sm font-semibold uppercase tracking-wide text-brand">
          {t("step5.title")}
        </p>
        <h1 className="text-2xl font-bold text-ink">
          {t("step1.quickBooking")}
        </h1>
        <p className="mt-1 text-sm text-ink-soft">HH-{reservationId}</p>
      </section>

      <OfferPaymentPanel
        locale={locale}
        reservationId={reservationId}
        bookingData={bookingData}
        updateBookingData={updateBookingData}
        onPay={handlePay}
        isPaying={paying}
        customerEmail={customerEmail}
        onHostedTelrPay={async () => {
          setPaying(true);
          try {
            await startHostedTelrPay();
          } catch (error: unknown) {
            toast.error(
              error instanceof Error
                ? error.message
                : t("messages.paymentFailed"),
            );
          } finally {
            setPaying(false);
          }
        }}
        onTamaraPay={async () => {
          setPaying(true);
          try {
            await startTamaraPay();
          } catch (error: unknown) {
            toast.error(
              error instanceof Error
                ? error.message
                : t("messages.paymentFailed"),
            );
          } finally {
            setPaying(false);
          }
        }}
        onMispayPay={async () => {
          setPaying(true);
          try {
            await startMispayPay();
          } catch (error: unknown) {
            toast.error(
              error instanceof Error
                ? error.message
                : t("messages.paymentFailed"),
            );
          } finally {
            setPaying(false);
          }
        }}
        onSeamlessPaid={handleSeamlessPaid}
      />
    </div>
  );
}
