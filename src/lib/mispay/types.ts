/** GET client/payment/mispay/config */
export type MispayConfig = {
  enabled: boolean;
  currency: string;
  min_amount: number | null;
  max_amount: number | null;
  test_mode: boolean;
};

/** POST client/payment/mispay/pay */
export type MispayPayData = {
  attempt_id?: number | null;
  payment_provider?: string | null;
  checkout_url: string;
  mispay_track_id?: string | null;
  amount?: number | null;
  currency?: string | null;
  expires_at?: string | null;
  payment_status?: string | null;
  error?: string | null;
  message?: string | null;
};

/** POST client/payment/mispay/verify */
export type MispayVerifyData = {
  attempt_id?: number | null;
  payment_provider?: string | null;
  payment_status: string;
  final?: boolean;
  reservation_id?: string | number | null;
  needs_review?: boolean;
  message?: string | null;
  error?: string | null;
};

export type MispayPaymentStatus =
  | "created"
  | "paid"
  | "failed"
  | "cancelled"
  | "expired";
