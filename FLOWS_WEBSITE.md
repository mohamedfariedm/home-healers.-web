# FLOWS_WEBSITE.md — HomeHealers public website

**Codebase:** `home-healers.-web` (Next.js), branch `main`, commit `29e51b1`. **Reviewed:** 2026-12-05. **Method:** read-only code review. No code was run against any API and no database was touched.
**Labels:** **[V]** = Verified (read in code) · **[I]** = Inferred · **[U]** = Unknown. Paths are relative to the repo root. `(SL)` = `src/app/[locale]/(SharedLayout)`.

> **Corrections to the briefing (section 2), most important first**
> 1. **The website has no customer login.** Every booking is a **guest booking** (`is_guest: true` + `guest_info`). No `Authorization` header is ever sent: `authToken` is hard-coded `undefined` (`(SL)/booking/_components/steps/step5-payment.tsx:64`), and `requiresAuth: true` in `src/app/api/api.ts` sets no token. OTP, Nafath, wallet, referrals and "my reservations" are **not present**. [V]
> 2. **The website never sends `source_campaign`, `reservation_source`, UTM, gclid/fbclid or referrer** with a reservation. It reads UTM parameters in exactly one place: the support-chat start form (`src/components/SupportChat/use-support-chat.ts:readUtm`). So `reservation_source = Website` must be set by the back-end, and any `source_campaign` on a website reservation cannot come from this client. [V]
> 3. **Wallet payment is not used on the website.** `ClientAPI.payReservationWithWallet` exists but nothing calls it. The checkout maps the legacy value `"wallet"` to `"apple_pay"` (`src/lib/payment-summary.ts:normalizeCheckoutPaymentMethod`). [V]
> 4. **Payment providers on the website:** Telr Seamless (card iframe), Telr Hosted (HPP, also used for "Apple Pay"), Tabby **through Telr** (`telr/method/pay`), Tamara, and cash. There is no direct Tabby integration. [V]
> 5. **API group used:** only `client/*` (plus the un-prefixed `attachments`, `sitemaps/robots.txt` and the token-path invite link). The website does not call `application`, `market`, `doctor` or `admin`. [V]

---

## A. Platform overview

| Item | Detail | Evidence |
|---|---|---|
| Stack | Next.js **15.2.8** App Router, React 18, TypeScript, Tailwind, Radix UI/shadcn, i18next (`ar` default without a prefix, `en` under `/en`), framer-motion, Google Maps/Leaflet. | `package.json`, `src/middleware.ts` [V] |
| Rendering | Most pages are server-rendered, with an ISR cache of 60 s on GETs (`next: { revalidate: 60 }`). Booking, payment-result, review, quick-pay and invoice pages are `force-dynamic`. | `src/app/api/api.ts:fetchData`, page files [V] |
| HTTP client | `fetch` wrapper `fetchData` (20 s timeout; 2 retries on GET, 0 on mutations). Sends `Accept-Language` and `language` headers with the locale. | `src/app/api/api.ts` [V] |
| API base | `NEXT_PUBLIC_API_URL` (prod `https://backend.home-healers.com/api`, dev `https://development.home-healers.com/api`). | `.env.local`, `docs/TAMARA_WEBSITE_INTEGRATION.md` [V] |
| Who calls the API | Catalogue GETs run **server-side** (the back-end sees the Next.js server IP and UA). **Booking, payment, coupon, review, lead and chat calls run in the browser** (the back-end sees the real client IP and UA). | `"use client"` components [V] |
| Auth | **None for customers.** A NextAuth v5 credentials scaffold exists (`src/auth.ts`) but is dead: it posts to `/api/custom-auth`, which does not exist, and nothing calls `signIn`. Support chat has a `registerSupportAuth` hook that is never registered. | `src/auth.ts`, `src/lib/support-chat/auth.ts` [V] |
| Realtime | Laravel Echo + pusher-js against **Reverb**, used only for support chat (`private-support.ticket.{id}`), with polling as a fallback. | `src/lib/support-chat/realtime.ts` [V] |
| Third-party tags | GTM, GA4 (gtag) and Microsoft Clarity, injected **only in production** and **only after the first pointer, key or touch event, or after 60 s**. | `src/components/AnalyticsScripts.tsx` [V] |
| Deploy | `nixpacks.toml` runs **`yarn dev -p 3000`** (dev server) with an empty build phase. A `config` file holds manual `yarn build` steps for a VPS. Which one production uses: [U]. | `nixpacks.toml`, `config` [V] |
| Users | Anonymous visitors and patients (guest bookings), doctors applying or accepting invitations, SEO and campaign traffic. | — |

