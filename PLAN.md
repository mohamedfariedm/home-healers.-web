# Home Healers v2 — Rebuild Plan

New project, built beside the old one (`D:\homeHellars Website`, left untouched).
Goal: **identical design, identical API contract, identical behaviour — much faster, better SEO.**

## 1. What I found in the current site (root causes of "slow")

| # | Finding | Impact |
|---|---------|--------|
| 1 | `middleware.ts` calls the backend with `cache: "no-store"` (up to 8 s timeout) on **every page request** (`isMissingPage`, `isWrongLanguageBlog`) | +1 backend round trip on every TTFB; ISR/CDN caching is defeated |
| 2 | `public/` is **97 MB**: a 20 MB `about.svg`, 12 MB `articles/1.svg`, 4 MB product svgs, 2.7 MB PNG logos, 5 MB mp4 — "SVGs" are base64 rasters | Huge LCP on mobile (about page LCP 9 s even after patches) |
| 3 | 175 `"use client"` files, 37 import `framer-motion`, 59 use `react-i18next` | ~255 kB shared JS, TBT 1.3 s on booking |
| 4 | i18next shipped to the browser (resources serialized into HTML + client provider) | Extra JS + HTML bytes on every page |
| 5 | Heavy libs in dependencies: `@faker-js/faker`, `tsparticles`×3, `html2canvas`, `jspdf`, `@react-pdf/renderer`, `leaflet`+`@react-google-maps`, `swiper`+`embla`, `next-auth` (dead code), `pusher-js`/`laravel-echo` | Bundle bloat; several are only needed on one rare route |
| 6 | Root layout wraps everything in Theme + Ramadan + Direction + i18n providers (forced light theme anyway) | Hydration cost on every route |
| 7 | Lighthouse (their own reports): mobile Perf 45–85, booking 45, LCP 4–7 s | Confirms above |
| 8 | Secrets committed (`.env.local`, server password in `config`, fallback key in `apiClient.ts`) | Security — **not copied** to v2 |
| 9 | `nixpacks.toml` runs `yarn dev` in production | Dev server in prod |
| 10 | Missing SEO pieces: metadata scattered, 410 HTML hand-rolled in middleware, robots/sitemap proxied through API routes | Fragile SEO |

## 2. Principles

1. **Server Components by default.** Client JS only for: booking wizard, payment panels, forms, chat, menus, carousels.
2. **Zero-JS i18n:** typed JSON dictionaries resolved on the server; client components receive only the strings they need as props. No i18next in the browser.
3. **Static + ISR first.** Pages are statically generated per locale (`ar` default un-prefixed, `en` under `/en`) and revalidated by tag/time. No API calls in middleware.
4. **Same API, same payloads.** One typed server/client fetch layer (`src/lib/api`) that preserves every endpoint, header (`Accept-Language`, `language`), payload and error shape from the old `api.ts`. Only caching and de-duplication change.
5. **Heavy things load on demand:** PDF/receipt, maps, confetti, chat realtime, Telr/Tamara SDKs.
6. **CSS over JS animation.** `framer-motion` → CSS transitions/keyframes + `IntersectionObserver` reveal (tiny helper). Carousels → CSS scroll-snap (+ one small client island).
7. **Assets:** every image converted to AVIF/WebP at the right size by a script; fake-SVG rasters replaced; hero preloaded; video lazy with poster.
8. **Design parity:** copy `tailwind.config.ts` tokens + `globals.css` variables verbatim; port components one-to-one visually; compare screenshots old vs new.

## 3. Target stack

- Next.js 15 (App Router) · React 19 · TypeScript strict · Tailwind 3.4 (same tokens, so design is identical)
- `next/font` Alexandria (same font, subset arabic+latin, swap)
- Radix primitives only where needed (dialog, select, accordion, tabs), imported per-package
- `lucide-react` (tree-shaken), `zod` + `react-hook-form` for forms only on form routes
- No: next-auth, i18next, framer-motion, faker, tsparticles, swiper, html2canvas, next-themes

## 4. Architecture

```
src/
  app/
    [locale]/                 # ar (no prefix via rewrite) | en
      layout.tsx              # html/body, font, JSON-LD, header/footer — all server
      page.tsx                # home (ISR)
      about, categories, offers, blog, contact, privacy, terms, doctors-apply
      booking/ (+quick-pay), offers/[slug]/book, claim-offer
      success|failed|canceled/[slug], review/[id], invoice/[slug], invite-doctor/[token]
      [slug]/                 # CMS landing pages
      (deeplink)/doctor|home|reservation|service
    robots.ts  sitemap.ts  manifest.ts  llms.txt/route.ts   # native metadata routes
  lib/
    api/        # fetch core, endpoints, types  (1:1 with old ClientAPI)
    seo/        # createMetadata, JSON-LD builders, hreflang
    i18n/       # dictionaries (ar.json/en.json), getDictionary, t()
    payments/   # telr-seamless, tamara, tabby-flow (lazy)
    analytics/  # GTM/GA/Clarity loader (idle + interaction), dataLayer helpers
  components/   # ui/, layout/, home/, offers/, booking/, ...
  middleware.ts # ONLY locale rewrite + deep-link UA bridge; zero network calls
```

