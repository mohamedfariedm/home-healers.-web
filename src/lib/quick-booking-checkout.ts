import type { BookingData, Location, Patient } from "@/types/booking";
import { applyReservationPricingFromApi } from "@/lib/reservation-pricing";
import { localePath } from "@/lib/offers";

export const QUICK_BOOKING_CHECKOUT_KEY = "hh_quick_booking_checkout";

export type QuickBookingCheckoutState = {
  reservationId: number;
  created: {
    sub_total?: number | string;
    fees?: number | string;
    total_amount?: number | string;
    nationality_fee?: number | string;
    coupon_discount?: number | string;
    patient?: { id?: number } | null;
  };
  guest: {
    name: string;
    email: string;
    mobile: string;
    address: string;
    city: string;
    country: string;
    nationality: string;
    nationality_id?: number;
    date_of_birth: string;
    gender: "male" | "female";
    national_id: string;
    identity_type?: string;
    blood_group: string;
  };
  location: {
    address: string;
    city: string;
    country: string;
    state: string;
    link: string;
  };
  healthInfo: {
    painLocation: string;
    notes: string;
  };
  updatedAt: number;
};

function emptyQuickBookingData(): BookingData {
  return {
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
  };
}

export function quickBookingPayPath(locale: string, reservationId: number) {
  return localePath(
    locale,
    `/booking/quick-pay/${encodeURIComponent(String(reservationId))}`,
  );
}

export function saveQuickBookingCheckout(state: QuickBookingCheckoutState) {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(QUICK_BOOKING_CHECKOUT_KEY, JSON.stringify(state));
  } catch {
    /* ignore quota / private mode */
  }
}

export function readQuickBookingCheckout(
  reservationId?: number,
): QuickBookingCheckoutState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(QUICK_BOOKING_CHECKOUT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as QuickBookingCheckoutState;
    if (!parsed?.reservationId) return null;
    if (
      reservationId != null &&
      Number(parsed.reservationId) !== Number(reservationId)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearQuickBookingCheckout() {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(QUICK_BOOKING_CHECKOUT_KEY);
  } catch {
    /* ignore */
  }
}

export function bookingDataFromQuickCheckout(
  state: QuickBookingCheckoutState,
): BookingData {
  const patient: Patient = {
    id: state.created.patient?.id ?? Date.now(),
    name: state.guest.name,
    birthDate: state.guest.date_of_birth,
    relationship: undefined,
    nationality: state.guest.nationality,
    nationality_id: state.guest.nationality_id,
    idNumber: state.guest.national_id,
    identityType: state.guest.identity_type as Patient["identityType"],
    phone: state.guest.mobile,
    email: state.guest.email,
    gender: state.guest.gender,
    bloodType: state.guest.blood_group,
  };

  const selectedLocation: Location = {
    id: Date.now(),
    title: state.location.address || state.location.city || "Location",
    address: state.location.address,
    city: state.location.city,
    state: state.location.state || undefined,
    country: state.location.country,
    link: state.location.link || undefined,
  };

  const base: BookingData = {
    ...emptyQuickBookingData(),
    selectedPatients: [patient],
    patients: [patient],
    selectedLocation,
    healthInfo: {
      ...emptyQuickBookingData().healthInfo,
      painLocation: state.healthInfo.painLocation,
      notes: state.healthInfo.notes,
    },
    paymentMethod: "card",
  };

  return applyReservationPricingFromApi(base, state.created);
}
