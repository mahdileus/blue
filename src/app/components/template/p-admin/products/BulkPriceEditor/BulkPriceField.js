
"use client";

import { FIELD_TYPES } from "@/utils/bulk-price/constants";

export default function BulkPriceField({
  field,
  value,
  onChange,
  disabled = false,
}) {
  const type = FIELD_TYPES[field] || "number";
  const isPercent = type === "percent";

  return (
    <div className="relative inline-flex w-[124px] max-w-full">
      <input
        type="number"
        dir="ltr"
        inputMode={isPercent ? "decimal" : "numeric"}
        min={0}
        max={isPercent ? 99 : undefined}
        step={isPercent ? "0.01" : "1"}
        value={value ?? ""}
        disabled={disabled}
        onChange={(event) =>
          onChange(event.target.value)
        }
        aria-label={
          isPercent ? "درصد تخفیف" : "مقدار قیمت یا موجودی"
        }
        className={`h-10 w-full rounded-xl border border-[#ebe9f3] bg-[#f8f9fb] px-3 text-left text-xs font-semibold tabular-nums text-[#141414] outline-none transition-colors placeholder:text-[#a0aabd] focus:border-[#003CFF] focus:bg-white focus:ring-2 focus:ring-[#003CFF]/10 disabled:cursor-not-allowed disabled:bg-[#eceff5] disabled:text-[#a0aabd] ${
          isPercent ? "pr-9" : ""
        }`}
      />

      {isPercent && (
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#6a6663]">
          %
        </span>
      )}
    </div>
  );
}
