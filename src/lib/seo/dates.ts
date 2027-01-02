import { parseApiDate } from "@/lib/slugs";

const RIYADH_OFFSET = "+03:00";

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

/**
 * Convert CMS dates (`DD-MM-YYYY`, `YYYY-MM-DD`, or parseable ISO) to ISO 8601
 * with the Saudi offset. Returns undefined for missing/invalid values.
 */
export function toIso8601Date(value?: string | null): string | undefined {
  if (!value || typeof value !== "string") return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;

  const ddmmyyyy = /^(\d{2})-(\d{2})-(\d{4})$/.exec(trimmed);
  if (ddmmyyyy) {
    const [, dd, mm, yyyy] = ddmmyyyy;
    const day = Number(dd);
    const month = Number(mm);
    if (month < 1 || month > 12 || day < 1 || day > 31) return undefined;
    return `${yyyy}-${mm}-${dd}T00:00:00${RIYADH_OFFSET}`;
  }

  const yyyymmdd = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (yyyymmdd) {
    const [, yyyy, mm, dd] = yyyymmdd;
    const day = Number(dd);
    const month = Number(mm);
    if (month < 1 || month > 12 || day < 1 || day > 31) return undefined;
    return `${yyyy}-${mm}-${dd}T00:00:00${RIYADH_OFFSET}`;
  }

  if (/^\d{4}-\d{2}-\d{2}T/.test(trimmed)) {
    const parsed = new Date(trimmed);
    if (Number.isNaN(parsed.getTime())) return undefined;
    return trimmed;
  }

  const parsed = parseApiDate(trimmed);
  if (!parsed) return undefined;
  return `${parsed.getFullYear()}-${pad(parsed.getMonth() + 1)}-${pad(parsed.getDate())}T00:00:00${RIYADH_OFFSET}`;
}