## B. Screen / route inventory

Arabic routes have no prefix and English routes use `/en/...`. All `client/...` paths are relative to `{API}`.

| Route | Purpose | Main API calls | Who |
|---|---|---|---|
| `/` | Home: hero, categories, packages, reviews, blogs, FAQ, app download | `client/pages/home`, `client/settings`, `client/categories`, `client/packages`, `client/packages-featured`, `client/client-reviews`, `client/reviews`, `client/news?show_home` | Public |
| `/about` | About, doctors, FAQ | `client/pages/about-us`, `client/doctors`, `client/faqs`, `client/settings` | Public |
| `/categories` | Category grid | `client/categories`, `client/settings` | Public |
| `/categories/[slug]` | Category detail (slug only; a numeric id returns **410**) | `client/categories/{slug}` | Public |
| `/categories/[slug]/[serviceSlug]` | Service detail → CTA to booking | `client/services-slug/{slug}`, `client/categories/{slug}` | Public |
| `/offers` | Offers listing with filters (offers are packages with `type=offer`) | `client/packages?...`, `client/packages-featured`, `client/categories` | Public |
| `/offers/[slug]` | Offer detail, related offers | `client/offers/{slug}`, `client/packages/{id}/related` | Public |
| `/offers/[slug]/book` | Offer checkout (one page) | `client/offers/{slug}`, countries/states/nationalities, `client/booking-with-packages`, payment endpoints | Public |
| `/claim-offer` | Checkout after the offer popup (coupon pre-applied, free-session support) | categories, doctors, countries, states, nationalities, `client/reservations`, `client/reservations/apply-coupon`, payment endpoints | Public (needs popup state in localStorage) |
| `/booking` (`?packageId=`) | Main 6-step booking wizard | See C.3 | Public |
| `/booking/quick-pay/[reservationId]` | Payment page for a quick booking; **works from the id alone** | `client/payment/summary/{id}`, payment endpoints | Anyone with the id |
| `/success/[ref]`, `/failed`, `/failed/[ref]`, `/canceled/[ref]` | Payment return pages; poll the authoritative status | `client/reservations/{id}`, `telr/seamless/verify`, `tamara/verify`, retry via `telr/pay` / `telr/method/pay` / `tamara/pay` | Public, noindex |
| `/review/[reservationId]`, `/reservations/review/[reservationId]` | Rate doctor and service (two near-duplicate copies) | `POST client/reservations/review/{id}` | **Anyone with the id; no token** |
| `/invoice/[slug]` | View and download the invoice PDF | `client/invoice/{id}` | **Anyone with the id** |
| `/blog`, `/blog/[slug]` | Blog with an inline lead form | `client/news`, `client/news-slug/{slug}`, `POST client/customer-supports` | Public |
| `/contact` | Contact page and form | `client/settings` only (**the form does not submit; see F.1**) | Public |
| `/doctors-apply` | Doctor recruitment form (multi-step, with uploads) | `client/nationalities`, `POST client/attachments`, `POST client/doctors-apply-registration` | Public |
| `/invite-doctor/[token]` | Doctor accepts a reservation invitation | `GET {API}/{token}` | Invited doctor |
| `/[slug]` | CMS landing pages (from `settings.landing_pages`) | `client/settings`; the form posts `client/contact-messages/send` **or** opens WhatsApp | Public (campaign LPs) |
| `/doctor/*`, `/home/*`, `/reservation/*`, `/service/*` | App deep-link bridge: mobile UA → HTML that opens the app or store; desktop → redirect to the website | `client/settings` | Public |
| `/privacy`, `/terms` | Legal | `client/settings` | Public |
| `sitemap.xml`, `robots.txt`, `llms.txt` | SEO (proxied from the back-end) | `{API}/sitemaps/...` | Bots |
| Global: offer popup | Lead plus coupon popup, configured in `settings` | `client/coupons`, `POST client/customer-supports` | Public |
| Global: support chat widget | Live chat with support (guest by phone) | `client/support-chat/*` (see C.9) | Public |
| Global: floating contact | WhatsApp, live chat, phone buttons | none (links) | Public |

## C. Core flows, step by step

### C.1 Sign-up / login / OTP / Nafath / guest mode
**Not present** (except guest mode). Every reservation is a guest reservation. Identity is the free-text `guest_info` (name, mobile, email, national id, date of birth, gender, nationality). The website does not verify the phone with OTP, so mobile numbers on website reservations are **unverified** [V: `booking-flow.tsx:submitBooking`]. The back-end's dedup and linking of guests to existing clients: [U].

