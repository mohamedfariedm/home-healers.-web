# Home Healers website v2

Next.js 15 (App Router, **server-rendered on demand**), React 19, TypeScript, Tailwind 3. Same design, routes and API contract as the previous site.

## Run
```bash
cp .env.example .env.local   # fill in values (never commit .env.local)
npm ci
npm run dev                  # development
npm run build && npm start   # production (what the server must run)
```

## Environment
| Var | Purpose |
|---|---|
| `NEXT_PUBLIC_API_URL` | Backend API base, e.g. `https://backend.home-healers.com/api` |
| `NEXT_PUBLIC_WEBSITE_URL` | Canonical site origin |
| `NEXT_PUBLIC_GOOGLE_MAP_API_KEY` | Booking location picker + contact map |
| `NEXT_PUBLIC_GTM_ID` / `_GA_ID` / `_CLARITY_ID` | Optional overrides (defaults match the old site) |

## How it is fast
- Pages are SSR; backend data is cached with `fetch` `revalidate` + tags, and oversized list payloads are slimmed then cached with `unstable_cache` (`src/lib/cached-api.ts`).
- Middleware does **no network calls** (`src/middleware.ts`, `src/lib/routing.ts`).
- No i18next / framer-motion / swiper in the browser; translations are per-route JSON via `src/lib/i18n`.
- Heavy libs load on demand only: receipt PDF, invoice PDF (`html2canvas`/`jspdf`), maps, chat realtime, confetti.
- Assets: `npm run images` converts fake-SVG rasters to WebP and runs SVGO; `scripts/sync-assets.sh` copies referenced assets from the legacy `public/`.

## Cut-over checklist
1. Set env vars on the host; deploy with the included `nixpacks.toml` (builds, then `next start`; health check `/api/health`).
2. Smoke test: `/`, `/en`, `/booking`, `/offers`, `/blog`, `/robots.txt`, `/sitemap.xml`, one 410 (`/services`).
3. Run a **sandbox** booking per payment method (card/Telr, Tabby, Tamara, cash) before switching traffic.
4. Compare Search Console coverage after the switch; keep the old deployment available for rollback (DNS/proxy switch only).
5. Rotate the secrets that were committed in the old repo (server password in `config`, `AUTH_SECRET`, Maps key).

## Known behaviour changes (intentional)
- Missing blog/offer/category pages return 404 (page-level) instead of 410 from middleware. Pattern-based 410s (retired roots, numeric category ids) are unchanged.
- Contact form now submits to `client/contact-messages/send`. Doctor-apply surfaces real API failures.
- Invoice page title uses real strings (the old one printed a raw translation key).
