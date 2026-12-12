"use client";

import { Children, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { pageTrack } from "@/lib/scroll";

/**
 * Lightweight CSS scroll-snap carousel (replaces Swiper: ~35 kB less JS).
 * Slides per view is controlled with the `perView` classes, e.g. "[--spv:1] md:[--spv:2] lg:[--spv:3]".
 * RTL-safe (uses scrollLeft sign handling of the browser, `dir` inherited from <html>).
 */
export default function ScrollCarousel({
  children,
  perView = "[--spv:1] md:[--spv:2] lg:[--spv:3] xl:[--spv:4]",
  gap = 20,
  autoplayMs = 4000,
  dotsClassName,
  className,
  label,
  dotsVariant = "dot",
  arrows = false,
  slideClassName,
}: {
  children: ReactNode;
  perView?: string;
  gap?: number;
  autoplayMs?: number;
  dotsClassName?: string;
  className?: string;
  label?: string;
  dotsVariant?: "dot" | "pill";
  /** Physical left/right arrow buttons (md+). */
  arrows?: boolean;
  slideClassName?: string;
}) {
  const slides = Children.toArray(children);
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const paused = useRef(false);
  const visible = useRef(false);

  const slideEls = () => Array.from(ref.current?.children ?? []) as HTMLElement[];

  const goTo = useCallback((i: number) => {
    // Scroll ONLY the carousel track. (scrollIntoView would also scroll the page, which made autoplay
    // drag the whole window.) A pixel delta from the slide to the track edge works in LTR and RTL.
    const root = ref.current;
    const el = slideEls()[i];
    if (!root || !el) return;
    const rtl = getComputedStyle(root).direction === "rtl";
    const r = root.getBoundingClientRect();
    const e = el.getBoundingClientRect();
    const delta = rtl ? e.right - r.right : e.left - r.left;
    root.scrollTo({ left: root.scrollLeft + delta, behavior: "smooth" });
  }, []);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const rootRect = root.getBoundingClientRect();
        const rtl = getComputedStyle(root).direction === "rtl";
        let best = 0;
        let bestDist = Infinity;
        slideEls().forEach((el, i) => {
          const r = el.getBoundingClientRect();
          const d = rtl ? Math.abs(r.right - rootRect.right) : Math.abs(r.left - rootRect.left);
          if (d < bestDist) { bestDist = d; best = i; }
        });
        setActive(best);
      });
    };
    root.addEventListener("scroll", onScroll, { passive: true });
    return () => { root.removeEventListener("scroll", onScroll); cancelAnimationFrame(raf); };
  }, []);

  useEffect(() => {
    const root = ref.current;
    if (!root || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([entry]) => { visible.current = entry.isIntersecting; }, { threshold: 0.25 });
    io.observe(root);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!autoplayMs || slides.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => {
      if (paused.current || document.hidden || !visible.current) return;
      const root = ref.current;
      if (!root) return;
      const atEnd = Math.abs(root.scrollLeft) + root.clientWidth >= root.scrollWidth - 4;
      goTo(atEnd ? 0 : Math.min(active + 1, slides.length - 1));
    }, autoplayMs);
    return () => window.clearInterval(id);
  }, [autoplayMs, active, slides.length, goTo]);

  const scrollByPage = (dir: -1 | 1) => pageTrack(ref.current, dir);

  return (
    <>
      <div className={cn("relative w-full", arrows && "group/car")}>
        {arrows && (
          <>
            <button type="button" aria-label="Previous" onClick={() => scrollByPage(-1)} className="absolute left-0 top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#62a0f6] shadow-lg backdrop-blur-sm transition-all hover:bg-[#62a0f6] hover:text-white md:flex lg:left-2 lg:h-12 lg:w-12"><ChevronLeft size={20} /></button>
            <button type="button" aria-label="Next" onClick={() => scrollByPage(1)} className="absolute right-0 top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#62a0f6] shadow-lg backdrop-blur-sm transition-all hover:bg-[#62a0f6] hover:text-white md:flex lg:right-2 lg:h-12 lg:w-12"><ChevronRight size={20} /></button>
          </>
        )}
      <div
        ref={ref}
        role="region"
        aria-roledescription="carousel"
        aria-label={label}
        tabIndex={0}
        onPointerEnter={() => (paused.current = true)}
        onPointerLeave={() => (paused.current = false)}
        onFocus={() => (paused.current = true)}
        onBlur={() => (paused.current = false)}
        style={{ gap }}
        className={cn("scrollbar-none flex w-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain scroll-smooth", perView, className)}
      >
        {slides.map((s, i) => (
          <div
            key={i}
            style={{ flex: `0 0 calc((100% - ${gap}px * (var(--spv) - 1)) / var(--spv))` }}
            className={cn("snap-start", slideClassName)}
          >
            {s}
          </div>
        ))}
      </div>
      </div>
      {slides.length > 1 && (
        <div className={cn("mt-6 flex justify-center gap-3", dotsClassName)}>
          {slides.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`${i + 1}`}
              aria-current={i === active}
              onClick={() => goTo(i)}
              className={cn("h-2.5 rounded-full transition-all duration-300", dotsVariant === "dot" && "w-2.5", dotsVariant === "pill" ? (i === active ? "w-6 bg-primary" : "w-2.5 bg-gray-300") : i === active ? "bg-primary" : "bg-gray-300")}
            />
          ))}
        </div>
      )}
    </>
  );
}