### C.2 Browse services, categories, packages, search, offers, banners
1. Home → server GETs listed in B (cached 60 s). No client-side analytics for impressions. [V]
2. A category or service card click → `/categories/...` or `/booking`. GTM gets `ui_click` plus a named event (`category_click`, `booking_click`, `offer_click`) from the `GtmClickTracker` click listener. [V]
3. `/offers` filters → `GET client/packages` with query params (category, price, sort; `limit` capped at 100) in the browser (`OffersListingClient.tsx`). **The filters and search terms are not stored by the back-end beyond the access log** [I].
4. Booking step 1 "symptoms search" filters only the categories already loaded, on the client (`symptoms-search-modal.tsx`). **No search API exists and no search term is sent anywhere.** [V]
5. Offer popup (`OffersPopup.tsx`): shown by a trigger (time, scroll or exit; config in `settings`). Fires `offer_popup_view`, `offer_popup_close` and `offer_popup_submit` (plus `generate_lead` if configured). A submit may create a `CustomerSupport` lead (`type: "seo"`) and save a pending claim in localStorage. [V]

### C.3 Create a booking (`/booking`, `booking-flow.tsx`)
All wizard state lives in **localStorage `bookingData`**. Patients and addresses are kept in `savedPatients` and `savedLocations`, so **PII stays in the browser** [V].

| # | User action / screen | API | Stored / tracked |
|---|---|---|---|
| 1 | Step 1: choose a **category** (service selection is off: `SHOW_SERVICE_SELECTION_STEP` in `src/lib/booking-config.ts`). `?packageId=` preselects a package and may skip to step 2; an offer package redirects to `/offers/{slug}/book`. | none (data preloaded server-side: doctors, packages≤100, categories, countries, states, cities, nationalities, services) | localStorage only. **No back-end record.** |
| 1b | **Quick booking** form on step 1 (name, mobile, nationality, city, address, pain) | `POST client/quick-booking` with `is_guest`, `guest_info`, `pain_location`, `notes`, address fields, **`sub_total` / `total_amount` defaulting to 500** set by the client | Reservation created → `/booking/quick-pay/{id}`. GTM `reservation_created {source: quick_booking}` |
| 2 | Step 2: choose a **doctor** (list filtered by category on the client; refetch sorted by `city_id` / `gender`). Package picker. | `GET client/doctors?city_id&gender` | localStorage. Doctor-profile modal is client-only. |
| 3 | Step 3: **address** (Google Maps picker, saved locally) and **dates**. Time slots are a **hard-coded list of 8 slots** (09–11, 14–16, 19–20) and every session is 1 hour long. **There is no availability or doctor-schedule API.** Only **≥1 date** is required, whatever the `sessions_count`. | none | localStorage |
| 4 | Step 4: **patient(s)** (add-patient modal) and health info (pain location required; symptoms, history, medications, allergies and notes are optional free text). Attachments optional. | On "Next": `POST attachments` per file (`attachment[]`), then **`POST client/reservations`** (single or custom) **or** `POST client/booking-with-packages` (package) | **This is the moment the draft is created.** Body: `category_id`, `service_id`, `doctor_id`, `sessions_count`, `sub_total` and `total_amount` (client-computed; removed for packages), `transaction_reference: "txn_<Date.now()>"`, `pain_location`, `notes` (5 fields **concatenated into one string**), `dates[] {start_time,end_time,time_period}`, `attachments[]`, `nationality_id`, `is_guest`, `guest_info{...}`, `address_city/country/state/link`, `package_id`. Response fields used: `id`, `patient`, `client_id`, pricing. Then `GET client/payment/summary/{id}`. `reservationId` is saved in localStorage. GTM `reservation_created {reservation_id, source: booking_flow, package_id, doctor_id, category_id}` |
| 5 | Step 5: payment method plus **coupon** (custom bookings only; coupons are disabled for packages) | `GET client/payment/tamara/config`, `GET client/coupons?is_active=1&limit=20`, `POST client/reservations/apply-coupon {reservationId, coupon_id}`, `POST .../remove-coupon`, `GET client/payment/summary/{id}` after each change | See C.4 |
| 6 | Step 6: confirmation (cash only; online methods go to `/success`) | none | Receipt PDF generated on the client (`success-receipt-pdf.tsx`); GTM `receipt_download` |

Errors: a package out of stock (`ClientApiError.isPackageOutOfStock`) opens a dialog. A reservation created without a client throws `reservationWithoutClient` (known back-end bug: orphan reservations, `docs/qa/PAYMENT_INTEGRATION_AUDIT_FIX_REPORT.md`). Other API errors are shown as a toast. [V]

