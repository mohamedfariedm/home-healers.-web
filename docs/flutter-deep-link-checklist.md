# Home Healers — Flutter Deep Link Checklist

Use this file to verify that every mobile deep link opens the correct app screen.

Website links **without** `/app` stay on the website. Only `/app/...` links should open the Flutter app.

Domain: `https://home-healers.com`  
Do **not** use `www.home-healers.com` in shared links.

---

## 1. What changed

| Old link | New mobile link | App screen |
|----------|-----------------|------------|
| `/doctor?doctorId=123` | `/app/doctor?doctorId=123` | Doctor profile |
| `/service?categoryId=5` | `/app/service?categoryId=5` | Service / category |
| `/reservation?reservationId=99` | `/app/reservation?reservationId=99` | Reservation details |
| `/offers` | `/app/offers` | Offers list |
| `/home` | `/app/home` | Home tabs |

Rules:

- Query param names stay exactly: `doctorId`, `categoryId`, `reservationId`.
- Path-style IDs must still work: `/app/doctor/123`, `/app/service/5`, `/app/reservation/99`.
- Unknown query params such as `utm_source` must be ignored.
- English prefix must work: `/en/app/doctor?doctorId=123`.
- Old website links must **not** open the app:
  - `https://home-healers.com/doctor?doctorId=123`
  - `https://home-healers.com/offers`
  - `https://home-healers.com/blog`
  - `https://home-healers.com/`

---

## 2. App config the Flutter build must have

### Android

- Package: `com.home.healers.app`
- App Links host: `home-healers.com`
- Intent filters must include **only** `/app/...` paths, plus `/en/app/...` if English links are used.
- Custom scheme: `homehealers://open?target_url=<encoded https url>`

Example intent-filter paths:

```text
/app/doctor
/app/doctor/*
/app/service
/app/service/*
/app/reservation
/app/reservation/*
/app/offers
/app/offers/*
/app/home
/app/home/*
/en/app/doctor
/en/app/doctor/*
/en/app/service
/en/app/service/*
/en/app/reservation
/en/app/reservation/*
/en/app/offers
/en/app/offers/*
/en/app/home
/en/app/home/*
```

`assetlinks.json` is domain-wide. If Android intent filters still include `/doctor` or `/offers`, those website pages can still open the app. Restrict the filters to `/app`.

### iOS

- Team ID: `PPD9X797M6`
- Bundle ID: `com.home.healers.app`
- Associated Domains: `applinks:home-healers.com`
- Associated Domains must **not** include `www.home-healers.com` unless that host is also configured on the website.

Apple caches AASA for up to 24 hours. After a website or app change, delete the app and reinstall it on the test device.

### Parser

The app parses the URL **on device**. There is no backend resolve API.

Accept all of these:

```text
https://home-healers.com/app/doctor?doctorId=123
https://home-healers.com/app/doctor/123
https://home-healers.com/en/app/doctor?doctorId=123
homehealers://open?target_url=https%3A%2F%2Fhome-healers.com%2Fapp%2Fdoctor%3FdoctorId%3D123
```

Parser steps:

1. If the URL is `homehealers://open?target_url=...`, decode `target_url` and parse that HTTPS URL.
2. Ignore host differences only if the host is `home-healers.com`.
3. Strip optional locale prefix `/en` or `/ar`.
4. Require the next segment to be `app`. If `app` is missing, do **not** treat it as an app deep link.
5. Read the route: `doctor` | `service` | `reservation` | `offers` | `home`.
6. Read the ID from the query param first, then from the path segment.
7. Ignore unknown query params.
8. If the user is logged out, store the link and open it after login.

---

## 3. Website files to verify first

These must return HTTP 200 and raw JSON. No login, no HTML wrapper, no redirect.

```bash
curl -I https://home-healers.com/.well-known/assetlinks.json
curl -I https://home-healers.com/.well-known/apple-app-site-association
curl -sS https://home-healers.com/.well-known/assetlinks.json
curl -sS https://home-healers.com/.well-known/apple-app-site-association
```

Expected AASA paths include `/app/doctor`, `/app/service`, `/app/reservation`, `/app/offers`, `/app/home`, and the `/en/app/...` equivalents.

Expected Android package: `com.home.healers.app`.

If production still shows old AASA paths such as `/doctor` or `/offers`, the website has not been deployed yet. Ask the web team before testing devices.

Also confirm a mobile request to an `/app` link returns the open-app page, not the website:

```bash
curl -I -A "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36" \
  "https://home-healers.com/app/doctor?doctorId=123"
```

