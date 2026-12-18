
"use client";

import {
  Search,
  SlidersHorizontal,
  RotateCcw,
  ChevronDown,
} from "lucide-react";

const INPUT_CLASS =
  "h-10 w-full min-w-0 rounded-xl border border-[#ebe9f3] " +
  "bg-[#f8f9fb] px-3 text-xs text-[#141414] " +
  "outline-none transition-colors " +
  "focus:border-[#003CFF] focus:bg-white " +
  "focus:ring-2 focus:ring-[#003CFF]/10 " +
  "disabled:cursor-not-allowed disabled:opacity-60";

function normalizeOptions(options = [], fallbackLabel) {
  if (!Array.isArray(options) || options.length === 0) {
    return [
      {
        label: fallbackLabel,
        value: "",
      },
    ];
  }

  return options.map((item) => ({
    label:
      item.label ||
      item.title ||
      item.name ||
      fallbackLabel,
    value:
      item.value ??
      item._id ??
      item.id ??
      "",
  }));
}

function SelectField({
  label,
  value,
  options,
  disabled = false,
  onChange,
}) {
  return (
    <div className="min-w-0 space-y-1.5">
      <label className="block text-[11px] font-semibold text-[#526582]">
        {label}
      </label>

      <div className="relative">
        <select
          value={value || ""}
          disabled={disabled}
          onChange={(event) =>
            onChange(event.target.value)
          }
          className={`${INPUT_CLASS} cursor-pointer appearance-none pl-9`}
        >
          {(options || []).map((option) => (
            <option
              key={`${label}-${option.value}`}
              value={option.value}
            >
              {option.label}
            </option>
          ))}
        </select>

        <ChevronDown className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6a6663]" />
      </div>
    </div>
  );
}

export default function BulkPriceFilters({
  filters,
  options,
  loading,
  onChange,
  onReset,
}) {
  return (
    <section
      dir="rtl"
      className="overflow-hidden rounded-2xl border border-[#ebe9f3] bg-white"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eceff5] px-4 py-4 sm:px-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#eceff5] text-[#003CFF]">
            <SlidersHorizontal className="h-4 w-4" />
          </div>

          <div>
            <h2 className="text-xs font-bold text-[#141414]">
              جستجو و فیلتر محصولات
            </h2>
            <p className="mt-1 text-[11px] text-[#5b6e94]">
              محصولات موردنظر را برای ویرایش قیمت پیدا کنید.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onReset}
          className="inline-flex h-9 items-center gap-2 rounded-xl border border-[#ebe9f3] bg-white px-3 text-[11px] font-semibold text-[#526582] transition-colors hover:bg-[#eceff5] hover:text-[#141414]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          پاک‌سازی فیلترها
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-3 xl:grid-cols-4">
        <div className="space-y-1.5 sm:col-span-2">
          <label className="block text-[11px] font-semibold text-[#526582]">
            جستجوی محصول
          </label>

          <div className="relative">
            <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6a6663]" />

            <input
              type="search"
              value={filters.search || ""}
              onChange={(event) =>
                onChange("search", event.target.value)
              }
              placeholder="جستجو بر اساس عنوان، کد محصول یا SKU..."
              className={`${INPUT_CLASS} pr-10 placeholder:text-[#a0aabd]`}
            />
          </div>
        </div>

        <SelectField
          label="دسته‌بندی"
          value={filters.category || ""}
          disabled={loading}
          onChange={(value) =>
            onChange("category", value)
          }
          options={[
            {
              label: "همه دسته‌بندی‌ها",
              value: "",
            },
            ...(options.categories || []).map((item) => ({
              label:
                item.title ||
                item.name ||
                "بدون عنوان",
              value: item._id || item.id,
            })),
          ]}
        />

        <SelectField
          label="سازنده / برند"
          value={filters.manufacturer || ""}
          disabled={loading}
          onChange={(value) =>
            onChange("manufacturer", value)
          }
          options={[
            {
              label: "همه سازنده‌ها",
              value: "",
            },
            ...(options.manufacturers || []).map((item) => ({
              label:
                item.title ||
                item.name ||
                "بدون عنوان",
              value: item._id || item.id,
            })),
          ]}
        />

        <SelectField
          label="نوع محصول"
          value={filters.type || ""}
          onChange={(value) =>
            onChange("type", value)
          }
          options={normalizeOptions(
            options.productTypes,
            "همه محصولات"
          )}
        />

        <SelectField
          label="وضعیت موجودی"
          value={filters.stockStatus || ""}
          onChange={(value) =>
            onChange("stockStatus", value)
          }
          options={normalizeOptions(
            options.stockStatuses,
            "همه وضعیت‌های موجودی"
          )}
        />

        <SelectField
          label="وضعیت انتشار"
          value={filters.publishStatus || ""}
          onChange={(value) =>
            onChange("publishStatus", value)
          }
          options={normalizeOptions(
            options.publishStatuses,
            "همه وضعیت‌های انتشار"
          )}
        />

        <SelectField
          label="وضعیت محصول"
          value={filters.status || ""}
          onChange={(value) =>
            onChange("status", value)
          }
          options={normalizeOptions(
            options.productStatuses,
            "همه وضعیت‌ها"
          )}
        />

        <SelectField
          label="مرتب‌سازی"
          value={filters.sortBy || "updatedAt"}
          onChange={(value) =>
            onChange("sortBy", value)
          }
          options={normalizeOptions(
            options.sortFields,
            "آخرین بروزرسانی"
          )}
        />

        <SelectField
          label="ترتیب"
          value={filters.sortOrder || "desc"}
          onChange={(value) =>
            onChange("sortOrder", value)
          }
          options={normalizeOptions(
            options.sortOrders,
            "نزولی"
          )}
        />
      </div>
    </section>
  );
}
