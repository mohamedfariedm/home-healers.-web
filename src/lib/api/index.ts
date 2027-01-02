import { fetchData } from "./core";
import { compactQuery, one, safeDecodeUriSlug } from "./helpers";

export { ClientApiError, isClientApiError } from "./client-api-error";
export { one, safeDecodeUriSlug, compactQuery } from "./helpers";

type Q = Record<string, unknown>;
const enc = encodeURIComponent;
const payLocale = (l: string) => (l.toLowerCase().startsWith("en") ? "en" : "ar");
const strict = { throwOnError: true, noCache: true } as const;

/** 1:1 with the legacy ClientAPI surface (same endpoints, payloads, headers). */
const ClientAPI = {
  one,

  // ---- Catalogue (cacheable) ----
  getSettings: (l: string) => fetchData("client/settings", l, { tags: ["settings"] }),
  getHomeData: (l: string) => fetchData("client/pages/home", l, { tags: ["home"] }),
  getAboutUs: (l: string) => fetchData("client/pages/about-us", l, { tags: ["about"] }),
  getCategories: (l: string) => fetchData("client/categories", l, { tags: ["categories"] }),
  getCategory: (key: string, l: string) => fetchData(`client/categories/${enc(key)}`, l, { tags: ["categories"] }),
  getAllServices: (l: string) => fetchData("client/services", l, { tags: ["services"], revalidate: 900 }),
  getAllServicesSlug: (l: string, slug: string) => fetchData(`client/services-slug/${enc(slug)}`, l, { tags: ["services"] }),
  getSingleService: (id: string | number, l: string) => fetchData(`client/services/${id}`, l),
  getCountries: (l: string) => fetchData("client/countries", l, { revalidate: 3600 }),
  getCities: (l: string, countryId?: number | string) => fetchData("client/cities", l, { params: countryId ? { country_id: countryId } : {}, revalidate: 3600 }),
  getStates: (l: string, countryId?: number | string) => fetchData("client/states", l, { params: countryId ? { country_id: countryId } : {}, revalidate: 21600 }),
  getNationalities: (l: string) => fetchData("client/nationalities", l, { revalidate: 3600 }),
  getDoctors: (l: string, params?: { city_id?: number; gender?: "male" | "female" }) => fetchData("client/doctors", l, { params: params ?? {}, tags: ["doctors"], revalidate: 600 }),
  getFAQs: (l: string, params?: { show_in_home_page?: boolean }) => fetchData("client/faqs", l, { params, tags: ["faqs"] }),
  getClientReviews: (l: string, params?: { active?: boolean; futures?: boolean }) => fetchData("client/client-reviews", l, { params, tags: ["reviews"] }),
  getClientReview: (id: string | number, l: string) => fetchData(`client/ClientReview/${id}`, l),
  getActiveReservationReviews: (l: string, params?: { limit?: number; page?: number; with_doctor_rating?: number; with_reservation_rating?: number }) =>
    fetchData("client/reviews", l, { params, tags: ["reviews"] }),
  getNews: (l: string, params?: { show_in_homepage?: boolean }) => fetchData("client/news", l, { params, tags: ["blogs"] }),
  getNewsItem: (id: string | number, l: string) => fetchData(`client/news/${id}`, l, { tags: ["blogs"] }),
  getAllBlogs: (l: string, params?: { page?: number; limit?: number; type?: string; show_home?: boolean; show_in_home_page?: 0 | 1 }, opts?: { noCache?: boolean }) =>
    fetchData("client/news", l, { params, tags: ["blogs"], noCache: opts?.noCache }),
  getSingleBlog: (slug: string, l: string) => fetchData(`client/news-slug/${enc(slug)}`, l, { tags: ["blogs"] }),
  getLandingPageBySlug: (slug: string, l: string) => fetchData(`client/landing-pages/${slug}`, l, { tags: ["landing"] }),

  // ---- Packages / offers ----
  getPackages: (l: string, query: Q = {}, options?: { signal?: AbortSignal }) => {
    const params = compactQuery(query);
    if (params.limit != null && Number(params.limit) > 100) params.limit = 100;
    return fetchData("client/packages", l, { params, signal: options?.signal, tags: ["packages"] });
  },
  getPackageById: (id: string | number, l: string) => fetchData(`client/packages/${id}`, l, { tags: ["packages"] }),
  getOfferBySlug: (slug: string, l: string) => fetchData(`client/offers/${enc(safeDecodeUriSlug(slug))}`, l, { tags: ["packages"] }),
  getFeaturedPackage: (l: string) => fetchData("client/packages-featured", l, { tags: ["packages"] }),
  getRelatedPackages: (id: string | number, l: string) => fetchData(`client/packages/${id}/related`, l, { tags: ["packages"] }),
  toggleFavorite: (packageId: number, l: string, authToken?: string) =>
    fetchData("client/favorites-toggle", l, { method: "POST", body: { package_id: packageId }, authToken, ...strict }),

  // ---- Coupons / reservations (live) ----
  getCoupons: (l: string, query?: { name?: string; code?: string; limit?: number; page?: number }, authToken?: string) =>
    fetchData("client/coupons", l, {
      params: { is_active: 1, limit: query?.limit ?? 20, page: query?.page ?? 1, ...(query?.name ? { name: query.name } : {}), ...(query?.code ? { code: query.code } : {}) },
      authToken,
      noCache: true,
    }),
  createReservation: (payload: unknown, l: string) => fetchData("client/reservations", l, { method: "POST", body: payload }),
  createQueiqReservation: (payload: unknown, l: string) => fetchData("client/quick-booking", l, { method: "POST", body: payload }),
  createReservationWithPackage: (payload: unknown, l: string) => fetchData("client/booking-with-packages", l, { method: "POST", body: payload, throwOnError: true }),
  applyCouponOnReservation: (payload: { reservationId: number; coupon_id: string }, l: string, authToken?: string) =>
    fetchData("client/reservations/apply-coupon", l, { method: "POST", body: payload, authToken, throwOnError: true }),
  removeCouponFromReservation: (payload: { reservationId: number; coupon_id: string }, l: string, authToken?: string) =>
    fetchData("client/reservations/remove-coupon", l, { method: "POST", body: payload, authToken, throwOnError: true }),
  getReservation: (id: number | string, l: string) => fetchData(`client/reservations/${id}`, l, { noCache: true }),
  getInvoices: (id: string | number, l: string) => fetchData(`client/invoice/${id}`, l, { noCache: true }),
  submitReservationReview: (
    id: number | string,
    payload: { doctor_rate: number; doctor_comment: string; reservation_rate: number; reservation_comment: string },
    l: string,
  ) => fetchData(`client/reservations/review/${id}`, l, { method: "POST", body: payload }),

  // ---- Payments ----
  getPaymentSummary: (id: number, l: string, authToken?: string) => fetchData(`client/payment/summary/${id}`, l, { authToken, noCache: true }),
  payReservationWithWallet: (id: number, l: string) => fetchData("client/payment/wallet/pay", l, { method: "POST", body: { reservation_id: id }, throwOnError: true }),
  payReservationWithCash: (id: number, l: string) => fetchData("client/payment/cash/pay", l, { method: "POST", body: { reservation_id: id }, throwOnError: true }),
  payReservationWithTelr: (id: number, l: string) => fetchData("client/payment/telr/pay", l, { method: "POST", body: { reservation_id: id, method: "web" }, throwOnError: true }),
  getTelrSeamlessConfig: (l: string) => fetchData("client/payment/telr/seamless/config", l, strict),
  payReservationWithTelrSeamless: (id: number, cardToken: string, l: string, options?: { customerEmail?: string }) => {
    const body: Record<string, unknown> = { reservation_id: id, card_token: cardToken, locale: payLocale(l) };
    const email = options?.customerEmail?.trim();
    if (email) body.customer_email = email;
    return fetchData("client/payment/telr/seamless/pay", l, { method: "POST", body, ...strict });
  },
  verifyTelrSeamlessPayment: (payload: { attempt_id?: number; reservation_id?: number }, l: string) =>
    fetchData("client/payment/telr/seamless/verify", l, { method: "POST", body: payload, ...strict }),
  payReservationWithTelrMethod: (id: number, method: "tabby", l: string) =>
    fetchData("client/payment/telr/method/pay", l, { method: "POST", body: { reservation_id: id, method, locale: payLocale(l) }, ...strict }),
  getTamaraConfig: (l: string) => fetchData("client/payment/tamara/config", l, strict),
  payReservationWithTamara: (id: number, l: string, options?: { customerEmail?: string }) => {
    const body: Record<string, unknown> = { reservation_id: id, method: "web", locale: payLocale(l) };
    const email = options?.customerEmail?.trim();
    if (email) body.customer_email = email;
    return fetchData("client/payment/tamara/pay", l, { method: "POST", body, ...strict });
  },
  verifyTamaraPayment: (payload: { reservation_id: number; attempt_id?: number }, l: string) =>
    fetchData("client/payment/tamara/verify", l, { method: "POST", body: payload, ...strict }),
  getMispayConfig: (l: string) => fetchData("client/payment/mispay/config", l, strict),
  payReservationWithMispay: (id: number, l: string, options?: { customerEmail?: string }) => {
    const body: Record<string, unknown> = { reservation_id: id, method: "web", locale: payLocale(l) };
    const email = options?.customerEmail?.trim();
    if (email) body.customer_email = email;
    return fetchData("client/payment/mispay/pay", l, { method: "POST", body, ...strict });
  },
  verifyMispayPayment: (payload: { reservation_id: number; attempt_id?: number }, l: string) =>
    fetchData("client/payment/mispay/verify", l, { method: "POST", body: payload, ...strict }),

  // ---- Attachments / doctors ----
  getAttachments: (l: string) => fetchData("attachments", l),
  getAttachment: (id: string | number, l: string) => fetchData(`attachments/${id}`, l),
  uploadAttachment: (formData: FormData, l: string) => fetchData("client/attachments", l, { method: "POST", body: formData, isFormData: true }),
  deleteAttachment: (id: string | number, l: string) => fetchData(`attachments/${id}`, l, { method: "DELETE" }),
  /** Legacy bug fixed: the promise is now returned so the UI can show real failures. */
  doctorApplayment: (formData: unknown, l: string) =>
    fetchData("client/doctors-apply-registration", l, { method: "POST", body: formData, throwOnError: true }),
  validateInviteToken: (token: string, l: string) => fetchData(`client/invite-doctor/${token}`, l, { noCache: true }),
  acceptInviteToken: (token: string, formData: unknown, l: string) => fetchData(`client/invite-doctor/${token}/accept`, l, { method: "POST", body: formData }),
  acceptReservationInvite: (token: string, l: string) => fetchData(token, l, { noCache: true, throwOnError: true }),

  // ---- Leads ----
  getContactMessage: (payload: unknown, l: string) => fetchData("client/contact-messages/send", l, { method: "POST", body: payload }),
  submitCustomerSupport: (payload: { name: string; mobile_phone: string; notes: string; type?: string; lead_source?: string; source?: string }, l: string) =>
    fetchData("client/customer-supports", l, {
      method: "POST",
      body: { name: payload.name, mobile_phone: payload.mobile_phone, notes: payload.notes, type: payload.type || "seo", lead_source: payload.lead_source, source: payload.source },
      ...strict,
    }),

  // ---- SEO text resources ----
  getSiteMap: async (endpoint: string) => {
    try {
      const res = await fetch(new URL(`${process.env.NEXT_PUBLIC_API_URL}/${endpoint}`), { headers: { Accept: "application/xml" }, next: { revalidate: 3600, tags: ["sitemap"] } });
      if (!res.ok) throw new Error(String(res.status));
      return await res.text();
    } catch {
      return null;
    }
  },
  getRobots: async () => {
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/sitemaps/robots.txt`, { headers: { Accept: "text/plain" }, next: { revalidate: 3600 } });
      const txt = res.ok ? await res.text() : "";
      return txt.trim() || null;
    } catch {
      return null;
    }
  },
};

export default ClientAPI;
