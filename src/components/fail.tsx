"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Home, RefreshCw, User, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useLocalStorage } from "@/Hooks/use-local-storage";
import { useRouter } from "next/navigation";
import type { BookingData } from "@/types/booking";
import ClientAPI from "@/lib/api";
import { extractTelrRedirectUrl } from "@/lib/payment-api";
import {
  clearPendingPayment,
  getPersistedPendingPayment,
  getPersistedReservationId,
  persistPendingPayment,
} from "@/lib/checkout-storage";
import {
  mapTamaraStartError,
  pollTamaraOutcome,
  resolveTamaraCheckoutContext,
  startTamaraCheckoutRedirect,
  tamaraResultPath,
  TamaraAlreadyPaidError,
} from "@/lib/tamara";
import {
  mapMispayStartError,
  pollMispayOutcome,
  resolveMispayCheckoutContext,
  startMispayCheckoutRedirect,
  mispayResultPath,
  MispayAlreadyPaidError,
} from "@/lib/mispay";
import {
  isPaymentInProgressError,
  isTelrAlreadyPaidError,
  isTelrReservationNotPayableError,
  isTelrSessionExpiredError,
  pollTelrReturnOutcome,
  startTabbyHostedRedirect,
  verifyTelrReturnOutcome,
} from "@/lib/telr-seamless";
import { useTranslation } from "@/lib/i18n/client";

type PaymentFailProps = {
  orderRef?: string;
};

type ViewState = "checking" | "confirming" | "failed";

