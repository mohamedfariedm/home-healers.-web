import React from "react";
import Image from "next/image";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { toSecureMediaUrl } from "@/lib/image-url";

function BeCloser({ locale, section }: { locale: string; section: any }) {
  return (
    <div className="section-shell relative my-8 md:my-12">
      <div className="relative flex flex-col items-center justify-between gap-6 overflow-hidden rounded-4xl bg-brand-gradient px-5 py-8 shadow-lift md:p-10 lg:flex-row lg:p-14">
      {/* Background Layer */}

      {/* Background Animated Layers */}
      <div className="absolute w-[90%] max-w-[585px] h-[586px] bg-[url('/assets/images/homehellers/firstlayer.svg')] bg-contain bg-no-repeat top-1/2 end-4 transform -translate-y-1/2 hidden md:block opacity-30 xl:opacity-100 z-10" />
      <div className="absolute w-[90%] max-w-[585px] h-[586px] bg-[url('/assets/images/homehellers/secondlayer.svg')] bg-contain bg-no-repeat top-1/2 end-4 transform -translate-y-1/2 hidden md:block opacity-30 xl:opacity-100 z-10 motion-safe:animate-[pulse-soft_2s_ease-in-out_0.5s_infinite]" />

      {/* Text Section */}
      <div className="relative z-20 w-full max-w-xl flex flex-col gap-8 text-white">
        <div className="flex flex-col gap-4">
          <h2 className="text-heading-lg text-white">
            {section?.title}
          </h2>
          {section?.Posts[0]?.title && (
            <p className="text-body-lg text-white/85">
              {section?.Posts[0].title}
            </p>
          )}
        </div>

        {/* Cards */}
        <div className="flex flex-col gap-6 w-full">
          {section?.Posts.slice(1).map((post: any) => (
            <div key={post.id} className="group relative z-20 flex w-full flex-col overflow-hidden rounded-3xl bg-white shadow-card ring-1 ring-white/40 transition-all duration-300 ease-out-expo hover:-translate-y-0.5 hover:shadow-lift md:flex-row reveal">
              {/* Image — next/image keeps same asset, smaller delivery */}
              <div className="relative h-[180px] w-full shrink-0 overflow-hidden md:h-auto md:min-h-[140px] md:w-[140px]">
                <Image
                  src={
                    toSecureMediaUrl(post.attachment?.[0]?.thumbnail) ||
                    toSecureMediaUrl(post.attachment?.[0]?.original) ||
                    "/assets/images/doctorMale.webp"
                  }
                  alt={post.title || ""}
                  fill
                  sizes="(max-width: 768px) 100vw, 140px"
                  className="object-cover object-center transition-transform duration-500 group-hover:scale-105"
                  quality={70}
                />
              </div>

              {/* Content */}
              <div className="flex flex-1 flex-col justify-between gap-4 p-5">
                <div>
                  <h3 className="mb-1.5 text-heading-sm text-brand">
                    {post.title}
                  </h3>
                  {post.description && (
                    <p className="text-body-sm text-ink-soft">
                      {post.description}
                    </p>
                  )}
                </div>
                <div>
                  <Link
                    href={`${locale === "ar" ? "" : "/en"}/booking`}
                    data-gtm-event="booking_click"
                    data-gtm-location="homepage_be_closer"
                    className="hh-btn min-h-10 bg-brand px-4 py-2 text-white shadow-cta hover:bg-brand-950"
                  >
                    {locale === "ar"
                      ? "احجز استشارتك الان"
                      : "Book your consultation now"}{" "}
                    <ArrowLeft className="hh-forward h-5 w-5" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
      </div>
    </div>
  );
}

export default BeCloser;
