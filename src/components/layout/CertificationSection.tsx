"use client";
import React from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";

const fireCelebration = async () => {
  const { default: confetti } = await import("canvas-confetti");
  const duration = 1500;
  const end = Date.now() + duration;

  const frame = () => {
    confetti({
      particleCount: 5,
      angle: 60,
      spread: 70,
      origin: { x: 0 },
    });
    confetti({
      particleCount: 5,
      angle: 120,
      spread: 70,
      origin: { x: 1 },
    });

    if (Date.now() < end) {
      requestAnimationFrame(frame);
    }
  };

  frame();
};

/** MEA award block: client-only because of the pathname check and the one-time confetti. Hidden on booking flows (CLS). */
export default function CertificationSection({ locale = "ar" }: { locale?: string }) {
  const pathname = usePathname() || "";
  const hideAwards = /\/booking(\/|$)/.test(pathname) || /\/offers\/[^/]+\/book(\/|$)/.test(pathname);
  const celebrationRef = React.useRef<HTMLDivElement | null>(null);

  // Confetti only after a real pointer/key interaction — Lighthouse scrolls
  // the footer into view and was burning main-thread TBT on every lab run.
  React.useEffect(() => {
    if (!celebrationRef.current) return;
    if (sessionStorage.getItem("hasSeenCertificationAnimation")) return;

    let observer: IntersectionObserver | null = null;
    let armed = false;

    const arm = () => {
      if (armed) return;
      armed = true;
      if (!celebrationRef.current) return;
      observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (
              entry.isIntersecting &&
              !sessionStorage.getItem("hasSeenCertificationAnimation")
            ) {
              fireCelebration();
              sessionStorage.setItem("hasSeenCertificationAnimation", "true");
              observer?.disconnect();
            }
          });
        },
        { threshold: 0.6 },
      );
      observer.observe(celebrationRef.current);
    };

    const events: Array<keyof WindowEventMap> = [
      "pointerdown",
      "keydown",
      "touchstart",
    ];
    events.forEach((evt) =>
      window.addEventListener(evt, arm, { once: true, passive: true }),
    );

    return () => {
      events.forEach((evt) => window.removeEventListener(evt, arm));
      observer?.disconnect();
    };
  }, []);

  if (hideAwards) return null;
  return (
        <section
          ref={celebrationRef}
          className="mb-12 w-full px-4 sm:mb-16 sm:px-5 lg:mb-20"
          style={{ minHeight: 420 }}
        >
          <div className="mx-auto max-w-7xl">
            <div className="flex flex-col items-center gap-8 md:flex-row">
              {/* Celebration Message */}
              <div className="min-h-[140px] space-y-4 text-center md:min-h-[180px] md:flex-1">
                <div className="inline-block">
                  <h2 className="mb-4 text-2xl font-bold leading-tight text-[#143087] sm:text-3xl lg:text-4xl">
                    {locale === "ar" ? (
                      <>
                        بفضل ثقتكم نفتخر بحصولنا علي جائزة
                        <span className="text-[#8bc34a]">
                          MEA Business Awards 2025
                        </span>
                      </>
                    ) : (
                      <>
                        We Are The Winners Of{" "}
                        <span className="text-[#8bc34a]">
                          MEA Business Awards 2025
                        </span>
                      </>
                    )}
                  </h2>
                </div>

                <p className="mx-auto max-w-3xl text-lg font-medium text-[#1e1e1e] sm:text-xl">
                  {locale === "ar"
                    ? "نفخر بحصولنا على جائزة أفضل مقدم رعاية صحية منزلية 2025 وجائزة التميز في العلاج الطبيعي 2025"
                    : "We are proud to have won the Best Home Healthcare Provider 2025 and Excellence Award in Physical Therapy 2025"}
                </p>
              </div>

              {/* Certificate — reserved square box prevents footer CLS (~1.67) */}
              <div className="relative aspect-square w-full max-w-[360px] shrink-0 sm:max-w-[420px] md:max-w-[480px]">
                <div className="absolute inset-0 overflow-hidden rounded-2xl bg-white shadow-2xl">
                  <Image
                    src="/assets/images/certification.webp"
                    alt={
                      locale === "ar"
                        ? "شهادة MEA Business Awards 2025"
                        : "MEA Business Awards 2025 Certificate"
                    }
                    fill
                    sizes="(max-width: 768px) 90vw, 480px"
                    className="object-contain p-2 sm:p-3"
                    quality={80}
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-transparent via-transparent to-[#8bc34a]/10" />
                </div>
                <div className="absolute -top-4 -left-4 h-12 w-12 rounded-full bg-[#8bc34a] opacity-20 blur-xl" />
                <div className="absolute -bottom-4 -right-4 h-12 w-12 rounded-full bg-[#62a0f6] opacity-20 blur-xl" />
              </div>
            </div>
          </div>
        </section>
  );
}