Expected: `200` and HTML that tries to open the app.

Confirm an old website link does **not** try to open the app:

```bash
curl -I -A "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36" \
  "https://home-healers.com/doctor?doctorId=123"
```

Expected: redirect to the website booking page, not an app-open page.

---

## 4. Device test matrix

Test on:

- Android phone, app installed, Chrome
- Android phone, app installed, Facebook or Instagram in-app browser
- Android phone, app **not** installed
- iPhone, app installed, Notes / Messages / Safari
- iPhone, app installed, Facebook or Instagram in-app browser
- iPhone, app **not** installed

For every installed-app test:

1. Kill the app completely.
2. Open the link from outside the app.
3. Confirm the app opens on the expected screen.
4. Repeat with the app already in the background.

If the user is logged out, confirm the app stores the link and opens the same screen after login.

---

## 5. Links that must open the app

Replace the sample IDs with real production IDs before testing.

### Doctor

| # | Link | Expected screen |
|---|------|-----------------|
| D1 | `https://home-healers.com/app/doctor?doctorId=123` | Doctor `123` |
| D2 | `https://home-healers.com/app/doctor/123` | Doctor `123` |
| D3 | `https://home-healers.com/en/app/doctor?doctorId=123` | Doctor `123` |
| D4 | `https://home-healers.com/app/doctor?doctorId=123&utm_source=sms` | Doctor `123` |
| D5 | `homehealers://open?target_url=https%3A%2F%2Fhome-healers.com%2Fapp%2Fdoctor%3FdoctorId%3D123` | Doctor `123` |

### Service

| # | Link | Expected screen |
|---|------|-----------------|
| S1 | `https://home-healers.com/app/service?categoryId=5` | Category `5` |
| S2 | `https://home-healers.com/app/service/5` | Category `5` |
| S3 | `https://home-healers.com/en/app/service?categoryId=5` | Category `5` |
| S4 | `homehealers://open?target_url=https%3A%2F%2Fhome-healers.com%2Fapp%2Fservice%3FcategoryId%3D5` | Category `5` |

### Reservation

| # | Link | Expected screen |
|---|------|-----------------|
| R1 | `https://home-healers.com/app/reservation?reservationId=99` | Reservation `99` |
| R2 | `https://home-healers.com/app/reservation/99` | Reservation `99` |
| R3 | `https://home-healers.com/en/app/reservation?reservationId=99` | Reservation `99` |
| R4 | `homehealers://open?target_url=https%3A%2F%2Fhome-healers.com%2Fapp%2Freservation%3FreservationId%3D99` | Reservation `99` |

### Offers

| # | Link | Expected screen |
|---|------|-----------------|
| O1 | `https://home-healers.com/app/offers` | Offers list |
| O2 | `https://home-healers.com/en/app/offers` | Offers list |
| O3 | `https://home-healers.com/app/offers/some-offer-slug` | Offers list, or that offer if the app supports offer slugs |
| O4 | `homehealers://open?target_url=https%3A%2F%2Fhome-healers.com%2Fapp%2Foffers` | Offers list |

### Home

| # | Link | Expected screen |
|---|------|-----------------|
| H1 | `https://home-healers.com/app/home` | Home tabs |
| H2 | `https://home-healers.com/en/app/home` | Home tabs |
| H3 | `homehealers://open?target_url=https%3A%2F%2Fhome-healers.com%2Fapp%2Fhome` | Home tabs |

---

## 6. Links that must stay on the website

These must **not** open the app, even if the app is installed.

| # | Link | Expected result |
|---|------|-----------------|
| W1 | `https://home-healers.com/` | Website home |
| W2 | `https://home-healers.com/offers` | Website offers |
| W3 | `https://home-healers.com/blog` | Website blog |
| W4 | `https://home-healers.com/doctor?doctorId=123` | Website booking |
| W5 | `https://home-healers.com/service?categoryId=5` | Website booking |
| W6 | `https://home-healers.com/reservation?reservationId=99` | Website invoice / reservation web page |
| W7 | `https://home-healers.com/home` | Website home |
| W8 | `https://home-healers.com/booking` | Website booking |

If any of these open the app, Android intent filters or iOS AASA still include the old paths.

---

## 7. Android commands

Install a release or debug build that contains the new `/app` intent filters.

Check App Links status:

```bash
adb shell pm get-app-links com.home.healers.app
```

`home-healers.com` should be `verified`.

Open each HTTPS link:

```bash
adb shell am start -a android.intent.action.VIEW -d "https://home-healers.com/app/doctor?doctorId=123"
adb shell am start -a android.intent.action.VIEW -d "https://home-healers.com/app/service?categoryId=5"
adb shell am start -a android.intent.action.VIEW -d "https://home-healers.com/app/reservation?reservationId=99"
adb shell am start -a android.intent.action.VIEW -d "https://home-healers.com/app/offers"
adb shell am start -a android.intent.action.VIEW -d "https://home-healers.com/app/home"
```

Open the custom scheme:

```bash
adb shell am start -a android.intent.action.VIEW -d "homehealers://open?target_url=https%3A%2F%2Fhome-healers.com%2Fapp%2Fdoctor%3FdoctorId%3D123"
```

Confirm an old website link does **not** open the app:

```bash
adb shell am start -a android.intent.action.VIEW -d "https://home-healers.com/doctor?doctorId=123"
adb shell am start -a android.intent.action.VIEW -d "https://home-healers.com/offers"
```

If verification fails:

```bash
adb shell pm verify-app-links --re-verify com.home.healers.app
adb shell pm get-app-links com.home.healers.app
```

Then confirm the installed signing certificate SHA-256 is present in `assetlinks.json`.

---

## 8. iOS checks

1. Confirm Associated Domains contains `applinks:home-healers.com`.
2. Delete the app.
3. Reinstall the new build.
4. Open each `/app/...` link from Notes or Messages, not by typing it in Safari.
5. Confirm the app opens on the correct screen.
6. Open `/doctor?doctorId=123` and `/offers` from Notes. Those must stay in Safari / the website.

Typing a Universal Link in the Safari address bar often stays in Safari. That is expected. Test from Notes, Messages, Mail, or another app.

---

## 9. Pass / fail sheet

Copy this table and mark each row.

| ID | Link | Android Chrome | Android Facebook | iOS Notes | Logged out then login | Pass? |
|----|------|----------------|------------------|-----------|-----------------------|-------|
| D1 | `/app/doctor?doctorId=123` | | | | | |
| D2 | `/app/doctor/123` | | | | | |
| D3 | `/en/app/doctor?doctorId=123` | | | | | |
| S1 | `/app/service?categoryId=5` | | | | | |
| S2 | `/app/service/5` | | | | | |
| R1 | `/app/reservation?reservationId=99` | | | | | |
| R2 | `/app/reservation/99` | | | | | |
| O1 | `/app/offers` | | | | | |
| H1 | `/app/home` | | | | | |
| W2 | `/offers` stays on web | | | | | |
| W4 | `/doctor?doctorId=123` stays on web | | | | | |
| W3 | `/blog` stays on web | | | | | |

App not installed:

| ID | Link | Android | iOS | Pass? |
|----|------|---------|-----|-------|
| D1 | `/app/doctor?doctorId=123` | Play Store after app-open attempt | App Store after app-open attempt | |
| O1 | `/app/offers` | Play Store after app-open attempt | App Store after app-open attempt | |

---

## 10. Common failures

| Symptom | Likely cause | What to check |
|---------|--------------|---------------|
| `/app/doctor` opens the website, not the app | App Links / Universal Links not verified | AASA paths, Android intent filters, reinstall iOS app |
| App opens on home instead of doctor | Parser still expects `/doctor` and ignores `/app/doctor` | Strip `/app` after locale, then read `doctorId` |
| `/doctor` still opens the app | Old Android intent filter or old AASA paths | Restrict native config to `/app` |
| Works in Chrome, fails in Facebook | Custom scheme fallback | Handle `homehealers://open?target_url=` |
| Works on Android, fails on iPhone | AASA cache or missing Associated Domain | Reinstall app, confirm `applinks:home-healers.com` |
| Opens app but wrong doctor | Wrong param name | Use `doctorId`, not `id` or `doctor_id` |
| Link works only when logged in | Deferred deep link missing | Store the URL and open it after login |

---

## 11. Sign-off

- [ ] Production AASA contains `/app/...` paths only
- [ ] Android App Links verified for `home-healers.com`
- [ ] Flutter parser accepts `/app/...`, `/en/app/...`, path IDs, and `homehealers://`
- [ ] All 5 routes open the correct screen on Android
- [ ] All 5 routes open the correct screen on iOS
- [ ] Facebook / Instagram in-app browser opens the app
- [ ] Logged-out user lands on the same screen after login
- [ ] Old website links stay on the website
- [ ] Missing app sends the user to Play Store / App Store from `/app/...` links

Tester:  
Date:  
Android build:  
iOS build:  
Website deploy confirmed: yes / no  
