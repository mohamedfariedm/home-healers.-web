/** Routes that already have their own bottom bar or are mid-transaction never get the global booking bar. */
const EXCLUDED = [
  /\/booking(\/|$)/,
  /\/offers\/[^/]+/,
  /\/claim-offer(\/|$)/,
  /\/(success|failed|canceled|invoice|review|reservations|invite-doctor|doctors-apply)(\/|$)/,
  /\/(doctor|home|reservation|service)\//,
];

const stripLocale = (pathname: string) =>
  pathname.replace(/^\/(ar|en)(?=\/|$)/, "") || "/";

export function hasStickyCta(pathname: string | null): boolean {
  if (!pathname) return false;
  const bare = stripLocale(pathname);
  return !EXCLUDED.some((re) => re.test(bare));
}

/** Offer details render their own mobile booking bar (StickyBookingBar). */
export function hasOfferBookingBar(pathname: string | null): boolean {
  if (!pathname) return false;
  return /^\/offers\/[^/]+\/?$/.test(stripLocale(pathname));
}