**Other booking entry points that create reservations** [V]:
- `/offers/[slug]/book` (`OfferBookingClient.tsx`) → `POST client/booking-with-packages` (`is_guest`), GTM `source: offer_booking`.
- `/claim-offer` (`ClaimOfferClient.tsx`) → `POST client/reservations`, then `apply-coupon` with the popup coupon (supports `free_service` coupons, where cash or a zero total is possible), GTM `source: claim_offer`.

### C.4 Payment
Common rules: amounts come from the back-end (`payment/summary`); the client never sends an amount to the pay endpoints. `pendingPayment {reservationId, provider, method, attemptId, orderId, expiresAt}` is saved in localStorage before a redirect (`src/lib/checkout-storage.ts`). [V]

| Method | Steps | Endpoints |
|---|---|---|
| **Card (Telr Seamless)** | Load the Telr JS SDK → tokenise the card in an iframe → pay → if `challenge_url` (3DS), show it in an iframe and poll verify → paid: `/success/{paymentId or id}` | `GET client/payment/telr/seamless/config`, `POST .../telr/seamless/pay {reservation_id, card_token, locale, customer_email?}`, `POST .../telr/seamless/verify {attempt_id, reservation_id}` (`TelrSeamlessPanel.tsx`) [V] |
| **Telr Hosted (HPP)** | Used as the card fallback and for **"Apple Pay"** → redirect to Telr | `POST client/payment/telr/pay {reservation_id, method:"web"}` → `redirect_url` [V] |
| **Tabby (via Telr)** | Redirect to a Telr hosted page with Tabby | `POST client/payment/telr/method/pay {reservation_id, method:"tabby", locale}` (`src/lib/telr-seamless/tabby-flow.ts`). QA reports Telr returning *"Invalid Payment Page Session"* in sandbox (`docs/qa/TELR_TABBY_SANDBOX_E2E_REPORT.md`). [V] |
| **Tamara** | Shown only if `tamara/config.enabled` and the summary includes `tamara` → redirect to `checkout_url` → the back-end return URL redirects to `/success|/failed|/canceled` | `GET .../tamara/config`, `POST .../tamara/pay {reservation_id, method:"web", locale, customer_email?}`, `POST .../tamara/verify` [V] |
| **Cash** | Confirm → `payment_status: cash_pending` → step 6 | `POST client/payment/cash/pay {reservation_id}` [V] |
| **Wallet** | **Not present** | — |

Return handling (`src/components/success.tsx`, `fail.tsx`, `canceled.tsx`) [V]:
- `/success` **does not trust the URL**. It polls the status **12 × 2.5 s** (`GET client/reservations/{id}`, verify endpoints). Paid → clear storage. Unpaid → `/failed`. Still pending → a "confirming" view, with no further polling.
- `/failed` → "Retry payment" button (GTM `payment_retry`). It first checks whether the payment is already paid or in progress, then restarts with the same provider (Tamara, Tabby, or hosted Telr).
- **The reservation id comes from localStorage.** If the user returns on another browser or device, or with storage cleared, `/success` shows "reservation id missing" and **redirects home** [V].
- Payment timeout: Seamless and Tamara sessions honour `expires_at`, and a reused session is refused when it has expired. No client-side timer cancels the reservation [V].

### C.5 Abandoned booking
- **Steps 1–3 and most of step 4 leave no back-end record.** The draft exists only in localStorage `bookingData` (restored if the user returns to `/booking` in the same browser). [V]
- **The reservation is created when step 4 is submitted**, before any payment choice. A user who leaves on step 5, or abandons a Telr/Tamara/Tabby page, leaves an unpaid reservation (status presumably Draft 7 / PendingPayment 8 [I]).
- `client_last_activity_at` / `abandoned_reminder_sent_at`: the website sends **no heartbeat or activity call** [V]. Any value comes from back-end actions (create, summary, pay) [I].
- **Recovery entry point:** there is no "resume" link or page that reads a recovery token. However, **`/booking/quick-pay/{reservationId}` works with only the id** (it falls back when sessionStorage is empty: `QuickBookingPayClient.tsx`), so it can serve as a recovery payment link today [V/I]. Coupons cannot be applied on that page [I].

### C.6 After booking: reminders, rescheduling, cancellation, rework
**Not present.** The website has no reservation list, reschedule, cancel (and no cancellation reasons) or rework request. Reminders come from the back-end or other channels [U].

