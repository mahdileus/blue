
"use client";

import { useState } from "react";
import {
  ChevronDown,
  ChevronLeft,
  Layers3,
  Package,
  Barcode,
} from "lucide-react";

import BulkPriceField from "./BulkPriceField";
import BulkPriceVariantRow from "./BulkPriceVariantRow";

import {
  formatPrice,
  getProductBrandTitle,
  getProductCategoryTitle,
  getProductDisplayTitle,
  getPublishBadge,
  getStockBadge,
} from "@/utils/bulk-price/formatters";

export default function BulkPriceProductRow({
  product,
  onProductFieldChange,
  onVariantFieldChange,
}) {
  const [open, setOpen] = useState(true);

  const productId = String(
    product?._id || product?.id || ""
  );

  const variants = Array.isArray(product?.variants)
    ? product.variants
    : [];

  const isVariable =
    variants.length > 0 ||
    product?.type === "variable";

  const stockBadge = getStockBadge(product);
  const publishBadge = getPublishBadge(product);

  const productTitle =
    getReadableText(getProductDisplayTitle(product)) ||
    getReadableText(product?.title) ||
    getReadableText(product?.name) ||
    "محصول بدون عنوان";

  const categoryTitle =
    getReadableText(getProductCategoryTitle(product)) ||
    "بدون دسته‌بندی";

  const brandTitle =
    getReadableText(getProductBrandTitle(product)) ||
    "بدون برند";

  const cellClass =
    "border-b border-[#eceff5] px-3 py-4 align-middle";

  const editCellClass =
    `${cellClass} min-w-[145px]`;

  return (
    <>
      <tr className="group bg-white transition-colors hover:bg-[#f8f9fb]">
        {/* Product */}
        <td
          className={`sticky right-0 z-10 w-[310px] min-w-[290px] border-b border-[#eceff5] bg-white px-4 py-4 align-middle shadow-[-8px_0_14px_-12px_rgba(16,38,87,0.25)] transition-colors group-hover:bg-[#f8f9fb]`}
        >
          <div className="flex items-start gap-3">
            <div className="shrink-0 pt-0.5">
              {isVariable ? (
                <button
                  type="button"
                  onClick={() =>
                    setOpen((previous) => !previous)
                  }
                  aria-expanded={open}
                  aria-label={
                    open
                      ? "بستن تنوع‌های محصول"
                      : "نمایش تنوع‌های محصول"
                  }
                  title={
                    open
                      ? "بستن تنوع‌ها"
                      : "نمایش تنوع‌ها"
                  }
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#ebe9f3] bg-[#f8f9fb] text-[#526582] transition-colors hover:border-[#b8c7e0] hover:bg-[#e8eef7] hover:text-[#141414] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#003CFF]/30"
                >
                  {open ? (
                    <ChevronDown className="h-4 w-4" />
                  ) : (
                    <ChevronLeft className="h-4 w-4" />
                  )}
                </button>
              ) : (
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#f8f9fb] text-[#a0aabd]">
                  <Package className="h-4 w-4" />
                </span>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div
                title={productTitle}
                className="max-w-[260px] whitespace-normal break-words text-xs font-bold leading-6 text-[#141414] [overflow-wrap:anywhere]"
              >
                {productTitle}
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                {isVariable && (
                  <span className="inline-flex items-center gap-1 rounded-md border border-[#ebe9f3] bg-[#eceff5] px-2 py-1 text-[10px] font-medium text-[#4263ce]">
                    <Layers3 className="h-3 w-3" />
                    {variants.length.toLocaleString("fa-IR")} تنوع
                  </span>
                )}

                {getReadableText(product?.sku) && (
                  <span
                    dir="ltr"
                    title={getReadableText(product.sku)}
                    className="inline-flex max-w-full items-center gap-1 rounded-md bg-[#f8f9fb] px-2 py-1 text-[10px] text-[#5b6e94]"
                  >
                    <Barcode className="h-3 w-3 shrink-0" />
                    <span className="break-all">
                      {getReadableText(product.sku)}
                    </span>
                  </span>
                )}

                {getReadableText(product?.code) && (
                  <span className="rounded-md bg-[#f8f9fb] px-2 py-1 text-[10px] text-[#5b6e94]">
                    کد: {getReadableText(product.code)}
                  </span>
                )}
              </div>

              {productId && (
                <div
                  dir="ltr"
                  className="mt-2 w-fit font-mono text-[10px] text-[#a0aabd]"
                >
                  ID: {productId.slice(-6)}
                </div>
              )}
            </div>
          </div>
        </td>

        {/* Type */}
        <td className={`${cellClass} min-w-[120px]`}>
          <span
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold ${
              isVariable
                ? "border-[#c5d3e8] bg-[#e8eef7] text-[#003CFF]"
                : "border-[#ebe9f3] bg-[#f8f9fb] text-[#526582]"
            }`}
          >
            {isVariable ? (
              <Layers3 className="h-3.5 w-3.5" />
            ) : (
              <Package className="h-3.5 w-3.5" />
            )}
            {isVariable ? "متغیر" : "ساده"}
          </span>
        </td>

        {/* Stock */}
        <td className={editCellClass}>
          {isVariable ? (
            <div className="inline-flex min-h-10 min-w-[110px] items-center rounded-xl border border-[#eceff5] bg-[#f8f9fb] px-3">
              <span className="text-xs font-semibold tabular-nums text-[#526582]">
                {Number(
                  product?.totalStock || 0
                ).toLocaleString("fa-IR")}
              </span>
            </div>
          ) : (
            <BulkPriceField
              field="stock"
              value={product?.stock}
              onChange={(value) =>
                onProductFieldChange(
                  productId,
                  "stock",
                  value
                )
              }
            />
          )}
        </td>

        {/* Prices */}
        {isVariable ? (
          <>
            <ReadOnlyCell value="—" />
            <ReadOnlyCell value="—" />
            <ReadOnlyCell
              value={formatPrice(
                product?.finalPrice || 0
              )}
              emphasized
            />
            <ReadOnlyCell value="—" />
            <ReadOnlyCell value="—" />
            <ReadOnlyCell
              value={formatPrice(
                product?.partnerFinalPrice || 0
              )}
              emphasized
            />
          </>
        ) : (
          <>
            <td className={editCellClass}>
              <BulkPriceField
                field="price"
                value={product?.price}
                onChange={(value) =>
                  onProductFieldChange(
                    productId,
                    "price",
                    value
                  )
                }
              />
            </td>

            <td className={editCellClass}>
              <BulkPriceField
                field="discountPercent"
                value={product?.discountPercent}
                onChange={(value) =>
                  onProductFieldChange(
                    productId,
                    "discountPercent",
                    value
                  )
                }
              />
            </td>

            <ReadOnlyCell
              value={formatPrice(
                product?.finalPrice || 0
              )}
              emphasized
            />

            <td className={editCellClass}>
              <BulkPriceField
                field="partnerPrice"
                value={product?.partnerPrice}
                onChange={(value) =>
                  onProductFieldChange(
                    productId,
                    "partnerPrice",
                    value
                  )
                }
              />
            </td>

            <td className={editCellClass}>
              <BulkPriceField
                field="partnerDiscountPercent"
                value={product?.partnerDiscountPercent}
                onChange={(value) =>
                  onProductFieldChange(
                    productId,
                    "partnerDiscountPercent",
                    value
                  )
                }
              />
            </td>

            <ReadOnlyCell
              value={formatPrice(
                product?.partnerFinalPrice || 0
              )}
              emphasized
            />
          </>
        )}

        {/* Category / Brand */}
        <td className={`${cellClass} min-w-[190px]`}>
          <div className="max-w-[200px] space-y-1.5">
            <p className="whitespace-normal break-words text-[11px] font-semibold leading-5 text-[#4263ce]">
              {categoryTitle}
            </p>

            <p className="whitespace-normal break-words text-[11px] leading-5 text-[#6a6663]">
              {brandTitle}
            </p>
          </div>
        </td>

        {/* Status */}
        <td className={`${cellClass} min-w-[155px]`}>
          <div className="flex flex-col items-start gap-2">
            <span
              className={`inline-flex max-w-full items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[10px] font-semibold ${stockBadge.className}`}
            >
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" />
              {getReadableText(stockBadge.label)}
            </span>

            <span
              className={`inline-flex max-w-full items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[10px] font-semibold ${publishBadge.className}`}
            >
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" />
              {getReadableText(publishBadge.label)}
            </span>
          </div>
        </td>
      </tr>

      {isVariable && open
        ? variants.map((variant, index) => {
            const variantId = String(
              variant?._id ||
              variant?.id ||
              `variant-${index}`
            );

            return (
              <BulkPriceVariantRow
                key={`${productId}-${variantId}`}
                productId={productId}
                variant={variant}
                onVariantFieldChange={
                  onVariantFieldChange
                }
              />
            );
          })
        : null}
    </>
  );
}

function getReadableText(value) {
  if (value === null || value === undefined) {
    return "";
  }

  if (
    typeof value === "string" ||
    typeof value === "number"
  ) {
    return String(value).trim();
  }

  if (Array.isArray(value)) {
    return value
      .map((item) => getReadableText(item))
      .filter(Boolean)
      .join("، ");
  }

  if (typeof value === "object") {
    const preferredKeys = [
      "fa",
      "title",
      "name",
      "label",
      "value",
      "text",
      "displayName",
      "en",
    ];

    for (const key of preferredKeys) {
      const text = getReadableText(value[key]);

      if (text) return text;
    }
  }

  return "";
}

function ReadOnlyCell({
  value,
  emphasized = false,
}) {
  return (
    <td className="min-w-[150px] border-b border-[#eceff5] px-3 py-4 align-middle">
      <div
        className={`inline-flex min-h-10 min-w-[110px] items-center rounded-xl border px-3 ${
          emphasized
            ? "border-[#ebe9f3] bg-[#eceff5]"
            : "border-[#eceff5] bg-[#f8f9fb]"
        }`}
      >
        <span
          className={`whitespace-nowrap text-xs font-semibold tabular-nums ${
            emphasized
              ? "text-[#003CFF]"
              : "text-[#5b6e94]"
          }`}
        >
          {value}
        </span>
      </div>
    </td>
  );
}
