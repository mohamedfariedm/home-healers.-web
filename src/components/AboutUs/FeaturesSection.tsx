"use client";

import React from "react";
import Image from "next/image";
import { SectionHeader } from "@/components/Shared/Section";
import { toSecureMediaUrl } from "@/lib/image-url";

interface FeatureCardProps {
  icon: string;
  title: string;
  description: string;
}

const FeatureCard: React.FC<FeatureCardProps> = ({
  icon,
  title,
  description,
}) => {
  return (
    <div className="flex min-w-0 items-start gap-4 rounded-3xl border border-white/10 bg-white/5 p-4 transition-colors duration-300 hover:bg-white/10 reveal sm:gap-5">
      <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-sky shadow-cta sm:size-16">
        <div className="relative h-8 w-8 sm:h-9 sm:w-9">
          <Image
            src={icon}
            alt=""
            fill
            sizes="36px"
            className="object-contain object-center mix-blend-screen"
            quality={65}
          />
        </div>
      </div>
      <div className="flex min-w-0 flex-col items-start text-start">
        <span className="text-base font-semibold text-white sm:text-lg">
          {title}
        </span>
        <span className="mt-1 text-sm leading-6 text-white/80 sm:text-base sm:leading-7">
          {description}
        </span>
      </div>
    </div>
  );
};

const FeaturesSection = ({ data, locale }: { data: any; locale: string }) => {

  const features = (data?.Posts || [])
    .filter((post: any) => post.id !== 12)
    .map((post: any) => ({
      icon:
        toSecureMediaUrl(
          post.attachment?.[0]?.thumbnail || post.attachment?.[0]?.original,
        ) || "/assets/images/doctorMale.webp",
      title: post.title,
      description: post.description,
    }));

  const subtitlePost = data?.Posts?.find((post: any) => post.id === 12);
  const subtitle =
    subtitlePost?.title || "مزايا تجعل هوم هيليرز الخيار الأول في الوطن العربي";

  const words = subtitle.split(" ");
  const subtitleParts = {
    before: `${words[0] || ""} ${words[1] || ""}`.trim(),
    highlight: words.length > 2 ? `${words[2]} ${words[3] || ""}`.trim() : "",
    after: words.slice(4).join(" ") || "",
  };

  return (
    <section className="section-y">
      <div className="section-shell">
        <SectionHeader
          eyebrow={data?.title}
          title={
            <>
              <span>{subtitleParts.before}</span>
              {subtitleParts.before ? " " : null}
              <span className="text-sky-700">{subtitleParts.highlight}</span>
              {subtitleParts.after ? " " : null}
              <span>{subtitleParts.after}</span>
            </>
          }
        />

        <div className="grid grid-cols-1 gap-3 rounded-4xl bg-brand-gradient p-4 shadow-card sm:gap-4 sm:p-6 md:grid-cols-2 lg:grid-cols-3 lg:p-8">
          {features.map((feature: any, index: number) => (
            <FeatureCard
              key={index}
              icon={feature.icon}
              title={feature.title}
              description={feature.description}
            />
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeaturesSection;