### C.7 Session day
Doctor attendance, signature and completion: **not present** (doctor app). **Rating:** `/review/{reservationId}` (link presumably sent by WhatsApp or SMS [I]) → `POST client/reservations/review/{id} {doctor_rate, doctor_comment, reservation_rate, reservation_comment}`. No token check on the client, so anyone who knows an id can post [V]. GTM `review_submit`. Public reviews are shown on home from `client/reviews` and `client/client-reviews`. **Invoice:** `/invoice/{id}` → `client/invoice/{id}` + PDF (GTM `invoice_download`) [V].

### C.8 Wallet, welcome bonus, coupons, referrals
- Wallet, welcome bonus, referrals: **not present**. [V]
- Coupons: **the client fetches the active coupon list** (`GET client/coupons?is_active=1`) **without auth** and matches the code typed by the user against it. The fallback search uses a **substring match** (`step5-payment.tsx:applyCoupon`), so a partial or typo code can resolve to a *different* coupon. Each apply calls `apply-coupon`. **Failed coupon attempts (code not found) are never sent to the back-end.** [V]
- Offer-popup coupons: carried in localStorage → `/claim-offer` → `apply-coupon`. The popup id is not sent with the reservation, **so there is no server link between popup → lead → reservation** [V].

### C.9 Chat and support
| Channel | Flow | Back-end record |
|---|---|---|
| **Support chat widget** (`src/components/SupportChat/*`) | Phone form (name, phone, honeypot `company`) → `POST client/support-chat/session {session_id, phone, name, page_url, referrer, utm{source,medium,campaign,term,content}}` (header `X-Support-Session`) → tickets/messages (`GET/POST tickets`, `tickets/active`, `tickets/{id}/messages`, `/messages/media` (image, voice), `/read`, `/close-request`, `DELETE session`); realtime `config` + Reverb; polling every 5 s, 30 s or 45 s | **Yes.** This is the only flow that sends UTM, referrer and landing URL. [V] |
| WhatsApp | Floating button, footer, landing forms → `wa.me` links (GTM `whatsapp_click`) | **None.** Landing-page forms with a WhatsApp link send the lead **only to WhatsApp** (`LandingForm.tsx`). [V] |
| Phone | `tel:` link (GTM `phone_click`) | None |
| Blog lead form | `POST client/customer-supports {name, mobile_phone, notes:"Service: …\n…", type:"seo"}` | Yes (`CustomerSupport`), **without source page or UTM fields**, only free text [V] |
| Offer popup lead | Same endpoint, `type:"seo"`. Popup name, coupon, page URL, device and trigger are packed into `notes` text. If the mobile field is hidden, it sends the placeholder mobile `"0500000000"`. | Yes, but not structured [V] |
| Contact page form | **Does not call any API.** It fires GTM `contact_form_submit` and shows `alert()` (`ContactForm.tsx:handleSubmit`). | **None: leads are lost** [V] |
| Landing form (no WhatsApp configured) | `POST client/contact-messages/send` (form fields as-is) | Yes [V] |
| Doctor chat | Not present | — |

### C.10 Notifications
Push, SMS and geo-region notifications: **not present** on the website. Mobile deep links: `/doctor|home|reservation|service/*` show a bridge page that opens the app or the store. **The iOS App Store URL is a placeholder (`id123456789`)** in `src/lib/deep-link.ts:20` and `src/lib/deep-link-mobile-html.ts:4` [V]. No attribution parameters are added to store links [V].

### C.11 Admin- and doctor-specific flows on the website
- **Doctor recruitment** `/doctors-apply` → uploads + `POST client/doctors-apply-registration`. `ClientAPI.doctorApplayment` **does not return the promise**, so the UI shows success even when the API fails (`src/app/api/api.ts`, `doctor-registration-form.tsx:241`). [V]
- **Doctor invitation** `/invite-doctor/{token}` → `GET {API}/{token}`. The token is used as the whole path. [V]
- Assignment, dashboards, targets, withdrawals: not present.

## D. Data captured vs. data missing

**D.1 Sent by the website but probably not stored or used** [I unless noted]
| Data | Where |
|---|---|
| Browser UA, IP, `Accept-Language` / `language` on booking and payment calls | All client-side mutations (only if the back-end logs them) |
| `transaction_reference: "txn_<ms>"` (client timestamp at submit) | `client/reservations` [V] |
| Health details (symptoms, history, medications, allergies), **joined into one `notes` string** | [V] cannot be analysed |
| `time_period` (morning, afternoon, evening) for each date | [V] |
| Offer-popup metadata (popup name, coupon, page URL, device, trigger) **inside `notes` text** | `customer-supports` [V] |
| Support-chat `page_url`, `referrer`, `utm` | `support-chat/session` [V]. Is it linked to later reservations? [U] |

