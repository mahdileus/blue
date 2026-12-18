
"use client";

import {
  Pencil,
  Trash2,
  CheckCircle2,
  CircleMinus,
  SlidersHorizontal,
  Layers3,
} from "lucide-react";

const valueTypeLabels = {
  text: "متنی",
  number: "عددی",
  select: "انتخابی",
  boolean: "بله / خیر",
};

export default function CategoryPropertyList({
  items = [],
  loading,
  onEdit,
  onDelete,
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-[#ebe9f3] bg-white">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] border-collapse text-right">
          <thead className="bg-[#f8f9fb]">
            <tr className="border-b border-[#ebe9f3]">
              {[
                "نام ویژگی",
                "دسته‌بندی",
                "کاربرد",
                "نوع مقدار",
                "چندمقداری",
                "وضعیت",
                "عملیات",
              ].map((title, index) => (
                <th
                  key={title}
                  className={`whitespace-nowrap px-4 py-4 text-[11px] font-bold text-[#526582] ${
                    index >= 2 && index <= 5
                      ? "text-center"
                      : index === 6
                        ? "text-left"
                        : ""
                  }`}
                >
                  {title}
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-[#eceff5]">
            {loading ? (
              Array.from({ length: 5 }).map((_, index) => (
                <tr key={index}>
                  {Array.from({ length: 7 }).map((_, col) => (
                    <td key={col} className="px-4 py-5">
                      <div className="h-5 animate-pulse rounded-md bg-[#eceff5]" />
                    </td>
                  ))}
                </tr>
              ))
            ) : items.length ? (
              items.map((item) => (
                <tr
                  key={item._id}
                  className="transition-colors hover:bg-[#f8f9fb]"
                >
                  <td className="px-4 py-4 align-middle">
                    <div className="max-w-[260px]">
                      <p className="font-semibold text-xs leading-6 text-[#141414]">
                        {item.name || "بدون نام"}
                      </p>

                      <p
                        dir="ltr"
                        title={item.slug}
                        className="mt-1 truncate text-right font-mono text-[10px] text-[#6a6663]"
                      >
                        {item.slug || "—"}
                      </p>
                    </div>
                  </td>

                  <td className="px-4 py-4 align-middle">
                    <span className="inline-flex max-w-[200px] rounded-lg border border-[#ebe9f3] bg-[#f8f9fb] px-2.5 py-1 text-[11px] text-[#526582]">
                      {item.category?.title ||
                        item.category?.name ||
                        "نامشخص"}
                    </span>
                  </td>

                  <td className="px-4 py-4 text-center align-middle">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                        item.kind === "variant"
                          ? "border-[#c5d3e8] bg-[#e8eef7] text-[#003CFF]"
                          : "border-[#ebe9f3] bg-[#f8f9fb] text-[#526582]"
                      }`}
                    >
                      {item.kind === "variant" ? (
                        <Layers3 className="h-3.5 w-3.5" />
                      ) : (
                        <SlidersHorizontal className="h-3.5 w-3.5" />
                      )}

                      {item.kind === "variant" ? "تنوع" : "ویژگی"}
                    </span>
                  </td>

                  <td className="px-4 py-4 text-center align-middle">
                    <span className="text-[11px] text-[#526582]">
                      {valueTypeLabels[item.valueType] ||
                        item.valueType ||
                        "—"}

                      {item.unit ? ` (${item.unit})` : ""}
                    </span>
                  </td>

                  <td className="px-4 py-4 text-center align-middle">
                    <span className="text-[11px] font-medium text-[#526582]">
                      {item.isMultiple ? "بله" : "خیر"}
                    </span>
                  </td>

                  <td className="px-4 py-4 text-center align-middle">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                        item.isActive
                          ? "border-[#c9e6d6] bg-[#edf8f1] text-[#24734e]"
                          : "border-[#ebe9f3] bg-[#f8f9fb] text-[#6a6663]"
                      }`}
                    >
                      {item.isActive ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : (
                        <CircleMinus className="h-3.5 w-3.5" />
                      )}

                      {item.isActive ? "فعال" : "غیرفعال"}
                    </span>
                  </td>

                  <td className="px-4 py-4 align-middle">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => onEdit(item)}
                        title="ویرایش ویژگی"
                        aria-label={`ویرایش ${item.name}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#ebe9f3] bg-white text-[#4263ce] transition-colors hover:border-[#b8c7e0] hover:bg-[#eceff5]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onDelete(item)}
                        title="حذف ویژگی"
                        aria-label={`حذف ${item.name}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#f0d5d8] bg-white text-[#c74755] transition-colors hover:bg-[#fff1f2]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={7} className="px-4 py-16 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#eceff5] text-[#6a6663]">
                    <SlidersHorizontal className="h-6 w-6" />
                  </div>

                  <p className="mt-3 text-sm font-semibold text-[#141414]">
                    ویژگی‌ای پیدا نشد
                  </p>

                  <p className="mt-1 text-xs text-[#6a6663]">
                    ویژگی جدید ایجاد کنید یا عبارت جستجو را تغییر دهید.
                  </p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {!loading && items.length > 0 && (
        <div className="border-t border-[#eceff5] bg-[#fbfcfe] px-4 py-3 text-[11px] text-[#5b6e94]">
          تعداد ویژگی‌های نمایش‌داده‌شده:{" "}
          <strong className="text-[#141414]">
            {items.length.toLocaleString("fa-IR")}
          </strong>
        </div>
      )}
    </div>
  );
}