### Middleware fix (biggest TTFB win)
- Keep: `/ar` → `/` 301, locale rewrite, mobile deep-link bridge (pure string/UA logic).
- Remove network calls. The **410 / missing-page / wrong-language-blog** checks move into the page components (`notFound()` / `permanentRedirect` / 410 via route handler), where the same API response is already fetched and cached (`React.cache` + `fetch` tags). Same status codes, no extra request.

### Data layer
- `fetch(url, { next: { revalidate: 300, tags: [...] } })` for public GETs; `no-store` only for payment/reservation state.
- Parallel fetches with `Promise.all`, `React.cache` de-dupe, **slim payloads** at the boundary (as the old `public-payload.ts` did) so RSC payloads stay small.
- Timeout 8 s + 1 retry on GET (old: 20 s × 3) to stop slow backend from blocking renders; stale-while-revalidate keeps pages instant.
- Optional `/api/revalidate` webhook (secret from env) so CMS edits go live immediately.

### SEO
- `generateMetadata` per route from `settings.seo` (same source), canonical + hreflang `ar-SA`/`en-SA`/`x-default`.
- JSON-LD: Organization, WebSite, BreadcrumbList, Article, FAQ, Service/Offer, LocalBusiness/MedicalBusiness.
- Native `sitemap.ts` / `robots.ts` (still sourced from backend sitemap where it exists), `llms.txt`.
- Semantic HTML, one `h1` per page, alt text from CMS, `lang`/`dir` correct, 410 for retired URLs preserved.
- Legacy redirects preserved (`/booking-session` → `/booking`, retired roots → 410).

### Performance budget (targets)
| Metric | Mobile target |
|---|---|
| LCP | < 2.5 s |
| TBT | < 150 ms |
| CLS | < 0.05 |
| First-load JS (home) | < 110 kB gz |
| Booking route JS | < 180 kB gz, steps code-split |
| Lighthouse Perf/SEO/A11y/BP | ≥ 90 / 100 / ≥ 95 / ≥ 95 |

## 5. Phases

| Phase | Scope | Exit check |
|---|---|---|
| **0** | Scaffold, config, tokens, font, env example, CI scripts, image-optimise script | `next build` passes |
| **1** | API layer (all endpoints), i18n dictionaries (extract from old `locales/` + inline strings), SEO lib, middleware, analytics loader | typecheck, unit smoke against dev API |
| **2** | Layout chrome: header, mobile menu, footer, language switch, floating contact, offer popup, support chat (lazy) | visual diff vs old |
| **3** | Home page + categories + category/service detail | Lighthouse mobile ≥ 90 |
| **4** | Offers list/detail, blog list/detail, about, contact (**form actually submits**, fixing old bug), privacy, terms, CMS landing pages, deep-link bridge | Lighthouse + SEO audit |
| **5** | Booking wizard (6 steps), quick booking, offer booking, claim-offer, coupons | flow parity checklist from `FLOWS_WEBSITE.md` |
| **6** | Payments: Telr seamless/hosted, Tabby-via-Telr, Tamara, cash; success/failed/canceled; invoice; review; doctor apply/invite | sandbox E2E |
| **7** | QA: screenshots old vs new (ar+en, mobile+desktop), Lighthouse, a11y, redirects/410 matrix, sitemap diff | report |
| **8** | Deploy notes: `next build && next start` (not `yarn dev`), env migration, cut-over + rollback plan | — |

## 6. Intentionally preserved vs. fixed

**Preserved exactly:** routes & slugs, API endpoints/payloads/headers, payment flows, locale URL scheme, GTM events, visual design, Arabic/RTL behaviour.

**Fixed while rebuilding (no visible change):** middleware network calls, image weights, client JS, dev-server-in-prod, secrets out of repo, contact form dropping leads (now posts to `client/contact-messages/send`), `doctorApplayment` missing `return`, duplicate review routes unified (both URLs still work), coupon exact-match instead of substring.
> Flagged but **not** changed without your OK (behavioural/back-end dependent): guest-only identity, fixed time slots, quick-booking default `500` totals, tracking `purchase` event semantics.

