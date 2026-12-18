
"use client";

import Link from "next/link";
import {
  Pencil,
  Package,
  Eye,
} from "lucide-react";

import DeleteProductButton from "./DeleteProductButton";
import DuplicateProductButton from "./DuplicateProductButton";

const numberFormatter = new Intl.NumberFormat("fa-IR");

export default function AdminProducts({ product }) {
  if (!product) return null;

  const productId = String(product._id || "");

  const price =
    typeof product.price === "number"
      ? product.price
      : Number(product.price);

  const hasPrice =
    product.price !== null &&
    product.price !== undefined &&
    product.price !== "" &&
    Number.isFinite(price);

  return (
    <article
      dir="rtl"
      className="
        group flex flex-col gap-4
        rounded-2xl border border-[#ebe9f3]
        bg-white p-4 transition-colors
        hover:border-[#c5d1e4]
        sm:flex-row
      "
    >
      {/* Product image */}
      <div className="flex h-32 w-full shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#eceff5] bg-[#f8f9fb] p-2 sm:h-30 sm:w-30">
        {product.thumbnail ? (
          <img
            src={product.thumbnail}
            alt={product.title || "تصویر محصول"}
            loading="lazy"
            className="h-full w-full object-contain"
          />
        ) : (
          <Package className="h-8 w-8 text-[#a0aabd]" />
        )}
      </div>

      {/* Product information */}
      <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <Link
              href={`/p-admin/products/${product.slug}`}
              className="line-clamp-2 text-sm font-bold leading-7 text-[#141414] transition-colors hover:text-[#003CFF]"
            >
              {product.title || "بدون عنوان"}
            </Link>

            {product.shortDescription && (
              <p className="mt-1 line-clamp-2 text-xs leading-6 text-[#5b6e94]">
                {product.shortDescription}
              </p>
            )}
          </div>

          {/* Actions */}
          <div className="flex shrink-0 items-center gap-1.5">
            <Link
              href={`/p-admin/products/${product.slug}`}
              title="ویرایش محصول"
              aria-label="ویرایش محصول"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#d5deed] bg-white text-[#4263ce] transition-colors hover:bg-[#eceff5]"
            >
              <Pencil className="h-4 w-4" />
            </Link>

            <DuplicateProductButton productId={productId} />

            <DeleteProductButton productId={productId} />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#eceff5] pt-3">
          <div>
            <p className="text-[10px] text-[#6a6663]">
              قیمت محصول
            </p>

            {hasPrice ? (
              <p className="mt-1 text-sm font-bold text-[#003CFF]">
                {numberFormatter.format(price)}
                <span className="mr-1 text-[10px] font-normal text-[#6a6663]">
                  تومان
                </span>
              </p>
            ) : (
              <p className="mt-1 text-xs text-[#6a6663]">
                قیمت ثبت نشده
              </p>
            )}
          </div>

          <Link
            href={`/products/${product.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#ebe9f3] bg-[#f8f9fb] px-3 py-2 text-[11px] font-medium text-[#526582] transition-colors hover:bg-[#eceff5]"
          >
            <Eye className="h-3.5 w-3.5" />
            مشاهده محصول
          </Link>
        </div>
      </div>
    </article>
  );
}
