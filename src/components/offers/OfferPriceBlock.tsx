import { formatOfferPrice, toNumber } from "@/lib/offers";
import { cn } from "@/lib/utils";

type OfferPriceBlockProps = {
  price: string | number;
  oldPrice?: string | number | null;
  savingsAmount?: string | number | null;
  currency?: string | null;
  locale: string;
  saveLabel?: string;
  className?: string;
};

export default function OfferPriceBlock({
  price,
  oldPrice,
  savingsAmount,
  currency,
  locale,
  saveLabel,
  className,
}: OfferPriceBlockProps) {
  const current = formatOfferPrice(price, currency, locale);
  const previous =
    toNumber(oldPrice) && toNumber(oldPrice) !== toNumber(price)
      ? formatOfferPrice(oldPrice, currency, locale)
      : "";
  const savings =
    toNumber(savingsAmount) && toNumber(savingsAmount)! > 0
      ? formatOfferPrice(savingsAmount, currency, locale)
      : "";

  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
        <span className="text-xl font-bold tracking-tight text-brand">{current}</span>
        {previous ? (
          <span className="text-sm text-ink-subtle line-through decoration-danger/60">{previous}</span>
        ) : null}
      </div>
      {savings && saveLabel ? (
        <p className="w-fit rounded-full bg-success-soft px-2.5 py-0.5 text-xs font-bold text-success-strong">
          {saveLabel.replace("{{amount}}", savings)}
        </p>
      ) : null}
    </div>
  );
}