export default function PaymentFail({ orderRef }: PaymentFailProps) {
  const router = useRouter();
  const { t, i18n } = useTranslation("booking");
  const locale = i18n.language?.startsWith("en") ? "en" : "ar";
  const [bookingData] = useLocalStorage<BookingData>("bookingData", {} as BookingData);
  const [reservationId, setReservationId] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [view, setView] = useState<ViewState>("checking");
  const [isTamaraFlow, setIsTamaraFlow] = useState(false);
  const [isMispayFlow, setIsMispayFlow] = useState(false);
  const [isTelrTabbyFlow, setIsTelrTabbyFlow] = useState(false);
  const [retryBlocked, setRetryBlocked] = useState(false);

  useEffect(() => {
    const checkMaybePaid = async () => {
      const { reservationId: persistedId, pending, isTamara } =
        resolveTamaraCheckoutContext();
      const { isMispay } = resolveMispayCheckoutContext();
      const id = persistedId ?? getPersistedReservationId();
      if (!id) {
        toast.error(t("messages.reservationIdMissing"));
        router.push("/");
        return;
      }
      setReservationId(id);
      setIsTamaraFlow(isTamara);
      setIsMispayFlow(isMispay);
      setIsTelrTabbyFlow(pending?.provider === "telr" && pending?.method === "tabby");

      try {
        if (isMispay) {
          const result = await pollMispayOutcome({
            reservationId: id,
            locale,
            attemptId: pending?.attemptId,
            attempts: 3,
            intervalMs: 2000,
            stopOnTerminal: true,
          });

          if (result.outcome === "paid") {
            clearPendingPayment();
            router.replace(
              mispayResultPath(
                locale,
                "success",
                orderRef ?? pending?.orderId ?? String(id)
              )
            );
            return;
          }

          if (result.outcome === "cancelled") {
            router.replace(
              mispayResultPath(
                locale,
                "canceled",
                orderRef ?? pending?.orderId ?? String(id)
              )
            );
            return;
          }

          if (
            result.outcome === "pending" ||
            result.outcome === "unavailable" ||
            result.outcome === "unknown"
          ) {
            setView("confirming");
            setRetryBlocked(true);
            toast.message(t("paymentReturn.confirmingMessage"));
            return;
          }

          setView("failed");
          return;
        }

        if (isTamara) {
          const result = await pollTamaraOutcome({
            reservationId: id,
            locale,
            attemptId: pending?.attemptId,
            attempts: 3,
            intervalMs: 2000,
            stopOnTerminal: true,
          });

          if (result.outcome === "paid") {
            clearPendingPayment();
            router.replace(
              tamaraResultPath(
                locale,
                "success",
                orderRef ?? pending?.orderId ?? String(id)
              )
            );
            return;
          }

          if (result.outcome === "cancelled") {
            router.replace(
              tamaraResultPath(
                locale,
                "canceled",
                orderRef ?? pending?.orderId ?? String(id)
              )
            );
            return;
          }

          if (
            result.outcome === "pending" ||
            result.outcome === "unavailable" ||
            result.outcome === "unknown"
          ) {
            setView("confirming");
            setRetryBlocked(true);
            toast.message(t("paymentReturn.confirmingMessage"));
            return;
          }

          setView("failed");
          return;
        }

        const telrOutcome = await pollTelrReturnOutcome({
          reservationId: id,
          locale,
          attemptId: pending?.attemptId,
          attempts: 3,
          intervalMs: 2000,
        });

        if (telrOutcome === "paid") {
          clearPendingPayment();
          router.replace(
            `/${locale}/success/${encodeURIComponent(orderRef ?? String(id))}`
          );
          return;
        }

        if (telrOutcome === "pending" || telrOutcome === "unavailable") {
          setView("confirming");
          setRetryBlocked(true);
          toast.message(t("paymentReturn.confirmingMessage"));
          return;
        }

        setRetryBlocked(false);
        setView("failed");
      } catch (error) {
        console.error("Failed payment re-check:", error);
        setView("failed");
      }
    };

    void checkMaybePaid();
  }, [locale, orderRef, router, t]);

  const handleRefreshStatus = async () => {
    if (!reservationId) return;
    const pending = getPersistedPendingPayment();
    setView("checking");
    try {
      if (pending?.provider === "mispay" || isMispayFlow) {
        const result = await pollMispayOutcome({
          reservationId,
          locale,
          attemptId: pending?.attemptId,
          attempts: 4,
          intervalMs: 2000,
          stopOnTerminal: true,
        });
        if (result.outcome === "paid") {
          clearPendingPayment();
          router.replace(
            mispayResultPath(
              locale,
              "success",
              orderRef ?? pending?.orderId ?? String(reservationId)
            )
          );
          return;
        }
        if (result.outcome === "cancelled") {
          router.replace(
            mispayResultPath(
              locale,
              "canceled",
              orderRef ?? pending?.orderId ?? String(reservationId)
            )
          );
          return;
        }
        if (
          result.outcome === "pending" ||
          result.outcome === "unavailable" ||
          result.outcome === "unknown"
        ) {
          setRetryBlocked(true);
          setView("confirming");
          return;
        }
        setRetryBlocked(false);
        setView("failed");
        return;
      }

      if (pending?.provider === "tamara" || isTamaraFlow) {
        const result = await pollTamaraOutcome({
          reservationId,
          locale,
          attemptId: pending?.attemptId,
          attempts: 4,
          intervalMs: 2000,
          stopOnTerminal: true,
        });
        if (result.outcome === "paid") {
          clearPendingPayment();
          router.replace(
            tamaraResultPath(
              locale,
              "success",
              orderRef ?? pending?.orderId ?? String(reservationId)
            )
          );
          return;
        }
        if (result.outcome === "cancelled") {
          router.replace(
            tamaraResultPath(
              locale,
              "canceled",
              orderRef ?? pending?.orderId ?? String(reservationId)
            )
          );
          return;
        }
        if (
          result.outcome === "pending" ||
          result.outcome === "unavailable" ||
          result.outcome === "unknown"
        ) {
          setRetryBlocked(true);
          setView("confirming");
          return;
        }
        setRetryBlocked(false);
        setView("failed");
        return;
      }

      const telrOutcome = await pollTelrReturnOutcome({
        reservationId,
        locale,
        attemptId: pending?.attemptId,
        attempts: 4,
        intervalMs: 2000,
      });
      if (telrOutcome === "paid") {
        clearPendingPayment();
        router.replace(
          `/${locale}/success/${encodeURIComponent(orderRef ?? String(reservationId))}`
        );
        return;
      }
      if (telrOutcome === "pending" || telrOutcome === "unavailable") {
        setRetryBlocked(true);
        setView("confirming");
        return;
      }
      setRetryBlocked(false);
      setView("failed");
    } catch {
      setView("confirming");
      toast.error(t("paymentReturn.verifyFailed"));
    }
  };

  const handleRetryPayment = async () => {
    if (!reservationId || retryBlocked) {
      if (retryBlocked) {
        toast.message(t("seamless.paymentInProgress"));
      } else {
        toast.error(t("messages.reservationIdMissing"));
      }
      return;
    }

    try {
      setIsLoading(true);
      const precheck = await verifyTelrReturnOutcome(
        reservationId,
        locale,
        getPersistedPendingPayment()?.attemptId
      );
      if (precheck === "paid") {
        router.replace(
          `/${locale}/success/${encodeURIComponent(orderRef ?? String(reservationId))}`
        );
        return;
      }
      if (precheck === "pending") {
        setRetryBlocked(true);
        setView("confirming");
        toast.message(t("seamless.paymentInProgress"));
        return;
      }

      await ClientAPI.getPaymentSummary(reservationId, locale);
      const pending = getPersistedPendingPayment();
      if (isMispayFlow || pending?.provider === "mispay") {
        await startMispayCheckoutRedirect({
          reservationId,
          locale,
        });
        return;
      }

      if (isTamaraFlow || pending?.provider === "tamara") {
        await startTamaraCheckoutRedirect({
          reservationId,
          locale,
        });
        return;
      }

      if (isTelrTabbyFlow || pending?.method === "tabby") {
        const { redirectUrl } = await startTabbyHostedRedirect({
          reservationId,
          locale,
          previous: pending,
        });
        window.location.assign(redirectUrl);
        return;
      }

      persistPendingPayment({
        reservationId,
        provider: "telr",
        method: "hpp",
      });
      const response = await ClientAPI.payReservationWithTelr(
        reservationId,
        locale
      );
      const redirectUrl = extractTelrRedirectUrl(response);
      router.push(redirectUrl);
    } catch (error: unknown) {
      console.error("Retry Payment Error:", error);
      if (
        error instanceof TamaraAlreadyPaidError ||
        error instanceof MispayAlreadyPaidError ||
        isTelrAlreadyPaidError(error)
      ) {
        router.replace(
          `/${locale}/success/${encodeURIComponent(orderRef ?? String(reservationId))}`
        );
        return;
      }
      if (isPaymentInProgressError(error)) {
        setRetryBlocked(true);
        setView("confirming");
        toast.error(t("seamless.paymentInProgress"));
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
      if (isMispayFlow || getPersistedPendingPayment()?.provider === "mispay") {
        const message = mapMispayStartError(error, {
          alreadyPaid: t("mispay.alreadyPaid"),
          inProgress: t("mispay.paymentInProgress"),
          rejected: t("mispay.rejected"),
          unavailable: t("mispay.unavailable"),
          outOfRange: t("mispay.outOfRange"),
          fallback: t("messages.paymentFailed"),
        });
        toast.error(message);
        return;
      }
      if (isTamaraFlow || getPersistedPendingPayment()?.provider === "tamara") {
        const message = mapTamaraStartError(error, {
          alreadyPaid: t("tamara.alreadyPaid"),
          inProgress: t("tamara.paymentInProgress"),
          rejected: t("tamara.rejected"),
          unavailable: t("tamara.unavailable"),
          fallback: t("messages.paymentFailed"),
        });
        toast.error(message);
        return;
      }
      const message =
        error instanceof Error ? error.message : t("messages.paymentFailed");
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoHome = () => {
    router.push("/");
  };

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
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="rounded-4xl border border-line-soft bg-white px-6 py-10 text-center shadow-card animate-fade-up sm:px-12 sm:py-12">
          <span className="mx-auto mb-6 inline-flex size-20 items-center justify-center rounded-full bg-danger-soft ring-8 ring-danger/10">
            <AlertTriangle className="size-10 text-danger" aria-hidden />
          </span>
          <h1 className="mb-3 text-balance text-heading font-bold text-brand sm:text-heading-lg">
            {t("paymentReturn.failTitle")}
          </h1>
          <p className="mx-auto mb-6 max-w-lg text-pretty text-body-lg text-ink-soft">
            {t("paymentReturn.failMessage")}
          </p>
          {reservationId && (
            <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-danger/25 bg-danger-soft px-5 py-3">
              <span className="font-medium text-danger-strong">{t("step6.reservationNumber")}:</span>
              <span dir="ltr" className="font-bold tracking-wide text-danger-strong">HH-{reservationId}</span>
            </div>
          )}
          {orderRef && (
            <p className="mt-3 text-sm text-ink-muted">
              {t("paymentReturn.orderRef")}: <span dir="ltr">{orderRef}</span>
            </p>
          )}
        </div>

        {bookingData && Object.keys(bookingData).length > 0 && (
          <div className="rounded-3xl border border-line-soft bg-white p-5 shadow-soft sm:p-6">
            <h2 className="mb-4 flex items-center gap-3 text-heading-sm font-bold text-brand">
              <span className="inline-flex size-10 items-center justify-center rounded-2xl bg-sky-50 text-brand">
                <User className="size-5" aria-hidden />
              </span>
              {t("paymentReturn.bookingSummary")}
            </h2>
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-4 rounded-2xl bg-surface-subtle p-3">
                <span className="text-ink-soft">{t("step5.patientName")}</span>
                <span className="text-end font-bold text-ink">
                  {bookingData.selectedPatients?.map((p) => p.name).join(", ") ||
                    t("step5.notSpecified")}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 rounded-2xl bg-surface-subtle p-3">
                <span className="text-ink-soft">{t("step5.totalAmount")}</span>
                <span className="text-end font-bold text-ink">
                  {bookingData.pricing?.total ?? 0} {t("step5.currency")}
                </span>
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-col justify-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={handleRetryPayment}
            disabled={isLoading || !reservationId || retryBlocked}
            data-gtm-event="payment_retry"
            data-gtm-location="payment_failed"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-brand px-7 font-semibold text-white shadow-cta transition hover:bg-brand-950 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-line disabled:shadow-none"
          >
            {isLoading ? (
              <>
                <Loader2 className="size-5 animate-spin" aria-hidden />
                {t("step5.processing")}
              </>
            ) : (
              <>
                <RefreshCw className="size-5" aria-hidden />
                {t("paymentReturn.retryPayment")}
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleGoHome}
            data-gtm-event="go_home_click"
            data-gtm-location="payment_failed"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-line bg-white px-7 font-semibold text-brand transition hover:border-brand hover:bg-brand-50"
          >
            <Home className="size-5" aria-hidden />
            {t("step6.goHome")}
          </button>
        </div>
      </div>
    </div>
  );
}
