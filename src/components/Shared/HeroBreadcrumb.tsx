import React from "react";
import { ChevronLeft } from "lucide-react";

export type HeroBreadcrumbItem = {
  label: string;
  href?: string;
  isActive?: boolean;
};

export function HeroBreadcrumb({ items }: { items: HeroBreadcrumbItem[] }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="inline-flex max-w-full flex-wrap items-center justify-center gap-x-1 gap-y-1 rounded-full bg-white/10 px-2 py-1 ring-1 ring-white/15 backdrop-blur-md">
        {items.map((item, index) => (
          <React.Fragment key={`${item.label}-${index}`}>
            {index > 0 ? (
              <li aria-hidden className="text-white/50">
                <ChevronLeft className="hh-forward size-3.5" />
              </li>
            ) : null}
            <li className="max-w-[min(100%,14rem)] truncate sm:max-w-[28rem]">
              {item.href && !item.isActive ? (
                <a
                  href={item.href}
                  className="rounded-full px-2.5 py-1 text-caption font-medium text-white/75 transition hover:text-white sm:text-body-sm"
                >
                  {item.label}
                </a>
              ) : (
                <span
                  className={`rounded-full px-2.5 py-1 text-caption font-semibold sm:text-body-sm ${
                    item.isActive ? "bg-white text-brand" : "text-white"
                  }`}
                  aria-current={item.isActive ? "page" : undefined}
                >
                  {item.label}
                </span>
              )}
            </li>
          </React.Fragment>
        ))}
      </ol>
    </nav>
  );
}

export default HeroBreadcrumb;