**D.2 Not sent, but cheap to send** [V that it is absent]
- `utm_*`, `gclid`, `fbclid`, `ttclid`, `document.referrer`, landing page and first-touch timestamp on **reservation create, quick booking and leads**.
- Booking `entry_point` (booking_flow, quick_booking, offer_booking, claim_offer: the values already exist in GTM), `popup_id`, `package_source`.
- Step entry and exit events (steps 1–4 are invisible to the back-end), and the time spent on each step.
- Failed coupon codes (code not found).
- Selected-but-unavailable payment methods, and payment-method switches.
- Device class, viewport, locale (`ar` / `en`) as a structured field.
- Session id for the visitor (anonymous id) to join leads, chat and reservations.

**D.3 Third-party analytics**
| Tool | Events | Mirrored in our DB? |
|---|---|---|
| GTM + GA4 | `ui_click` (every click), `form_submit`, named clicks (`booking_click`, `offer_click`, `whatsapp_click`, `phone_click`, `download_app_click`, `category_click`, `blog_click`, `payment_retry`, `receipt_download`, `invoice_download`, `go_home_click`, `language_switch`*), `reservation_created {reservation_id, source, package_id, doctor_id, category_id}`, `reservation_payment {reservation_id, payment_method, source, checkout}`, `review_submit`, `blog_lead_submit`, `doctor_apply_submit`, `landing_form_submit`, `contact_form_submit`, `offer_popup_view`, `offer_popup_close`, `offer_popup_submit`, `popup_view`, `generate_lead` | **No.** Only the reservation itself exists in the DB. |
| Microsoft Clarity | Session recordings and heatmaps (no custom events) | No |

\* `language_switch` is defined in `GTM_EVENTS`, but I found no call site [V].

Problems with this tagging [V unless noted]:
- **`reservation_payment` fires when payment *starts*** (before the redirect or iframe), **not when it is confirmed**. **No event fires on a verified "paid"** in `/success`. GA therefore cannot measure real conversions or revenue.
- Tags load only after the first interaction or 60 s, so **visitors who bounce without interacting are under-counted**. Campaign landings that bounce do not appear at all.
- No `page_view` push on client-side route changes. GA4 relies on the built-in history-change setting [I].
- GTM and GA gtag are both injected, so there is a risk of duplicate `page_view` events depending on the GTM configuration [I].
- **No cookie or consent banner** exists, yet Clarity records sessions (a compliance risk under PDPL) [V absent].

**D.4 How `source_campaign` / `reservation_source` is determined**
The website sends neither field [V]. The back-end must derive `reservation_source = Website` from something: the route group (`client/*`), the `is_guest` flag, a header, or the absence of an app token [U, needs a back-end check]. Things that can make it wrong:
1. If the mobile app also calls `client/*` endpoints for guests, route-based attribution mixes the two channels [I].
2. Quick-pay and retry links opened on the app or another device do not change the source.
3. All campaign context (UTM, LP slug, popup) is lost at the browser, so **`source_campaign` is always empty for website bookings** unless the back-end sets it from something else [I].

## E. Funnel instrumentation

| Funnel step (website) | Reliable, queryable back-end record of **entering** | Of **leaving** / outcome |
|---|---|---|
| Landing / page view | **No** (GA4 only, under-counted) | No |
| Category or offer viewed | **No** (server GET logs at most, and cached 60 s) | No |
| Booking step 1 (category) | **No** (localStorage) | No |
| Step 2 (doctor) | **No** (the `client/doctors` refetch is not tied to a visitor) | No |
| Step 3 (address, dates) | **No** | No |
| Step 4 submit → reservation created | **Yes**: `reservations` row (+ `reservation_dates`, attachments) | Partly: the status stays unpaid |
| Step 5: summary viewed | **Partly**: `payment/summary` GETs are not stored [I] | No |
| Coupon applied / removed | **Yes**: reservation coupon fields [I] | Failed attempts: **No** |
| Payment started | **Partly**: Telr / Tamara attempt rows (`attempt_id` exists) [I] | Yes: verify and webhook update `payment_status` [I] |
| Payment confirmed | **Yes**: `payment_status = paid`, `paid` | — |
| Cash chosen | **Yes**: `payment_status = cash_pending` | Collection: back-end or doctor [U] |
| Return page reached (`/success`, `/failed`, `/canceled`) | **No** | No |
| Retry payment | **Partly**: a new pay attempt row [I] | — |
| Quick-booking form | **Yes**: `client/quick-booking` reservation | Partly |
| Offer popup shown / submitted | Shown: **No**. Submitted: **Partly** (`CustomerSupport`, unstructured) | No link to the reservation |
| Support chat started | **Yes** (session + ticket, with UTM) | Yes (ticket state) [I] |
| Contact-page form | **No: nothing is saved** | — |
| Review submitted | **Yes**: review row | — |

