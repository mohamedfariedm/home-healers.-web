import { cn } from "@/lib/utils";

type MispayLogoProps = {
  className?: string;
  light?: boolean;
};

/** Compact MisPay mark for payment method cards. */
export default function MispayLogo({ className, light = false }: MispayLogoProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md px-2 py-0.5",
        light ? "bg-white/20" : "bg-[#EDE7FF]",
        className
      )}
      aria-hidden
    >
      <span
        className={cn(
          "text-[12px] font-extrabold leading-none tracking-tight",
          light ? "text-white" : "text-[#5B2EFF]"
        )}
        style={{ fontFamily: "Arial Black, Arial, sans-serif" }}
      >
        mispay
      </span>
      <span className="sr-only">MisPay</span>
    </span>
  );
}
