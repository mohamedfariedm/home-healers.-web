/** True only when the CMS flag is really on (handles 1/true/"1"/"true", rejects 0/false/"0"/null). */
export function isShownOnHome(flag: unknown): boolean {
  return flag === true || flag === 1 || flag === "1" || flag === "true";
}

/**
 * Posts for the home page blog section: ONLY posts flagged "show on home page", any number of them
 * (no cap). An empty result means the section must not render at all.
 */
export function selectHomeBlogs<T extends { show_in_home_page?: unknown }>(items: T[] | null | undefined): T[] {
  return (items ?? []).filter((item) => isShownOnHome(item?.show_in_home_page));
}
