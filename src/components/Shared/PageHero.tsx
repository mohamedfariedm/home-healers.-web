import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import {
  HeroBreadcrumb,
  type HeroBreadcrumbItem,
} from "./HeroBreadcrumb";

type PageHeroProps = {
  title: string;
  breadcrumbItems: HeroBreadcrumbItem[];
  titleAs?: "h1" | "p";
  description?: ReactNode;
  children?: ReactNode;
  className?: string;
  /** Decorative banner. Disable when a later content image is the LCP candidate. */
  priority?: boolean;
};

const HERO_BG = "/assets/images/shared/hero-banner/hero-bg-main.webp";
const HERO_LAYER = "/assets/images/shared/hero-banner/hero-layer-2.webp";

export function PageHero({
  title,
  breadcrumbItems,
  titleAs = "h1",
  description,
  children,
  className,
  priority = true,
}: PageHeroProps) {
  const Title = titleAs;

  return (
    <div className="px-3 pt-3 sm:px-4 lg:px-6">
      <section className={cn("page-hero", className)} aria-label={title}>
        {/* Static WebP + fetchPriority — same assets, no optimizer round-trip on LCP */}
        <div className="page-hero__bg" aria-hidden>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={HERO_BG}
            alt=""
            width={1920}
            height={600}
            fetchPriority={priority ? "high" : "low"}
            loading={priority ? "eager" : "lazy"}
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
        </div>
        <div className="page-hero__layer" aria-hidden>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={HERO_LAYER}
            alt=""
            width={1920}
            height={600}
            loading="lazy"
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover object-center opacity-70 mix-blend-soft-light"
          />
        </div>
        <div className="page-hero__glow" aria-hidden />
        <div className="page-hero__content">
          <HeroBreadcrumb items={breadcrumbItems} />
          <Title className="page-hero__title">{title}</Title>
          {description ? (
            <p className="mx-auto max-w-2xl text-body-lg text-white/85 text-pretty">{description}</p>
          ) : null}
          {children}
        </div>
      </section>
    </div>
  );
}

export default PageHero;