## F. Pain points and known issues (ranked by impact)

1. **Secrets committed to the repo** [V]. `config` contains a **server SSH login and password**. `.env.local` is tracked, with `AUTH_SECRET` and the Google Maps key. `src/app/api/apiClient/apiClient.ts` has a hard-coded fallback API key (legacy `advix.ai` template). *Rotate them all and purge them from history.* (No values are reproduced here.)
2. **Contact-page form drops every lead** (`alert()` only, no API call) [V].
3. **No server-side attribution at all** for bookings and most leads (see D.2 and D.4), so channel and cohort economics cannot be computed for the website.
4. **GA conversions are wrong**: payment "starts" are counted as payments, and no confirmed-purchase event exists (see D.3).
5. **Doctor applications report success on failure** (missing `return` in `doctorApplayment`) [V].
6. **Coupon substring matching** can apply the wrong coupon, and the full active coupon list is exposed to anonymous users [V].
7. **Unauthenticated access by sequential id**: anyone can post a review for any reservation and read any invoice (`client/invoice/{id}`, which contains customer data) [V client side; back-end enforcement [U]].
8. **Fake time slots**: 8 fixed hours, no doctor availability, and only ≥1 date required for multi-session bookings. This causes later manual rescheduling by staff [V code; staff impact [I]].
9. **Quick booking** creates a reservation with **client-default `sub_total` / `total_amount = 500`** (`step1-specialty-selection.tsx`) [V]. The back-end must override it (summary is authoritative per the QA docs).
10. **`/success` depends on localStorage**: a cross-device return falls back to the home page, and the user may think the payment failed and pay again or call support [V].
11. **Unverified guest identity** (no OTP), so duplicate or fake mobiles are possible and one person can appear as several "clients" [V/I].
12. **Orphan reservations without a client** are still creatable on the back-end (QA report, reservation example "30xx") [V doc].
13. **Tabby via Telr not working in sandbox** ("Invalid Payment Page Session"); back-end items TBY-02/03/04 are listed as blockers in `docs/TELR_TABBY_BACKEND_REQUIREMENTS.md` [V doc]. Current production state: [U].
14. **Apple Pay option** is rendered on booking step 5 even though `payment-methods.ts` disables it, and it routes to hosted Telr [V].
15. **iOS App Store link is a placeholder** (`id123456789`) on the deep-link bridge pages [V].
16. Ops: `nixpacks.toml` starts the **dev server** (`yarn dev`) [V]. If used in production, it is slower and less stable.
17. Two duplicate review routes (`/review/...` and `/reservations/review/...`) with diverging copies [V].

## G. Gaps against the five features

| Feature | What the website provides today | What is missing | Smallest change |
|---|---|---|---|
| **1. Booking funnel + abandoned recovery** | A reservation row at step-4 submit; payment status; GTM step-less events | Steps 1–3 and step-4 entry are invisible; no visitor id; no return-page hits | **Client:** send `POST client/funnel-events {anon_id, step, reservation_id?, meta}` on each step change (or one `booking_session` row updated by PATCH). **Back-end:** store it. Use `/booking/quick-pay/{id}` as the recovery link, adding `?utm_source=recovery&coupon=` support. |
| **2. Channel & cohort economics** | Nothing structured (UTM only in support chat) | UTM, click ids, referrer, landing page, first-touch time | **Client:** capture the first-touch UTM, click ids, referrer and landing page in a first-party cookie (90 days) and send an `attribution{}` object with `client/reservations`, `quick-booking`, `booking-with-packages`, `customer-supports` and `contact-messages`. **Back-end:** accept it, and fill `source_campaign` from it. |
| **3. Capacity vs demand** | Requested date, `time_period`, city text, `doctor_id` and category per reservation | Real availability; demand never booked (users who leave at step 3); city is free text (`address_city`) rather than an id | **Back-end:** a doctor availability endpoint. **Client:** use it in step 3 and send `city_id` / `state_id` ids (already loaded in the page) instead of names. Log "no slot or doctor found" in step 2. |
| **4. Cancellation & quality drivers** | Reviews (doctor and service rating + comments) | No cancellation on the website; health info is unstructured `notes` | **Client:** send `pain_location`, `symptoms`, `medical_history` etc. as separate fields. **Back-end:** store them separately. Reviews: require a signed token in the review link. |
| **5. Payments reconciliation + coupon ROI** | Attempt ids (Telr Seamless, Tamara), verify calls, coupon apply | Failed coupon attempts; payment start/abandon on the provider page; cross-device success | **Client:** send `coupon_attempt {code, result}`; fire GTM `purchase` only after verified paid (with `value`, `currency`, `coupon`). **Back-end:** a reconciliation view over attempts vs `payment_status`. Add a server-side GA4 Measurement Protocol `purchase` from the webhook. |

