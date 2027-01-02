import ClientAPI from "@/lib/api";
import {
  getPersistedPendingPayment,
  persistPendingPayment,
  persistReservationId,
} from "@/lib/checkout-storage";
import {
  extractMispayPayResult,
  parseReservationRecord,
} from "@/lib/payment-api";
import {
  isMispayAmountOutOfRangeError,
  isMispayPaymentInProgressError,
  isMispayRejectedError,
  isMispayUnavailableError,
} from "./parse";
import { verifyMispayOutcome } from "./outcome";

export class MispayAlreadyPaidError extends Error {
  constructor(message = "Reservation is already paid") {
    super(message);
    this.name = "MispayAlreadyPaidError";
  }
}

export class MispayPayInProgressError extends Error {
  constructor(message = "MisPay payment already in progress") {
    super(message);
    this.name = "MispayPayInProgressError";
  }
}

export type StartMispayPayOptions = {
  reservationId: number;
  locale: string;
  customerEmail?: string;
};

/**
 * Starts (or reuses) a MisPay web checkout session and redirects.
 * Backend reuses the same session within ~30 minutes for the same amount.
 * Never marks the reservation paid — only creates/reuses checkout_url.
 */
export async function startMispayCheckoutRedirect(
  options: StartMispayPayOptions
): Promise<void> {
  const { reservationId, locale, customerEmail } = options;
  persistReservationId(reservationId);

  const existingPending = getPersistedPendingPayment();
  const attemptId =
    existingPending?.provider === "mispay"
      ? existingPending.attemptId
      : undefined;

  // Recover interrupted sessions: if already paid, do not start another pay.
  try {
    const precheck = await verifyMispayOutcome(
      reservationId,
      locale,
      attemptId
    );
    if (precheck.outcome === "paid") {
      throw new MispayAlreadyPaidError();
    }
  } catch (error) {
    if (error instanceof MispayAlreadyPaidError) throw error;
    // 404 / no attempt yet is normal before the first pay.
  }

  try {
    const reservationResponse = await ClientAPI.getReservation(
      reservationId,
      locale
    );
    const reservation = parseReservationRecord(reservationResponse);
    if (reservation?.payment_status === "paid") {
      throw new MispayAlreadyPaidError();
    }
  } catch (error) {
    if (error instanceof MispayAlreadyPaidError) throw error;
  }

  try {
    const response = await ClientAPI.payReservationWithMispay(
      reservationId,
      locale,
      { customerEmail }
    );
    const result = extractMispayPayResult(response);
    persistPendingPayment({
      reservationId,
      provider: "mispay",
      attemptId: result.attempt_id,
      orderId: result.mispay_track_id,
      expiresAt: result.expires_at,
    });
    if (typeof window !== "undefined") {
      window.location.assign(result.checkout_url);
    }
  } catch (error: unknown) {
    if (isMispayPaymentInProgressError(error)) {
      const verified = await verifyMispayOutcome(
        reservationId,
        locale,
        attemptId
      );
      if (verified.outcome === "paid") {
        throw new MispayAlreadyPaidError();
      }
      throw new MispayPayInProgressError();
    }
    if (
      isMispayRejectedError(error) ||
      isMispayUnavailableError(error) ||
      isMispayAmountOutOfRangeError(error)
    ) {
      throw error;
    }
    throw error;
  }
}

export function mapMispayStartError(
  error: unknown,
  messages: {
    alreadyPaid: string;
    inProgress: string;
    rejected: string;
    unavailable: string;
    outOfRange: string;
    fallback: string;
  }
): string {
  if (error instanceof MispayAlreadyPaidError) return messages.alreadyPaid;
  if (error instanceof MispayPayInProgressError) return messages.inProgress;
  if (isMispayAmountOutOfRangeError(error)) {
    return error instanceof Error && error.message
      ? error.message
      : messages.outOfRange;
  }
  if (isMispayRejectedError(error)) {
    return error instanceof Error && error.message
      ? error.message
      : messages.rejected;
  }
  if (isMispayUnavailableError(error)) return messages.unavailable;
  if (error instanceof Error && error.message) return error.message;
  return messages.fallback;
}
