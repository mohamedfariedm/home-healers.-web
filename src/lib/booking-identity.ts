import { isClientApiError } from "@/lib/api/client-api-error";

export const SAUDI_NATIONALITY_ID = 1;

export const IDENTITY_TYPES = [
  "national_id",
  "iqama",
  "gcc_id",
  "passport",
] as const;

export type IdentityType = (typeof IDENTITY_TYPES)[number];

export type IdentityValidationCode =
  | "required"
  | "type_required"
  | "saudi_format"
  | "iqama_format"
  | "gcc_format"
  | "passport_format"
  | "placeholder";

const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";
const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const SAUDI_NAME_MARKERS = ["saudi", "سعود"];

export function isIdentityType(value: unknown): value is IdentityType {
  return (
    typeof value === "string" &&
    (IDENTITY_TYPES as readonly string[]).includes(value)
  );
}

/** Convert Arabic/Persian digits and strip spaces and dashes. */
export function normalizeIdentityNumber(value: string): string {
  return value
    .replace(/[٠-٩]/g, (digit) => String(ARABIC_DIGITS.indexOf(digit)))
    .replace(/[۰-۹]/g, (digit) => String(PERSIAN_DIGITS.indexOf(digit)))
    .replace(/[\s-]/g, "")
    .trim();
}

export function isSaudiBookingNationality(
  nationalityId?: number | null,
  nationalityName?: string | null,
): boolean {
  if (nationalityId === SAUDI_NATIONALITY_ID) return true;
  if (nationalityId != null && nationalityId !== SAUDI_NATIONALITY_ID) {
    return false;
  }
  if (!nationalityName?.trim()) return false;
  const lower = nationalityName.toLowerCase();
  return SAUDI_NAME_MARKERS.some((marker) => lower.includes(marker));
}

export function identityTypesForNationality(
  nationalityId?: number | null,
  nationalityName?: string | null,
): IdentityType[] {
  return isSaudiBookingNationality(nationalityId, nationalityName)
    ? ["national_id"]
    : ["iqama", "passport", "gcc_id"];
}

export function defaultIdentityType(
  nationalityId?: number | null,
  nationalityName?: string | null,
): IdentityType {
  return isSaudiBookingNationality(nationalityId, nationalityName)
    ? "national_id"
    : "iqama";
}

export function resolveIdentityType(
  identityType: unknown,
  nationalityId?: number | null,
  nationalityName?: string | null,
  nationalId?: string | null,
): IdentityType {
  const allowed = identityTypesForNationality(nationalityId, nationalityName);
  if (isIdentityType(identityType) && allowed.includes(identityType)) {
    return identityType;
  }
  const normalized = normalizeIdentityNumber(String(nationalId || ""));
  if (allowed.includes("iqama") && /^2\d{9}$/.test(normalized)) return "iqama";
  if (allowed.includes("national_id") && /^1\d{9}$/.test(normalized)) {
    return "national_id";
  }
  return defaultIdentityType(nationalityId, nationalityName);
}

function isPlaceholderIdentity(normalized: string): boolean {
  if (!normalized) return false;
  if (normalized === "1234567890") return true;
  return /^(.)\1+$/.test(normalized);
}

export function validateIdentity(input: {
  nationalityId?: number | null;
  nationalityName?: string | null;
  identityType?: string | null;
  nationalId?: string | null;
}): IdentityValidationCode | null {
  const allowed = identityTypesForNationality(
    input.nationalityId,
    input.nationalityName,
  );
  const identityType = resolveIdentityType(
    input.identityType,
    input.nationalityId,
    input.nationalityName,
    input.nationalId,
  );
  if (!allowed.includes(identityType)) return "type_required";

  const normalized = normalizeIdentityNumber(String(input.nationalId || ""));
  if (!normalized) return "required";
  if (isPlaceholderIdentity(normalized)) return "placeholder";

  if (identityType === "national_id" && !/^1\d{9}$/.test(normalized)) {
    return "saudi_format";
  }
  if (identityType === "iqama" && !/^2\d{9}$/.test(normalized)) {
    return "iqama_format";
  }
  if (identityType === "gcc_id" && !/^\d{6,15}$/.test(normalized)) {
    return "gcc_format";
  }
  if (
    identityType === "passport" &&
    !/^(?=.*\d)[A-Za-z0-9]{5,20}$/.test(normalized)
  ) {
    return "passport_format";
  }
  return null;
}

export function patientHasUsableIdentity(patient?: {
  nationality_id?: number;
  nationality?: string;
  identityType?: string;
  idNumber?: string;
} | null): boolean {
  if (!patient) return false;
  return (
    validateIdentity({
      nationalityId: patient.nationality_id,
      nationalityName: patient.nationality,
      identityType: patient.identityType,
      nationalId: patient.idNumber,
    }) == null
  );
}

export function guestIdentityPayload(input: {
  nationalityId?: number | null;
  nationalityName?: string | null;
  identityType?: string | null;
  nationalId?: string | null;
}): { national_id: string; identity_type: IdentityType } {
  const identity_type = resolveIdentityType(
    input.identityType,
    input.nationalityId,
    input.nationalityName,
    input.nationalId,
  );
  return {
    national_id: normalizeIdentityNumber(String(input.nationalId || "")),
    identity_type,
  };
}

function firstErrorMessage(value: unknown): string | null {
  if (typeof value === "string" && value.trim()) return value.trim();
  if (Array.isArray(value)) {
    const first = value.find(
      (item) => typeof item === "string" && item.trim(),
    );
    return typeof first === "string" ? first.trim() : null;
  }
  return null;
}

function errorsFromUnknown(source: unknown): Record<string, unknown> | null {
  if (!source || typeof source !== "object") return null;
  if (isClientApiError(source) && source.errors) {
    return source.errors as Record<string, unknown>;
  }
  const record = source as Record<string, unknown>;
  if (record.errors && typeof record.errors === "object") {
    return record.errors as Record<string, unknown>;
  }
  if (record.body && typeof record.body === "object") {
    return errorsFromUnknown(record.body);
  }
  return null;
}

/** Reads `errors["guest_info.national_id"][0]` (and identity_type) from a 422 body. */
export function extractGuestIdentityError(source: unknown): string | null {
  const errors = errorsFromUnknown(source);
  if (!errors) return null;
  return (
    firstErrorMessage(errors["guest_info.national_id"]) ||
    firstErrorMessage(errors["guest_info.identity_type"]) ||
    firstErrorMessage(errors.national_id) ||
    firstErrorMessage(errors.identity_type)
  );
}

export function extractBookingToken(source: unknown): string | null {
  if (!source || typeof source !== "object") return null;
  const record = source as Record<string, unknown>;
  if (typeof record.booking_token === "string" && record.booking_token.trim()) {
    return record.booking_token.trim();
  }
  if (record.data) {
    if (Array.isArray(record.data) && record.data[0]) {
      return extractBookingToken(record.data[0]);
    }
    return extractBookingToken(record.data);
  }
  return null;
}

export function identityValidationMessage(
  code: IdentityValidationCode | null,
  t: (key: string) => string,
): string {
  if (!code) return "";
  return t(`identity.errors.${code}`);
}
