
import Link from "next/link";
import {
  Pencil,
  Package,
  PackageCheck,
  PackageX,
} from "lucide-react";

import DeleteProductButton from "./DeleteProductButton";
import DuplicateProductButton from "./DuplicateProductButton";

const numberFormatter = new Intl.NumberFormat("fa-IR");

const statusStyles = {
  published: {
    label: "منتشر شده",
    className:
      "border-[#c9e6d6] bg-[#edf8f1] text-[#24734e]",
  },
  draft: {
    label: "پیش‌نویس",
    className:
      "border-[#ebe9f3] bg-[#f3f6fa] text-[#64748b]",
  },
  archived: {
    label: "آرشیو شده",
    className:
      "border-[#dcd6ed] bg-[#f5f2fa] text-[#705b98]",
  },
};

export default function ProductRow({
  product,
  checked = false,
  onToggleSelect,
}) {
  const minPrice = product.priceRange?.min;

  const hasPrice =
    typeof minPrice === "number" &&
    Number.isFinite(minPrice);

  const stock = Number(product.totalStock ?? 0);

  const status = statusStyles[product.publishStatus] || {
    label: "نامشخص",
    className:
      "border-[#ebe9f3] bg-[#f3f6fa] text-[#64748b]",
  };

  const productId = String(product._id || "");

  return (
    <tr
      className={`
        border-b border-[#eceff5] text-xs
        transition-colors last:border-b-0
        ${
          checked
            ? "bg-[#eef3fa] hover:bg-[#e7eef8]"
            : "bg-white hover:bg-[#f8f9fb]"
        }
      `}
    >
      {/* Checkbox */}
      <td className="px-4 py-4 align-middle">
        <input
          type="checkbox"
          checked={checked}
          onChange={onToggleSelect}
          aria-label={`انتخاب ${product.title || "محصول"}`}
          className="
            h-4 w-4 cursor-pointer rounded
            border-[#c5d1e4] accent-[#003CFF]
            focus-visible:outline-none
            focus-visible:ring-2
            focus-visible:ring-[#003CFF]
          "
        />
      </td>

      {/* Thumbnail */}
      <td className="px-4 py-4 align-middle">
        <div className="flex h-13 w-13 items-center justify-center overflow-hidden rounded-xl border border-[#e1e7f0] bg-[#f8f9fb] p-1.5">
          {product.thumbnail ? (
            <img
              src={product.thumbnail}
              alt={product.title || "تصویر محصول"}
              width={52}
              height={52}
              loading="lazy"
              className="h-full w-full object-contain"
            />
          ) : (
            <Package className="h-5 w-5 text-[#a0aabd]" />
          )}
        </div>
      </td>

      {/* Product title */}
      <td className="px-4 py-4 align-middle">
        <div className="min-w-[180px] max-w-[340px]">
          <Link
            href={`/p-admin/products/${product.slug}`}
            title={product.title}
            className="line-clamp-2 font-semibold leading-6 text-[#141414] transition-colors hover:text-[#003CFF]"
          >
            {product.title || "بدون عنوان"}
          </Link>

          {product.slug && (
            <p
              dir="ltr"
              title={product.slug}
              className="mt-1 max-w-[280px] truncate text-right text-[10px] text-[#6a6663]"
            >
              {product.slug}
            </p>
          )}
        </div>
      </td>

      {/* Price */}
      <td className="whitespace-nowrap px-4 py-4 align-middle">
        {hasPrice ? (
          <div className="flex items-baseline gap-1.5">
            <span className="font-bold tabular-nums text-[#003CFF]">
              {numberFormatter.format(minPrice)}
            </span>

            <span className="text-[10px] text-[#6a6663]">
              تومان
            </span>
          </div>
        ) : (
          <span className="text-[#a0aabd]">
            ثبت نشده
          </span>
        )}
      </td>

      {/* Stock */}
      <td className="whitespace-nowrap px-4 py-4 align-middle">
        <span
          className={`
            inline-flex items-center gap-1.5
            rounded-lg px-2.5 py-1
            text-[11px] font-semibold
            ${
              stock > 0
                ? "bg-[#edf8f1] text-[#24734e]"
                : "bg-[#fff1f2] text-[#c74755]"
            }
          `}
        >
          {stock > 0 ? (
            <PackageCheck className="h-3.5 w-3.5" />
          ) : (
            <PackageX className="h-3.5 w-3.5" />
          )}

          {numberFormatter.format(stock)}
        </span>
      </td>

      {/* Status */}
      <td className="px-4 py-4 align-middle">
        <span
          className={`
            inline-flex items-center gap-1.5
            whitespace-nowrap rounded-lg border
            px-2.5 py-1 text-[11px] font-semibold
            ${status.className}
          `}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-current" />
          {status.label}
        </span>
      </td>

      {/* Actions */}
      <td className="px-4 py-4 align-middle">
        <div className="flex items-center justify-center gap-1.5">
          <Link
            href={`/p-admin/products/${product.slug}`}
            title="ویرایش محصول"
            aria-label={`ویرایش ${product.title || "محصول"}`}
            className="
              inline-flex h-9 w-9 shrink-0
              items-center justify-center rounded-xl
              border border-[#d5deed] bg-white
              text-[#4263ce] transition-colors
              hover:border-[#b9c9e1]
              hover:bg-[#eceff5]
              hover:text-[#141414]
              focus-visible:outline-none
              focus-visible:ring-2
              focus-visible:ring-[#003CFF]
            "
          >
            <Pencil className="h-4 w-4" />
          </Link>

          <DuplicateProductButton productId={productId} />

          <DeleteProductButton productId={productId} />
        </div>
      </td>
    </tr>
  );
}
