"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";

/**
 * Hero slideshow overlay (slide 0 is painted by <Hero> as the LCP image). Cross-fade with CSS opacity,
 * no carousel library. Starts autoplay only after idle so it never competes with LCP/TBT.
 */
export default function HeroCarousel({ images, alt, quality = 75 }: { images: string[]; alt: string; quality?: number }) {
  const [active, setActive] = useState(0);
  const [armed, setArmed] = useState(false);
  const timer = useRef<number>(0);

  useEffect(() => {
    const idle = (window as any).requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 1500));
    const id = idle(() => setArmed(true));
    return () => ((window as any).cancelIdleCallback ?? clearTimeout)(id);
  }, []);

  useEffect(() => {
    if (!armed || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    timer.current = window.setInterval(() => !document.hidden && setActive((i) => (i + 1) % images.length), 4000);
    return () => window.clearInterval(timer.current);
  }, [armed, images.length]);

  return (
    <div className="absolute inset-0 h-full w-full overflow-hidden">
      <div className="absolute bottom-3 start-3 z-[10] hidden items-center gap-3 xl:flex">
        {images.map((_, i) => (
          <button
            key={i}
            type="button"
            aria-label={`${i + 1}`}
            aria-current={active === i}
            onClick={() => setActive(i)}
            className={`h-2.5 w-2.5 rounded-full transition-all duration-300 ${active === i ? "bg-[url(/assets/images/homepage/hero-pagination-dot.svg)] bg-cover bg-no-repeat" : "bg-[#cee2fc]"}`}
          />
        ))}
      </div>
      {images.slice(1).map((src, i) => (
        <div key={src + i} className={`absolute inset-0 transition-opacity duration-700 ${active === i + 1 ? "opacity-100" : "opacity-0"}`} aria-hidden={active !== i + 1}>
          {armed || active === i + 1 ? (
            <Image src={src} alt={alt} fill quality={quality} loading="lazy" sizes="(max-width: 768px) 100vw, 727px" className="object-cover object-center" />
          ) : null}
        </div>
      ))}
    </div>
  );
}
