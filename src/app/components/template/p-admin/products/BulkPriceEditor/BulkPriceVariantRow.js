
"use client";

import {
  CornerDownLeft,
  Layers3,
} from "lucide-react";

import BulkPriceField from "./BulkPriceField";

import {
  calculateFinalPrice,
  calculatePartnerFinalPrice,
  formatPrice,
} from "@/utils/bulk-price/formatters";

export default function BulkPriceVariantRow({
  productId,
  variant,
  onVariantFieldChange,
}) {
  const variantId = String(
    variant?._id || variant?.id || ""
  );

  const cellClass =
    "border-b border-[#ebe9f3] bg-[#f4f7fc] px-3 py-3 align-middle";

  return (
    <tr className="group transition-colors hover:bg-[#eef3fa]">
      {/* Variant title */}
      <td className="sticky right-0 z-10 min-w-[290px] border-b border-[#ebe9f3] bg-[#f4f7fc] px-4 py-3 align-middle shadow-[-8px_0_14px_-12px_rgba(16,38,87,0.2)] transition-colors group-hover:bg-[#eef3fa]">
        <div className="mr-9 border-r-2 border-[#b9c9e1] pr-3">
          <div className="flex items-start gap-2">
            <CornerDownLeft className="mt-1 h-3.5 w-3.5 shrink-0 text-[#6a6663]" />

            <div className="min-w-0">
              <p className="whitespace-normal break-words text-[11px] font-semibold leading-5 text-[#4263ce]">
                {getVariantTitle(variant)}
              </p>

              <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10px] text-[#6a6663]">
                {variant?.sku && (
                  <span
                    dir="ltr"
                    className="break-all rounded-md bg-white px-1.5 py-0.5"
                  >
                    SKU: {variant.sku}
                  </span>
                )}

                {variant?.code && (
                  <span className="rounded-md bg-white px-1.5 py-0.5">
                    کد: {variant.code}
                  </span>
                )}

                {variantId && (
                  <span
                    dir="ltr"
                    className="font-mono"
                  >
                    ID: {variantId.slice(-6)}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </td>

      {/* Type */}
      <td className={`${cellClass} min-w-[120px]`}>
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#c5d3e8] bg-[#e8eef7] px-2.5 py-1.5 text-[11px] font-semibold text-[#003CFF]">
          <Layers3 className="h-3.5 w-3.5" />
          تنوع
        </span>
      </td>

      {/* Stock */}
      <td className={`${cellClass} min-w-[145px]`}>
        <BulkPriceField
          field="stock"
          value={variant?.stock}
          onChange={(value) =>
            onVariantFieldChange(
              productId,
              variantId,
              "stock",
              value
            )
          }
        />
      </td>

      {/* Customer price */}
      <td className={`${cellClass} min-w-[145px]`}>
        <BulkPriceField
          field="price"
          value={variant?.price}
          onChange={(value) =>
            onVariantFieldChange(
              productId,
              variantId,
              "price",
              value
            )
          }
        />
      </td>

      {/* Customer discount */}
      <td className={`${cellClass} min-w-[145px]`}>
        <BulkPriceField
          field="discountPercent"
          value={variant?.discountPercent}
          onChange={(value) =>
            onVariantFieldChange(
              productId,
              variantId,
              "discountPercent",
              value
            )
          }
        />
      </td>

      {/* Final customer price */}
      <ReadOnlyCell
        value={formatPrice(
          calculateFinalPrice(
            variant?.price,
            variant?.discountPercent
          )
        )}
      />

      {/* Partner price */}
      <td className={`${cellClass} min-w-[145px]`}>
        <BulkPriceField
          field="partnerPrice"
          value={variant?.partnerPrice}
          onChange={(value) =>
            onVariantFieldChange(
              productId,
              variantId,
              "partnerPrice",
              value
            )
          }
        />
      </td>

      {/* Partner discount */}
      <td className={`${cellClass} min-w-[145px]`}>
        <BulkPriceField
          field="partnerDiscountPercent"
          value={variant?.partnerDiscountPercent}
          onChange={(value) =>
            onVariantFieldChange(
              productId,
              variantId,
              "partnerDiscountPercent",
              value
            )
          }
        />
      </td>

      {/* Final partner price */}
      <ReadOnlyCell
        value={formatPrice(
          calculatePartnerFinalPrice(
            variant?.partnerPrice,
            variant?.partnerDiscountPercent
          )
        )}
      />

      {/* Category / Brand */}
      <td className={`${cellClass} min-w-[190px]`}>
        <span className="text-[11px] text-[#a0aabd]">
          —
        </span>
      </td>

      {/* Stock status */}
      <td className={`${cellClass} min-w-[155px]`}>
        <VariantStockBadge stock={variant?.stock} />
      </td>
    </tr>
  );
}

function getVariantTitle(variant) {
  if (variant?.title) return variant.title;
  if (variant?.name) return variant.name;

  if (
    Array.isArray(variant?.attributes) &&
    variant.attributes.length > 0
  ) {
    return variant.attributes
      .map(
        (attribute) =>
          attribute?.value ||
          attribute?.label ||
          attribute?.name
      )
      .filter(Boolean)
      .join(" / ");
  }

  if (variant?.optionTitle) {
    return variant.optionTitle;
  }

  return "تنوع بدون عنوان";
}

function ReadOnlyCell({ value }) {
  return (
    <td className="min-w-[150px] border-b border-[#ebe9f3] bg-[#f4f7fc] px-3 py-3 align-middle">
      <div className="inline-flex min-h-10 min-w-[110px] items-center rounded-xl border border-[#ebe9f3] bg-white px-3">
        <span className="whitespace-nowrap text-xs font-semibold tabular-nums text-[#003CFF]">
          {value}
        </span>
      </div>
    </td>
  );
}

function VariantStockBadge({ stock }) {
  const count = Number(stock || 0);
  const inStock = count > 0;

  return (
    <span
      className={`inline-flex w-fit items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-[10px] font-semibold ${
        inStock
          ? "border-[#c9e6d6] bg-[#edf8f1] text-[#24734e]"
          : "border-[#f0d5d8] bg-[#fff1f2] text-[#c74755]"
      }`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />

      {inStock ? "موجود" : "ناموجود"}
    </span>
  );
}
