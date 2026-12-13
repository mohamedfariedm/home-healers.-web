import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type Tone = "default" | "ice" | "subtle" | "brand";

const TONES: Record<Tone, string> = {
  default: "",
  ice: "bg-ice-gradient",
  subtle: "bg-surface-subtle",
  brand: "bg-brand-gradient text-white",
};

export function Section({
  id,
  tone = "default",
  className,
  containerClassName,
  children,
  as: Tag = "section",
  ...rest
}: {
  id?: string;
  tone?: Tone;
  className?: string;
  containerClassName?: string;
  children: ReactNode;
  as?: "section" | "div";
} & Omit<React.HTMLAttributes<HTMLElement>, "children">) {
  return (
    <Tag id={id} className={cn("section-y relative w-full", TONES[tone], className)} {...rest}>
      <div className={cn("section-shell", containerClassName)}>{children}</div>
    </Tag>
  );
}

export function SectionHeader({
  eyebrow,
  title,
  description,
  align = "center",
  as: Heading = "h2",
  action,
  inverted = false,
  className,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  align?: "center" | "start";
  as?: "h1" | "h2" | "h3";
  action?: ReactNode;
  inverted?: boolean;
  className?: string;
}) {
  const centered = align === "center";
  return (
    <div
      className={cn(
        "mb-8 flex flex-col gap-4 sm:mb-12",
        centered ? "items-center text-center" : "items-start text-start md:flex-row md:items-end md:justify-between",
        className,
      )}
    >
      <div className={cn("flex max-w-2xl flex-col gap-3", centered && "items-center")}>
        {eyebrow ? (
          <span className={cn("hh-eyebrow", inverted && "border-white/25 bg-white/10 text-white")}>{eyebrow}</span>
        ) : null}
        <Heading className={cn("text-heading-lg", inverted ? "text-white" : "text-brand")}>{title}</Heading>
        {description ? (
          <p className={cn("text-body-lg text-pretty", inverted ? "text-white/80" : "text-ink-soft")}>{description}</p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export default Section;
