import type { ElementType, ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Scroll-in animation driven by CSS `animation-timeline: view()`; no client JS. */
export function Reveal({
  as: Tag = "div",
  className,
  children,
  ...rest
}: {
  as?: ElementType;
  className?: string;
  children: ReactNode;
} & Record<string, unknown>) {
  return (
    <Tag className={cn("reveal", className)} {...rest}>
      {children}
    </Tag>
  );
}

export default Reveal;
