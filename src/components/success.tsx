"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle,
  Calendar,
  User,
  MapPin,
  CreditCard,
  Download,
  Home,
  Loader2,
} from "lucide-react";
import type { BookingData } from "@/types/booking";
import { toast } from "sonner";
import { useLocalStorage } from "@/Hooks/use-local-storage";
import { useRouter } from "next/navigation";
import {
  clearCheckoutStorage,
  clearPendingPayment,
  getPersistedPendingPayment,
  getPersistedReservationId,
} from "@/lib/checkout-storage";
import {
  pollTamaraOutcome,
  resolveTamaraCheckoutContext,
  tamaraResultPath,
} from "@/lib/tamara";
import {
  pollMispayOutcome,
  resolveMispayCheckoutContext,
  mispayResultPath,
} from "@/lib/mispay";
import { pollTelrReturnOutcome } from "@/lib/telr-seamless";
import { useTranslation } from "@/lib/i18n/client";

type PaymentSuccessProps = {
  orderRef?: string;
};

const POLL_ATTEMPTS = 12;
const POLL_MS = 2500;

type ViewState = "checking" | "confirming" | "paid" | "review";

export default function PaymentSuccess({ orderRef }: PaymentSuccessProps) {
  const router = useRouter();
  const { t, i18n } = useTranslation("booking");
  const locale = i18n.language?.startsWith("en") ? "en" : "ar";
  const [bookingData] = useLocalStorage<BookingData>("bookingData", {} as BookingData);
  const [reservationId, setReservationId] = useState<number | null>(null);
  const [view, setView] = useState<ViewState>("checking");

  useEffect(() => {
    const verifyPayment = async () => {
      const { reservationId: persistedId, pending, isTamara } =
        resolveTamaraCheckoutContext();
      const { isMispay } = resolveMispayCheckoutContext();
      const fallbackId = persistedId ?? getPersistedReservationId();
      if (!fallbackId) {
        toast.error(t("messages.reservationIdMissing"));
        router.push("/");
        return;
      }

      setReservationId(fallbackId);

      try {
        if (isMispay || pending?.provider === "mispay") {
          const result = await pollMispayOutcome({
            reservationId: fallbackId,
            locale,
            attemptId: pending?.attemptId,
            attempts: POLL_ATTEMPTS,
            intervalMs: POLL_MS,
            stopOnTerminal: true,
          });

          if (result.outcome === "paid") {
            setView(result.verify?.needs_review ? "review" : "paid");
            clearPendingPayment();
            clearCheckoutStorage();
            return;
          }

          if (result.outcome === "cancelled") {
            router.replace(
              mispayResultPath(
                locale,
                "canceled",
                orderRef ?? pending?.orderId ?? String(fallbackId)
              )
            );
            return;
          }

          if (
            result.outcome === "failed" ||
            result.outcome === "expired"
          ) {
            router.replace(
              mispayResultPath(
                locale,
                "failed",
                orderRef ?? pending?.orderId ?? String(fallbackId)
              )
            );
            return;
          }

          setView("confirming");
          toast.message(t("paymentReturn.confirmingMessage"));
          return;
        }

        if (isTamara || pending?.provider === "tamara") {
          const result = await pollTamaraOutcome({
            reservationId: fallbackId,
            locale,
            attemptId: pending?.attemptId,
            attempts: POLL_ATTEMPTS,
            intervalMs: POLL_MS,
            stopOnTerminal: true,
          });

          if (result.outcome === "paid") {
            setView("paid");
            clearPendingPayment();
            clearCheckoutStorage();
            return;
          }

          if (result.outcome === "cancelled") {
            router.replace(
              tamaraResultPath(
                locale,
                "canceled",
                orderRef ?? pending?.orderId ?? String(fallbackId)
              )
            );
            return;
          }

          if (
            result.outcome === "failed" ||
            result.outcome === "expired"
          ) {
            router.replace(
              tamaraResultPath(
                locale,
                "failed",
                orderRef ?? pending?.orderId ?? String(fallbackId)
              )
            );
            return;
          }

          // Still pending / unavailable — never treat as failed from URL alone.
          setView("confirming");
          toast.message(t("paymentReturn.confirmingMessage"));
          return;
        }

        // Telr Card / Tabby / HPP — URL is not authoritative.
        const telrOutcome = await pollTelrReturnOutcome({
          reservationId: fallbackId,
          locale,
          attemptId: pending?.attemptId,
          attempts: POLL_ATTEMPTS,
          intervalMs: POLL_MS,
        });

        if (telrOutcome === "paid") {
          setView("paid");
          clearPendingPayment();
          clearCheckoutStorage();
          return;
        }

        if (telrOutcome === "unpaid") {
          router.replace(
            `/${locale}/failed/${encodeURIComponent(orderRef ?? String(fallbackId))}`
          );
          return;
        }

        // Pending / unavailable — keep confirming; do not force failed from URL alone.
        setView("confirming");
        toast.message(t("paymentReturn.confirmingMessage"));
      } catch (error) {
        console.error("Failed to verify payment:", error);
        toast.error(t("paymentReturn.verifyFailed"));
        setView("confirming");
      }
    };

    void verifyPayment();
  }, [locale, orderRef, router, t]);

  const handleDownloadReceipt = async () => {
    if (!bookingData?.pricing) return;
    try {
      const { downloadBookingReceipt } = await import("./success-receipt-pdf");
      await downloadBookingReceipt(bookingData, reservationId);
    } catch (error) {
      console.error("Error generating PDF:", error);
      toast.error(t("step6.pdfError"));
    }
  };

  const handleGoHome = () => {
    clearCheckoutStorage();
    router.push("/");
  };

  const handleRefreshStatus = async () => {
    const pending = getPersistedPendingPayment();
    const id = reservationId ?? getPersistedReservationId();
    if (!id) return;
    setView("checking");
    try {
      if (pending?.provider === "mispay") {
        const result = await pollMispayOutcome({
          reservationId: id,
          locale,
          attemptId: pending?.attemptId,
          attempts: 4,
          intervalMs: POLL_MS,
          stopOnTerminal: true,
        });
        if (result.outcome === "paid") {
          setView(result.verify?.needs_review ? "review" : "paid");
          clearPendingPayment();
          clearCheckoutStorage();
          return;
        }
        if (result.outcome === "cancelled") {
          router.replace(
            mispayResultPath(locale, "canceled", orderRef ?? pending?.orderId)
          );
          return;
        }
        if (result.outcome === "failed" || result.outcome === "expired") {
          router.replace(
            mispayResultPath(locale, "failed", orderRef ?? pending?.orderId)
          );
          return;
        }
        setView("confirming");
        toast.message(t("paymentReturn.confirmingMessage"));
        return;
      }

      if (pending?.provider === "tamara") {
        const result = await pollTamaraOutcome({
          reservationId: id,
          locale,
          attemptId: pending?.attemptId,
          attempts: 4,
          intervalMs: POLL_MS,
          stopOnTerminal: true,
        });
        if (result.outcome === "paid") {
          setView("paid");
          clearPendingPayment();
          clearCheckoutStorage();
          return;
        }
        if (result.outcome === "cancelled") {
          router.replace(
            tamaraResultPath(locale, "canceled", orderRef ?? pending?.orderId)
          );
          return;
        }
        if (result.outcome === "failed" || result.outcome === "expired") {
          router.replace(
            tamaraResultPath(locale, "failed", orderRef ?? pending?.orderId)
          );
          return;
        }
        setView("confirming");
        toast.message(t("paymentReturn.confirmingMessage"));
        return;
      }

      const telrOutcome = await pollTelrReturnOutcome({
        reservationId: id,
        locale,
        attemptId: pending?.attemptId,
        attempts: 4,
        intervalMs: POLL_MS,
      });
      if (telrOutcome === "paid") {
        setView("paid");
        clearPendingPayment();
        clearCheckoutStorage();
        return;
      }
      if (telrOutcome === "unpaid") {
        router.replace(
          `/${locale}/failed/${encodeURIComponent(orderRef ?? String(id))}`
        );
        return;
      }
      setView("confirming");
      toast.message(t("paymentReturn.confirmingMessage"));
    } catch {
      setView("confirming");
      toast.error(t("paymentReturn.verifyFailed"));
    }
  };

  const hasBookingDetails =
    bookingData &&
    Object.keys(bookingData).length > 0 &&
    bookingData.selectedPatients?.length;

  if (view === "review") {
    return (
      <div className="bg-ice-gradient px-4 pb-20 pt-10 sm:px-6 sm:pt-16">
        <div className="mx-auto max-w-lg space-y-6">
          <div className="rounded-4xl border border-line-soft bg-white px-6 py-10 text-center shadow-card animate-fade-up sm:px-12 sm:py-12">
            <span className="mx-auto mb-6 inline-flex size-20 items-center justify-center rounded-full bg-warning-soft ring-8 ring-warning/10">
              <CheckCircle className="size-10 text-warning" aria-hidden />
            </span>
            <h1 className="mb-3 text-balance text-heading font-bold text-brand sm:text-heading-lg">
              {t("mispay.underReviewTitle")}
            </h1>
            <p className="mx-auto mb-6 max-w-lg text-pretty text-body-lg text-ink-soft">
              {t("mispay.underReviewMessage")}
            </p>
            <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-warning/25 bg-warning-soft px-5 py-3">
              <span className="font-medium text-warning-strong">{t("step6.reservationNumber")}:</span>
              <span dir="ltr" className="font-bold tracking-wide text-warning-strong">HH-{reservationId}</span>
            </div>
            {orderRef && (
              <p className="mt-3 text-sm text-ink-muted">
                {t("paymentReturn.orderRef")}: <span dir="ltr">{orderRef}</span>
              </p>
            )}
          </div>
          <div className="flex justify-center">
            <button
              type="button"
              onClick={handleGoHome}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-brand px-7 font-semibold text-white shadow-cta transition hover:bg-brand-950 active:scale-[0.98]"
            >
              <Home className="size-5" aria-hidden />
              {t("step6.goHome")}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (view === "checking" || view === "confirming") {
    return (
      <div className="flex min-h-[80vh] items-center bg-ice-gradient px-4 py-16">
        <div className="mx-auto flex w-full max-w-lg flex-col items-center gap-4 rounded-4xl border border-line-soft bg-white px-6 py-10 text-center shadow-card animate-fade-up sm:px-10">
          <span className="inline-flex size-16 items-center justify-center rounded-full bg-brand-100 ring-8 ring-brand-50">
            <Loader2 className="size-8 animate-spin text-brand" aria-hidden />
          </span>
          <h1 className="text-heading-sm font-bold text-brand" aria-live="polite">
            {t("paymentReturn.confirmingTitle")}
          </h1>
          <p className="text-pretty text-ink-soft">{t("paymentReturn.confirmingMessage")}</p>
          {view === "confirming" && (
            <button
              type="button"
              onClick={() => void handleRefreshStatus()}
              className="mt-2 inline-flex min-h-12 items-center justify-center rounded-2xl border border-line px-6 font-semibold text-brand transition hover:border-brand hover:bg-brand-50"
            >
              {t("paymentReturn.refreshStatus")}
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-ice-gradient px-4 pb-20 pt-10 sm:px-6 sm:pt-16">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="relative overflow-hidden rounded-4xl border border-line-soft bg-white px-6 py-10 text-center shadow-card animate-fade-up sm:px-12 sm:py-12">
          <div aria-hidden className="pointer-events-none absolute -top-24 start-1/2 size-72 -translate-x-1/2 rounded-full bg-success/10 blur-3xl rtl:translate-x-1/2" />
          <span className="relative mx-auto mb-6 inline-flex size-20 items-center justify-center rounded-full bg-success-soft ring-8 ring-success/10">
            <CheckCircle className="size-10 text-success" aria-hidden />
          </span>
          <h1 className="relative mb-3 text-balance text-heading font-bold text-brand sm:text-heading-lg">
            {t("paymentReturn.successTitle")}
          </h1>
          <p className="relative mx-auto mb-6 max-w-lg text-pretty text-body-lg text-ink-soft">
            {t("paymentReturn.successMessage")}
          </p>
          <div className="relative inline-flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-success/25 bg-success-soft px-5 py-3">
            <span className="font-medium text-success-strong">{t("step6.reservationNumber")}:</span>
            <span dir="ltr" className="font-bold tracking-wide text-success-strong">HH-{reservationId}</span>
          </div>
          {orderRef && (
            <p className="relative mt-3 text-sm text-ink-muted">
              {t("paymentReturn.orderRef")}: <span dir="ltr">{orderRef}</span>
            </p>
          )}
        </div>

        {hasBookingDetails && (
          <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-2">
            <div className="rounded-3xl border border-line-soft bg-white p-5 shadow-soft sm:p-6">
              <h2 className="mb-4 flex items-center gap-3 text-heading-sm font-bold text-brand">
                <span className="inline-flex size-10 items-center justify-center rounded-2xl bg-sky-50 text-brand">
                  <User className="size-5" aria-hidden />
                </span>
                {t("step6.bookingDetails")}
              </h2>
              <div className="flex items-center justify-between gap-4 rounded-2xl bg-surface-subtle p-3">
                <span className="text-ink-soft">{t("step5.patientName")}</span>
                <span className="text-end font-bold text-ink">
                  {bookingData.selectedPatients?.map((p) => p.name).join(", ")}
                </span>
              </div>
            </div>

            <div className="rounded-3xl border border-line-soft bg-white p-5 shadow-soft sm:p-6">
              <h2 className="mb-4 flex items-center gap-3 text-heading-sm font-bold text-brand">
                <span className="inline-flex size-10 items-center justify-center rounded-2xl bg-sky-50 text-brand">
                  <MapPin className="size-5" aria-hidden />
                </span>
                {t("step6.locationAndSchedule")}
              </h2>
              <div className="space-y-3">
                <p className="rounded-2xl bg-surface-subtle p-3 font-medium text-ink">
                  {bookingData.selectedLocation?.title || t("step5.notSpecified")}
                </p>
                <ul className="space-y-2">
                  {bookingData.selectedDates?.map((dateTime, index) => (
                    <li key={index} className="flex items-center gap-2 text-sm text-ink-soft">
                      <Calendar className="size-4 shrink-0 text-sky-700" aria-hidden />
                      <span>{dateTime.date}</span>
                      <span aria-hidden>·</span>
                      <span>{dateTime.time}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="rounded-3xl border border-line-soft bg-white p-5 shadow-soft sm:p-6 lg:col-span-2">
              <h2 className="mb-4 flex items-center gap-3 text-heading-sm font-bold text-brand">
                <span className="inline-flex size-10 items-center justify-center rounded-2xl bg-sky-50 text-brand">
                  <CreditCard className="size-5" aria-hidden />
                </span>
                {t("step6.paymentSummary")}
              </h2>
              <p className="flex items-center gap-2 rounded-2xl border border-success/25 bg-success-soft p-4 text-sm font-medium text-success-strong">
                <CheckCircle className="size-5 shrink-0" aria-hidden />
                <span>
                  {t("step6.paymentSuccess")} {t("step6.via")}{" "}
                  {bookingData.paymentMethod === "tamara"
                    ? t("step5.tamaraPayment")
                    : bookingData.paymentMethod === "mispay"
                      ? t("step5.mispayPayment")
                      : t("step5.telrPayment")}
                </span>
              </p>
            </div>
          </div>
        )}

        <div className="flex flex-col justify-center gap-3 sm:flex-row">
          {hasBookingDetails && (
            <button
              type="button"
              onClick={handleDownloadReceipt}
              data-gtm-event="receipt_download"
              data-gtm-location="payment_success"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-line bg-white px-7 font-semibold text-brand transition hover:border-brand hover:bg-brand-50"
            >
              <Download className="size-5" aria-hidden />
              {t("step6.downloadReceipt")}
            </button>
          )}
          <button
            type="button"
            onClick={handleGoHome}
            data-gtm-event="go_home_click"
            data-gtm-location="payment_success"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-brand px-7 font-semibold text-white shadow-cta transition hover:bg-brand-950 active:scale-[0.98]"
          >
            <Home className="size-5" aria-hidden />
            {t("step6.goHome")}
          </button>
        </div>
      </div>
    </div>
  );
}
