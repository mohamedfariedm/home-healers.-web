/**
 * Physical left/right paging for horizontal scroll tracks, correct in LTR and RTL (where scrollLeft is
 * 0 at the right edge and negative towards the left) and looping at both ends.
 * dir: -1 = towards the LEFT edge, +1 = towards the RIGHT edge. Only scrolls the track, never the page.
 */
export function pageTrack(el: HTMLElement | null, dir: -1 | 1) {
  if (!el) return;
  const rtl = getComputedStyle(el).direction === "rtl";
  const max = Math.max(0, el.scrollWidth - el.clientWidth);
  const lo = rtl ? -max : 0; // physical left edge
  const hi = rtl ? 0 : max; // physical right edge
  const cur = el.scrollLeft;
  let next = cur + dir * el.clientWidth * 0.9;
  if (dir < 0 && cur <= lo + 2) next = hi; // loop: left edge -> right edge
  else if (dir > 0 && cur >= hi - 2) next = lo; // loop: right edge -> left edge
  el.scrollTo({ left: Math.min(hi, Math.max(lo, next)), behavior: "smooth" });
}