## 7. Risks / assumptions
- Needs `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_GOOGLE_MAP_API_KEY` etc. in a new `.env.local` (I will **not** copy your secrets; `.env.example` provided).
- Payment flows can only be fully verified against Telr/Tamara sandboxes with your credentials/back-end.
- Full parity of ~400 source files is staged; each phase is shippable and verified before the next.

---

## 8. Progress (updated after first session)

| Phase | Status |
|---|---|
| 0 Scaffold, tokens, font, image optimiser | Done |
| 1 API layer (all endpoints), i18n, SEO lib, network-free middleware, analytics loader | Done |
| 2 Chrome: header, mobile drawer, language switch, footer (server), floating contact + support chat (lazy) | Done |
| 3 Home page | Done (+ robots/sitemap/llms/manifest) |
| 3 Categories, category/service detail | Done |
| 4 Offers list/detail, blog, about, contact (+form fix), privacy, terms, CMS landing, 404 | Done (deep-link bridge pages, offers/[slug]/book: with booking phase) |
| 5 Booking wizard, quick booking, offer booking, claim-offer | Ported + builds; steps 1-2 verified in browser; steps 3-6 and payments NOT exercised (would create real reservations) |
| 6 Payments, success/failed/canceled, invoice, review, doctor apply/invite, deep links | Ported + builds; all routes return correct status; real payments NOT exercised |
| 7-8 QA matrix, cut-over | README has the checklist; sandbox payments + visual diff of every page still to do |

### Measured (Lighthouse, local prod build, home `/`)
| | Old site (their final reports) | v2 |
|---|---|---|
| Mobile Perf | 79-82 | 91-95 |
| Mobile LCP | 4.4-4.6 s | 1.9-2.9 s |
| Mobile SEO | 100 | 100 |
| First-load JS (home) | ~255 kB | 126 kB |
| public/ size | 97 MB | ~1 MB (assets copied on demand) |

### Backend findings (cannot be fixed in the frontend)
- `client/news` list returns full article bodies: 8 items = 1.1 MB, 100 items = 4.6 MB (over Next's 2 MB fetch-cache limit). v2 caches the slimmed result instead. Ask backend for a light list endpoint / `fields` param.
- `client/categories` = 706 kB, `client/settings` = 174 kB.
- Category icons are 150 kB PNGs shown at 40 px; v2 now serves them through `next/image`.

### Notes
- A component folder named `components/analytics/` caused a client-manifest build error with Next 15.2.8 on this machine; the file lives in `components/` instead.
- Root files (robots/sitemap/llms/google verification) must be served via `rewrites().afterFiles`, otherwise `[locale]` captures them.
- Missing-resource 410s (blog/offer/category that no longer exist) will become page-level `notFound()` (404) because middleware no longer calls the API. Pattern-based 410s are preserved.

### Rendering model (decision, session 2)
All routes are **server-rendered on demand (SSR, `dynamic = "force-dynamic"`)**, not pre-built HTML. Speed comes from the data layer
(fetch `revalidate` + tags, `unstable_cache` for oversized list payloads), so warm TTFB is ~20-50 ms. Only `/api/*` text routes are static.

### Lighthouse mobile, new pages (local prod build)
about 93 / offers 86 / blog 88 / categories 95 / contact 89 (perf); SEO 100 everywhere. Old reports: about 49, offers ~70, blog ~77-84, categories ~76, contact ~77.

### Booking port notes
- Booking mobile Lighthouse: ar 88 / en 73 (old: 45 / 49); TBT 160-300 ms (old ~1450 ms). First-load JS 169 kB.
- Fixed hydration mismatch (tour-completed flag read from localStorage on the server) that forced a full client re-render of the wizard.
- Receipt PDF engine (@react-pdf, ~500 kB) now loads only when the user taps download.
- Cold /booking = 2-4 s because the backend doctors/states/services lists are 0.8-1.3 MB each; warm = ~110 ms. Longer cache windows set.


### Visual comparison (old live site vs v2, full-page screenshots, 14 pages x mobile/desktop)
18 of 28 captures differ by < 0.2% of pixels with identical page heights (categories, category, offers, offer, privacy, terms,
booking, doctors-apply, blog post, desktop blog/contact/about layouts). Remaining differences were investigated and are content/timing,
not design: hero carousel slide at capture time; blog list order (live site serves an older cached list); framer-motion hiding sections
on the old site; contact map shows "for development purposes only" until `NEXT_PUBLIC_GOOGLE_MAP_API_KEY` is set in v2.
Bug found and fixed: related-article thumbnails missing for not-yet-published posts (resolved from the full catalog now).
