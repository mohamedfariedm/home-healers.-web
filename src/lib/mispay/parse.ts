import { extractApiMessage } from "@/lib/payment-summary";
import type { MispayConfig, MispayPayData, MispayVerifyData } from "./types";

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function asString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed || null;
}

function asNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() && Number.isFinite(Number(value))) {
    return Number(value);
  }
  return null;
}

function asBoolean(value: unknown): boolean | undefined {
  if (typeof value === "boolean") return value;
  return undefined;
}

export function parseMispayConfig(response: unknown): MispayConfig | null {
  const root = asRecord(response);
  if (!root) return null;
  const data = asRecord(root.data) ?? root;
  const enabled = asBoolean(data.enabled);
  if (enabled === false) {
    return {
      enabled: false,
      currency: asString(data.currency) ?? "SAR",
      min_amount: asNumber(data.min_amount) ?? asNumber(data.minAmount),
      max_amount: asNumber(data.max_amount) ?? asNumber(data.maxAmount),
      test_mode: asBoolean(data.test_mode) ?? asBoolean(data.testMode) ?? true,
    };
  }

  return {
    enabled: enabled ?? true,
    currency: asString(data.currency) ?? "SAR",
    min_amount: asNumber(data.min_amount) ?? asNumber(data.minAmount),
    max_amount: asNumber(data.max_amount) ?? asNumber(data.maxAmount),
    test_mode: asBoolean(data.test_mode) ?? asBoolean(data.testMode) ?? true,
  };
}

export function parseMispayPayData(response: unknown): MispayPayData {
  const root = asRecord(response);
  if (!root) throw new Error("Invalid MisPay pay response");
  const data = asRecord(root.data) ?? root;
  const checkoutUrl =
    asString(data.checkout_url) ??
    asString(data.checkoutUrl) ??
    asString(data.redirect_url);

  if (!checkoutUrl) {
    throw new Error(extractApiMessage(response, "MisPay checkout URL missing"));
  }

  return {
    attempt_id: asNumber(data.attempt_id) ?? asNumber(data.attemptId),
    payment_provider:
      asString(data.payment_provider) ?? asString(data.paymentProvider),
    checkout_url: checkoutUrl,
    mispay_track_id:
      asString(data.mispay_track_id) ?? asString(data.mispayTrackId),
    amount: asNumber(data.amount),
    currency: asString(data.currency),
    expires_at: asString(data.expires_at) ?? asString(data.expiresAt),
    payment_status: asString(data.payment_status),
    error: asString(data.error),
    message: asString(data.message) ?? asString(root.message),
  };
}

export function tryParseMispayPayData(response: unknown): MispayPayData | null {
  try {
    return parseMispayPayData(response);
  } catch {
    return null;
  }
}

export function parseMispayVerifyData(response: unknown): MispayVerifyData {
  const root = asRecord(response);
  if (!root) throw new Error("Invalid MisPay verify response");
  const data = asRecord(root.data) ?? root;
  const paymentStatus = asString(data.payment_status) ?? "created";

  return {
    attempt_id: asNumber(data.attempt_id) ?? asNumber(data.attemptId),
    payment_provider:
      asString(data.payment_provider) ?? asString(data.paymentProvider),
    payment_status: paymentStatus,
    final: asBoolean(data.final),
    reservation_id:
      asString(data.reservation_id) ??
      asNumber(data.reservation_id) ??
      asString(data.reservationId) ??
      asNumber(data.reservationId),
    needs_review: asBoolean(data.needs_review) ?? asBoolean(data.needsReview),
    message: asString(data.message) ?? asString(root.message),
    error: asString(data.error),
  };
}

export function isMispayPaidStatus(status: string, finalFlag?: boolean): boolean {
  return status.toLowerCase() === "paid" && finalFlag !== false;
}

export function isMispayPendingStatus(status: string): boolean {
  const s = status.toLowerCase();
  return s === "created" || s === "processing";
}

export function isMispayTerminalFailure(status: string): boolean {
  const s = status.toLowerCase();
  return s === "failed" || s === "cancelled" || s === "canceled" || s === "expired";
}

function errorCode(error: unknown): string | null {
  if (!error || typeof error !== "object") return null;
  const err = error as { body?: unknown };
  const body = asRecord(err.body);
  const data = body ? asRecord(body.data) : null;
  return asString(data?.error) ?? asString(body?.error);
}

export function isMispayPaymentInProgressError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as { status?: number };
  if (err.status === 409) return true;
  return errorCode(error) === "payment_in_progress";
}

export function isMispayRejectedError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as { status?: number };
  if (err.status !== 422) return false;
  return errorCode(error) === "mispay_rejected";
}

export function isMispayAmountOutOfRangeError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as { status?: number };
  if (err.status !== 422) return false;
  return errorCode(error) === "mispay_amount_out_of_range";
}

export function isMispayUnavailableError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as { status?: number };
  if (err.status !== 503) return false;
  const code = errorCode(error);
  return code === "mispay_unavailable" || code === "payment_status_unavailable";
}