## H. Opinion: top 5 ideas (ranked)

| # | Idea | Question it answers | Data needed | Effort | Risk |
|---|---|---|---|---|---|
| 1 | **First-touch attribution object on every reservation and lead** (cookie → API) | Which campaigns, landing pages and popups produce *paid* bookings, and at what coupon cost? | `utm_*`, `gclid`/`fbclid`, referrer, landing path, `popup_id`, `entry_point`, anon id | S (client) + S (back-end column / JSON) | Low. Needs a consent banner first (PDPL). |
| 2 | **Server-side funnel event table** (`booking_funnel_events`) fed by the website and app | Where users drop: category → doctor → schedule → patient → pay; abandoned value per step | anon_id, step, ts, reservation_id, category/doctor/package ids, device, locale | M | Low; volume is small |
| 3 | **Confirmed-purchase signal from the back-end** (webhook → GA4 Measurement Protocol + `reservation_payments` ledger) | True conversion rate and ROAS by channel; reconciling Telr, Tamara and cash | Payment attempt rows, provider ids, amounts, coupon, attribution | M | Medium (provider webhooks) |
| 4 | **Lost-demand log**: step 2 "no doctor in city or category", step 3 dates and times requested | Where to recruit doctors, and which hours to cover | city_id, category_id, gender filter, requested slots, outcome | S–M | Low |
| 5 | **Unified lead record** (contact form fix + structured `CustomerSupport` fields + WhatsApp-click logging with lead id) | Lead → booking conversion by source; response time of sales | lead source, page, utm, service, phone hash, later reservation id | S | Low; fix the contact form first |

## I. Open questions

| Question | Who would know |
|---|---|
| How does the back-end set `reservation_source` for `client/*` requests? Does the mobile app also use `client/*` guest endpoints? | Back-end team |
| Which reservation status does a website create get (Draft 7 vs PendingPayment 8)? Who changes it to Canceled or Failed when payment is abandoned, and when? | Back-end (scheduled commands) |
| Do `client/invoice/{id}` and `client/reservations/review/{id}` enforce any ownership or token server-side? | Back-end |
| Are guest bookings de-duplicated or linked to existing clients by mobile? | Back-end |
| Is Tabby-via-Telr live in production, and is Telr `test_mode` off in production? | Back-end / ops |
| Which deploy is production: nixpacks (`yarn dev`) or the manual VPS `yarn build`? | DevOps |
| Is GA4 enhanced-measurement history-change on? What do the GTM tags forward (Meta, TikTok, Snap pixels)? The container is not in the repo. | Marketing / GTM owner |
| How are review links and quick-pay links delivered to patients (WhatsApp template? SMS?)? | Operations / back-end |
| Does the back-end store support-chat UTM and link it to a later reservation? | Back-end |

---

### Checklist

- **Flows covered:** 2 Browse/offers/popup · 3 Booking (wizard, quick booking, offer book, claim-offer) · 4 Payment (Telr Seamless, Telr Hosted/"Apple Pay", Tabby-via-Telr, Tamara, cash, retry, return verification) · 5 Abandonment (partial: draft at step 4, quick-pay as a recovery link) · 7 Review + invoice · 8 Coupons · 9 Support chat, WhatsApp, leads · 11 Doctor apply, doctor invite.
- **Flows skipped (not present on the website):** 1 Login/OTP/Nafath (guest only) · 6 Reschedule/cancel/rework · 7 Attendance and signature · 8 Wallet, welcome bonus, referrals · 10 Push, SMS, geo notifications · 11 Admin and doctor operations.
- **Three most important gaps:**
  1. **No attribution reaches the back-end** for website bookings or leads (UTM only in support chat), so `source_campaign` cannot be correct for this channel.
  2. **No server record of booking steps 1–3** and no confirmed-purchase analytics event, so the funnel and conversion rate cannot be measured.
  3. **Leads are lost or unstructured**: the contact form saves nothing, WhatsApp landing leads are not stored, and popup and blog leads are free text with no link to reservations.
