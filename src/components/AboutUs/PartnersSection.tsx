"use client";

import React from "react";
import Image from "next/image";
import { SectionHeader } from "@/components/Shared/Section";
import { toSecureMediaUrl } from "@/lib/image-url";

interface PartnerLogoProps {
  image: string;
  alt: string;
}

const PartnerLogo: React.FC<PartnerLogoProps> = ({ image, alt }) => {
  return (
    <div className="group flex h-28 items-center justify-center rounded-3xl border border-line-soft bg-white px-5 shadow-xs transition-all duration-300 ease-out-expo hover:-translate-y-1 hover:border-sky/40 hover:shadow-card sm:h-32 sm:px-6">
      <div className="relative h-16 w-full sm:h-20">
        <Image
          src={image}
          alt={alt}
          fill
          sizes="(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 180px"
          className="object-contain object-center transition duration-300 group-hover:scale-[1.04]"
          quality={70}
        />
      </div>
    </div>
  );
};

const PartnersSection = ({ data, locale }: { data: any; locale: string }) => {
  const partnerLogos: string[] =
    data?.Posts?.[0]?.attachment
      ?.map((att: any) =>
        toSecureMediaUrl(att.thumbnail || att.original || ""),
      )
      .filter(Boolean) || [];

  if (!partnerLogos.length) return null;

  return (
    <section className="section-y">
      <div className="section-shell">
        <SectionHeader
          eyebrow={data?.title}
          title={data?.Posts?.[0]?.title}
          description={data?.Posts?.[0]?.description || undefined}
        />

        <div className="flex flex-wrap justify-center gap-3 sm:gap-4">
          {partnerLogos.map((image, index) => (
            <div
              key={`${image}-${index}`}
              className="w-[calc(50%-0.375rem)] sm:w-[calc(33.333%-0.7rem)] lg:w-[calc(25%-0.75rem)] xl:w-[calc(20%-0.8rem)]"
            >
              <PartnerLogo
                image={image}
                alt={locale === "ar" ? `شريك ${index + 1}` : `Partner ${index + 1}`}
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default PartnersSection;
