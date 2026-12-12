import { ClientApiError } from "./client-api-error";

/**
 * Isomorphic fetch core. Same wire contract as the legacy `fetchData`:
 *  - headers: Accept-Language + language = locale
 *  - non-OK responses resolve with the parsed body unless `throwOnError`
 *  - network errors resolve `undefined` unless `throwOnError`
 * Differences (performance only): GET timeout 8s + 1 retry (was 20s x 3), cache tags,
 * configurable revalidate window.
 */
export const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || process.env.API_URL || "").replace(/\/$/, "");

const GET_TIMEOUT_MS = 8_000;
const MUTATION_TIMEOUT_MS = 20_000;
const GET_RETRIES = 1;

export type FetchParams = {
  params?: Record<string, unknown>;
  method?: "GET" | "POST" | "PUT" | "DELETE";
  body?: unknown;
  isFormData?: boolean;
  authToken?: string;
  /** never cache (payment / reservation state) */
  noCache?: boolean;
  throwOnError?: boolean;
  signal?: AbortSignal;
  /** seconds; default 300 */
  revalidate?: number;
  tags?: string[];
};

function isRetryable(error: unknown) {
  const e = error as { name?: string; cause?: { code?: string } };
  const msg = String(error);
  return (
    e?.name === "TimeoutError" ||
    e?.cause?.code === "UND_ERR_CONNECT_TIMEOUT" ||
    msg.includes("fetch failed") ||
    msg.includes("Connect Timeout")
  );
}

export function buildUrl(endpoint: string, params?: Record<string, unknown>) {
  const url = new URL(`${API_BASE_URL}/${endpoint}`);
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value === undefined || value === null || value === "") continue;
      url.searchParams.append(key, String(value));
    }
  }
  return url;
}

function errorMessage(data: any, status: number) {
  if (typeof data?.message === "string") return data.message;
  if (data?.errors) return Object.values(data.errors as Record<string, string[]>).flat().join(", ");
  return `HTTP error! Status: ${status}`;
}

export async function fetchData<T = any>(endpoint: string, locale: string, p: FetchParams = {}): Promise<T> {
  try {
    const method = p.method ?? "GET";
    const isMutation = method !== "GET";
    const headers: Record<string, string> = {
      "Accept-Language": locale,
      language: locale,
      Accept: "application/json",
    };
    if (!p.isFormData) headers["Content-Type"] = "application/json";
    if (p.authToken) headers.Authorization = `Bearer ${p.authToken}`;

    const skipCache = isMutation || p.noCache === true || !!p.authToken;
    const init: RequestInit & { next?: { revalidate: number; tags?: string[] } } = {
      method,
      headers,
      ...(skipCache
        ? { cache: "no-store" as RequestCache }
        : { next: { revalidate: p.revalidate ?? 300, ...(p.tags ? { tags: p.tags } : {}) } }),
    };
    if (isMutation) init.body = p.isFormData ? (p.body as BodyInit) : JSON.stringify(p.body);

    const url = buildUrl(endpoint, p.params).toString();
    const timeout = isMutation ? MUTATION_TIMEOUT_MS : GET_TIMEOUT_MS;
    const retries = isMutation ? 0 : GET_RETRIES;

    let response: Response | undefined;
    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        const t = AbortSignal.timeout(timeout);
        init.signal = p.signal ? AbortSignal.any([p.signal, t]) : t;
        response = await fetch(url, init);
        break;
      } catch (err) {
        const abortedByCaller = p.signal?.aborted;
        if (abortedByCaller || !isRetryable(err) || attempt === retries) throw err;
        await new Promise((r) => setTimeout(r, 300 * (attempt + 1)));
      }
    }

    const data = await response!.json().catch(() => ({}));
    if (!response!.ok && p.throwOnError) {
      throw new ClientApiError(errorMessage(data, response!.status), response!.status, data?.errors, data);
    }
    if (data && typeof data === "object") (data as any)._httpStatus = response!.status;
    return data as T;
  } catch (error) {
    if (error instanceof ClientApiError) throw error;
    if ((error as { name?: string })?.name === "AbortError" && !p.throwOnError) return undefined as T;
    if (p.throwOnError) throw error;
    console.error("API Fetch Error:", endpoint, error);
    return undefined as T;
  }
}
