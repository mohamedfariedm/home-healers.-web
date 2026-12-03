export interface Country {
  code: string;
  dial: string;
  flag: string;
  name: { ar: string; en: string };
}

export const COUNTRIES: Country[] = [
  { code: "SA", dial: "966", flag: "🇸🇦", name: { ar: "السعودية", en: "Saudi Arabia" } },
  { code: "EG", dial: "20", flag: "🇪🇬", name: { ar: "مصر", en: "Egypt" } },
  { code: "AE", dial: "971", flag: "🇦🇪", name: { ar: "الإمارات", en: "United Arab Emirates" } },
  { code: "KW", dial: "965", flag: "🇰🇼", name: { ar: "الكويت", en: "Kuwait" } },
  { code: "QA", dial: "974", flag: "🇶🇦", name: { ar: "قطر", en: "Qatar" } },
  { code: "BH", dial: "973", flag: "🇧🇭", name: { ar: "البحرين", en: "Bahrain" } },
  { code: "OM", dial: "968", flag: "🇴🇲", name: { ar: "عُمان", en: "Oman" } },
  { code: "JO", dial: "962", flag: "🇯🇴", name: { ar: "الأردن", en: "Jordan" } },
  { code: "LB", dial: "961", flag: "🇱🇧", name: { ar: "لبنان", en: "Lebanon" } },
  { code: "SY", dial: "963", flag: "🇸🇾", name: { ar: "سوريا", en: "Syria" } },
  { code: "IQ", dial: "964", flag: "🇮🇶", name: { ar: "العراق", en: "Iraq" } },
  { code: "YE", dial: "967", flag: "🇾🇪", name: { ar: "اليمن", en: "Yemen" } },
  { code: "SD", dial: "249", flag: "🇸🇩", name: { ar: "السودان", en: "Sudan" } },
  { code: "MA", dial: "212", flag: "🇲🇦", name: { ar: "المغرب", en: "Morocco" } },
  { code: "DZ", dial: "213", flag: "🇩🇿", name: { ar: "الجزائر", en: "Algeria" } },
  { code: "TN", dial: "216", flag: "🇹🇳", name: { ar: "تونس", en: "Tunisia" } },
  { code: "PK", dial: "92", flag: "🇵🇰", name: { ar: "باكستان", en: "Pakistan" } },
  { code: "IN", dial: "91", flag: "🇮🇳", name: { ar: "الهند", en: "India" } },
  { code: "PH", dial: "63", flag: "🇵🇭", name: { ar: "الفلبين", en: "Philippines" } },
  { code: "GB", dial: "44", flag: "🇬🇧", name: { ar: "المملكة المتحدة", en: "United Kingdom" } },
  { code: "US", dial: "1", flag: "🇺🇸", name: { ar: "الولايات المتحدة", en: "United States" } },
];

export const DEFAULT_COUNTRY = COUNTRIES[0];

const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";
const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";

/** Western digits only; Arabic-Indic and Persian digits are converted, everything else is dropped. */
export function toDigits(value: string): string {
  return value
    .replace(/[٠-٩]/g, (d) => String(ARABIC_DIGITS.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String(PERSIAN_DIGITS.indexOf(d)))
    .replace(/\D/g, "");
}

export type PhoneCheck = { ok: true; e164: string } | { ok: false; reason: "required" | "invalid" };

/**
 * Builds the `+<country><national>` value the API expects.
 * A single leading 0 of the national number is dropped (`0501234567` -> `+966501234567`).
 * A number typed with its own country code (`+…` or `00…`) is kept as typed.
 */
export function buildPhone(country: Country, input: string): PhoneCheck {
  const trimmed = input.trim();
  if (!trimmed) return { ok: false, reason: "required" };

  const typedWithPlus = trimmed.startsWith("+") || toDigits(trimmed.slice(0, 2)) === "00";
  let digits = toDigits(trimmed);

  if (typedWithPlus) {
    digits = digits.replace(/^00/, "");
    return digits.length >= 8 && digits.length <= 15 ? { ok: true, e164: `+${digits}` } : { ok: false, reason: "invalid" };
  }

  if (digits.startsWith(country.dial) && digits.length > country.dial.length + 7) {
    digits = digits.slice(country.dial.length);
  }
  digits = digits.replace(/^0+/, "");
  const total = `${country.dial}${digits}`;
  if (digits.length < 5 || total.length < 8 || total.length > 15) return { ok: false, reason: "invalid" };
  return { ok: true, e164: `+${total}` };
}

/** Pick the country that matches a phone returned by the API (digits with country code, or Saudi `05…`). */
export function splitStoredPhone(phone: string | null | undefined): { country: Country; national: string } {
  const digits = toDigits(phone ?? "");
  if (!digits) return { country: DEFAULT_COUNTRY, national: "" };
  if (digits.startsWith("05") && digits.length === 10) return { country: DEFAULT_COUNTRY, national: digits };
  const match = [...COUNTRIES].sort((a, b) => b.dial.length - a.dial.length).find((c) => digits.startsWith(c.dial));
  if (match) return { country: match, national: digits.slice(match.dial.length) };
  return { country: DEFAULT_COUNTRY, national: digits };
}
