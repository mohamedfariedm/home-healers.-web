import Link from "next/link";
import { ArrowLeft } from "lucide-react";

/** CSS-only "show more" pill: 56px circle that expands to 161px on hover (was framer-motion). */
export function ShowMore({ locale = "ar", label, href }: { locale?: string; label?: string; href?: string }) {
  const text = label ?? (locale === "ar" ? "عرض المزيد" : "Show more");
  const pill = (
    <div className="group absolute bottom-4 flex items-center gap-2 text-xs text-white rtl:left-4 ltr:right-4">
      <div className="relative h-14 w-14 cursor-pointer overflow-visible rounded-full transition-[width] duration-500 ease-in-out hover:w-[161px] group-hover:w-[161px]">
        <div className="absolute inset-0 rounded-full border border-white bg-[#143087] transition-transform duration-200 group-hover:scale-[1.03]" />
        <span className="absolute inset-0 z-20 flex items-center justify-center whitespace-nowrap text-xs font-medium opacity-0 group-hover:opacity-100">{text}</span>
        <span className="absolute inset-0 z-10 flex items-center justify-center rounded-full group-hover:hidden">
          <ArrowLeft className="h-6 w-6 -rotate-45 text-white" />
        </span>
      </div>
    </div>
  );
  return href ? (
    <Link href={href} aria-label={text} className="relative block">
      {pill}
    </Link>
  ) : (
    pill
  );
}
