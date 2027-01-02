import ClientAPI from "@/lib/api";
import {
  getPersistedPendingPayment,
  getPersistedReservationId,
  type PendingPaymentState,
} from "@/lib/checkout-storage";
import {
  extractMispayVerifyResult,
  parseReservationRecord,
} from "@/lib/payment-api";
import {
  isMispayPaidStatus,
  isMispayPendingStatus,
  isMispayTerminalFailure,
  isMispayUnavailableError,
} from "./parse";
import type { MispayVerifyData } from "./types";

export type MispayUiOutcome =
  | "paid"
  | "pending"
  | "failed"
  | "cancelled"
  | "expired"
  | "unavailable"
  | "unknown";

export type MispayCheckoutContext = {
  reservationId: number | null;
  pending: PendingPaymentState | null;
  isMispay: boolean;
};

export type MispayVerifyOutcome = {
  outcome: MispayUiOutcome;
  verify: MispayVerifyData | null;
  reservationPaid: boolean;
};

export function resolveMispayCheckoutContext(): MispayCheckoutContext {
  const pending = getPersistedPendingPayment();
  const reservationId = pending?.reservationId ?? getPersistedReservationId();
  return {
    reservationId,
    pending,
    isMispay: pending?.provider === "mispay",
  };
}

export function classifyMispayStatus(
  status: string,
  finalFlag?: boolean
): MispayUiOutcome {
  if (isMispayPaidStatus(status, finalFlag)) return "paid";
  if (isMispayPendingStatus(status)) return "pending";
  const s = status.toLowerCase();
  if (s === "cancelled" || s === "canceled") return "cancelled";
  if (s === "expired") return "expired";
  if (s === "failed") return "failed";
  if (isMispayTerminalFailure(status)) return "failed";
  return "unknown";
}

async function readReservationPaid(
  reservationId: number,
  locale: string
): Promise<boolean> {
  try {
    const response = await ClientAPI.getReservation(reservationId, locale);
    const reservation = parseReservationRecord(response);
    return reservation?.payment_status === "paid";
  } catch {
    return false;
  }
}

/**
 * Source-of-truth check for MisPay return pages.
 * Never treat redirect path alone as paid / failed / canceled.
 */
export async function verifyMispayOutcome(
  reservationId: number,
  locale: string,
  attemptId?: number | null
): Promise<MispayVerifyOutcome> {
  try {
    const response = await ClientAPI.verifyMispayPayment(
      {
        reservation_id: reservationId,
        ...(attemptId != null ? { attempt_id: attemptId } : {}),
      },
      locale
    );
    const verify = extractMispayVerifyResult(response);
    const outcome = classifyMispayStatus(verify.payment_status, verify.final);

    if (outcome === "paid") {
      return { outcome: "paid", verify, reservationPaid: true };
    }

    const reservationPaid = await readReservationPaid(reservationId, locale);
    if (reservationPaid) {
      return { outcome: "paid", verify, reservationPaid: true };
    }

    return { outcome, verify, reservationPaid: false };
  } catch (error) {
    if (isMispayUnavailableError(error)) {
      const reservationPaid = await readReservationPaid(reservationId, locale);
      if (reservationPaid) {
        return { outcome: "paid", verify: null, reservationPaid: true };
      }
      return { outcome: "unavailable", verify: null, reservationPaid: false };
    }

    const reservationPaid = await readReservationPaid(reservationId, locale);
    if (reservationPaid) {
      return { outcome: "paid", verify: null, reservationPaid: true };
    }

    throw error;
  }
}

export async function pollMispayOutcome(options: {
  reservationId: number;
  locale: string;
  attemptId?: number | null;
  attempts?: number;
  intervalMs?: number;
  /** Stop early when status is a terminal non-paid outcome. */
  stopOnTerminal?: boolean;
}): Promise<MispayVerifyOutcome> {
  const attempts = options.attempts ?? 12;
  const intervalMs = options.intervalMs ?? 2500;
  const stopOnTerminal = options.stopOnTerminal ?? true;

  let last: MispayVerifyOutcome = {
    outcome: "unknown",
    verify: null,
    reservationPaid: false,
  };

  for (let i = 0; i < attempts; i++) {
    try {
      last = await verifyMispayOutcome(
        options.reservationId,
        options.locale,
        options.attemptId
      );

      if (last.outcome === "paid") return last;

      const isOpen =
        last.outcome === "pending" ||
        last.outcome === "unavailable" ||
        last.outcome === "unknown";

      if (!isOpen && stopOnTerminal) return last;
    } catch (error) {
      if (i === attempts - 1) throw error;
    }

    if (i < attempts - 1) {
      await new Promise((r) => setTimeout(r, intervalMs));
    }
  }

  return last;
}

export function mispayResultPath(
  locale: string,
  kind: "success" | "failed" | "canceled",
  orderRef?: string | null
): string {
  const ref = encodeURIComponent(orderRef?.trim() || "unknown");
  return `/${locale}/${kind}/${ref}`;
}
