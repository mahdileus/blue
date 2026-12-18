const formatter = new Intl.NumberFormat("fa-IR");

function formatPrice(value) {
  const number = Number(value);
  return Number.isFinite(number) ? formatter.format(number) : "";
}

export default function ProductPrice({
  isVariable,
  isRange,
  hasDiscount,
  finalPrice,
  basePrice,
  minFinalPrice,
  maxFinalPrice,
  minBasePrice,
  isPartnerPrice = false,
}) {
  const currentPrice = isVariable ? minFinalPrice : finalPrice;
  const oldPrice = isVariable ? minBasePrice : basePrice;

  return (
    <div className="min-w-0">
      {hasDiscount && oldPrice > currentPrice && (
        <span className="mb-1 block text-[11px] text-text-muted line-through">
          {isVariable && "از "}{formatPrice(oldPrice)}
        </span>
      )}
      <div className="flex flex-wrap items-baseline gap-x-1 gap-y-1">
        {isVariable && isRange && <span className="text-[10px] text-text-muted">از</span>}
        <strong className={`text-sm font-bold leading-6 ${isPartnerPrice ? "text-action" : "text-text-dark"}`}>
          {formatPrice(currentPrice)}
        </strong>
        <span className="text-[10px] text-text-muted">تومان</span>
      </div>
      {isVariable && isRange && maxFinalPrice > minFinalPrice && (
        <span className="mt-1 block text-[10px] leading-5 text-text-muted">
          تا {formatPrice(maxFinalPrice)} تومان
        </span>
      )}
    </div>
  );
}
