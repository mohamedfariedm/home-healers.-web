import { defaultOrganizationData } from "@/lib/seo/structured-data";
import { resolveSocialImage } from "@/lib/seo/social-image";

type SettingsLike = {
  data?: Array<{
    setting?: {
      social?: Record<string, unknown>;
      business_info?: Record<string, unknown>;
    };
  }>;
} | null;

function asUrl(value: unknown): string {
  if (typeof value === "string") return value.trim();
  if (value && typeof value === "object" && "url" in value) {
    const url = (value as { url?: unknown }).url;
    return typeof url === "string" ? url.trim() : "";
  }
  return "";
}

function isShown(value: unknown): boolean {
  if (value && typeof value === "object" && "show" in value) {
    return (value as { show?: unknown }).show !== false;
  }
  return true;
}

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

/** Official phone from settings, formatted as +966… when it is a Saudi number. */
export function officialTelephone(settings: SettingsLike): string | undefined {
  const info = settings?.data?.[0]?.setting?.business_info || {};
  const raw = String(info.contact || info.phone || info.whatsapp || "").trim();
  if (!raw) return undefined;
  const digits = raw.replace(/\D/g, "");
  if (!digits) return undefined;
  if (digits.startsWith("966")) return `+${digits}`;
  if (digits.startsWith("0")) return `+966${digits.slice(1)}`;
  if (digits.length === 9) return `+966${digits}`;
  return `+${digits}`;
}

export function officialSameAs(settings: SettingsLike): string[] {
  const social = settings?.data?.[0]?.setting?.social || {};
  const urls = Object.values(social)
    .filter(isShown)
    .map(asUrl)
    .filter((url) => Boolean(url) && isHttpUrl(url));

  return [...new Set(urls)];
}

export function organizationFromSettings(settings: SettingsLike) {
  const telephone = officialTelephone(settings);
  const sameAs = officialSameAs(settings);
  const info = settings?.data?.[0]?.setting?.business_info || {};
  const email = typeof info.email === "string" && info.email.includes("@")
    ? info.email
    : defaultOrganizationData.contactPoint?.email;

  return {
    ...defaultOrganizationData,
    logo: resolveSocialImage(defaultOrganizationData.logo, defaultOrganizationData.logo),
    contactPoint: {
      ...defaultOrganizationData.contactPoint,
      ...(telephone ? { telephone } : {}),
      ...(email ? { email } : {}),
    },
    sameAs,
  };
}
