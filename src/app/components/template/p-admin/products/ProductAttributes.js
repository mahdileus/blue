
"use client";

import { SlidersHorizontal, Check, Info } from "lucide-react";

function normalizeOptions(options = []) {
  if (!Array.isArray(options)) return [];

  return options.map((option) => {
    if (typeof option === "string") {
      return {
        label: option,
        value: option,
      };
    }

    return {
      label: String(
        option?.label ?? option?.title ?? option?.value ?? ""
      ),
      value: String(
        option?.value ?? option?.label ?? option?.title ?? ""
      ),
    };
  });
}

const INPUT_CLASS =
  "h-11 w-full rounded-xl border border-[#ebe9f3] " +
  "bg-[#f8f9fb] px-3.5 text-sm text-[#141414] " +
  "outline-none transition-colors " +
  "placeholder:text-[#a0aabd] " +
  "focus:border-[#003cff] focus:ring-2 focus:ring-[#003cff]/10";

export default function ProductAttributes({
  attributes = {},
  setAttributes,
  attributeDefinitions = [],
}) {
  const updateAttribute = (key, value) => {
    setAttributes((previous) => ({
      ...(previous || {}),
      [key]: value,
    }));
  };

  const toggleMultipleValue = (key, value) => {
    setAttributes((previous) => {
      const current = Array.isArray(previous?.[key])
        ? previous[key]
        : [];

      const exists = current.includes(value);

      return {
        ...(previous || {}),
        [key]: exists
          ? current.filter((item) => item !== value)
          : [...current, value],
      };
    });
  };

  const renderField = (property) => {
    const value = attributes?.[property.slug];
    const options = normalizeOptions(property.options);

    // Boolean
    if (property.valueType === "boolean") {
      const checked = Boolean(value);

      return (
        <label
          className={`
            flex min-h-11 cursor-pointer items-center
            justify-between gap-3 rounded-xl border
            px-3.5 py-2.5 transition-colors
            ${
              checked
                ? "border-[#b9c9e1] bg-[#eceff5]"
                : "border-[#ebe9f3] bg-[#f8f9fb]"
            }
          `}
        >
          <span className="text-xs font-medium text-[#526582]">
            {checked ? "فعال" : "غیرفعال"}
          </span>

          <span className="relative inline-flex items-center">
            <input
              type="checkbox"
              checked={checked}
              onChange={(event) =>
                updateAttribute(
                  property.slug,
                  event.target.checked
                )
              }
              className="peer sr-only"
            />

            <span
              className="
                h-6 w-11 rounded-full bg-[#cbd5e1]
                transition-colors peer-checked:bg-[#003CFF]
                peer-focus-visible:ring-2
                peer-focus-visible:ring-[#003cff]
              "
            />

            <span
              className="
                absolute right-1 top-1 h-4 w-4
                rounded-full bg-white shadow-sm
                transition-transform
                peer-checked:-translate-x-5
              "
            />
          </span>
        </label>
      );
    }

    // Multiple select
    if (
      property.valueType === "select" &&
      property.isMultiple
    ) {
      const selectedValues = Array.isArray(value)
        ? value
        : [];

      if (options.length === 0) {
        return (
          <p className="text-xs text-[#6a6663]">
            گزینه‌ای برای این ویژگی تعریف نشده است.
          </p>
        );
      }

      return (
        <div className="flex flex-wrap gap-2">
          {options.map((option) => {
            const selected = selectedValues.includes(
              option.value
            );

            return (
              <label
                key={option.value}
                className={`
                  inline-flex min-h-9 cursor-pointer
                  items-center gap-2 rounded-lg border
                  px-3 py-2 text-xs font-medium
                  transition-colors
                  ${
                    selected
                      ? "border-[#b9c9e1] bg-[#eceff5] text-[#003CFF]"
                      : "border-[#ebe9f3] bg-white text-[#526582] hover:bg-[#f8f9fb]"
                  }
                `}
              >
                <input
                  type="checkbox"
                  checked={selected}
                  onChange={() =>
                    toggleMultipleValue(
                      property.slug,
                      option.value
                    )
                  }
                  className="sr-only"
                />

                <span
                  className={`
                    flex h-4 w-4 shrink-0
                    items-center justify-center rounded
                    border transition-colors
                    ${
                      selected
                        ? "border-[#003CFF] bg-[#003CFF] text-white"
                        : "border-[#c4cede] bg-white"
                    }
                  `}
                >
                  {selected && (
                    <Check className="h-3 w-3" />
                  )}
                </span>

                <span>{option.label}</span>
              </label>
            );
          })}
        </div>
      );
    }

    // Single select
    if (property.valueType === "select") {
      return (
        <select
          value={value ?? ""}
          onChange={(event) =>
            updateAttribute(
              property.slug,
              event.target.value
            )
          }
          required={Boolean(property.isRequired)}
          className={INPUT_CLASS}
        >
          <option value="">انتخاب کنید</option>

          {options.map((option) => (
            <option
              key={option.value}
              value={option.value}
            >
              {option.label}
            </option>
          ))}
        </select>
      );
    }

    // Number / Text
    const isNumber = property.valueType === "number";

    return (
      <div className="relative">
        <input
          type={isNumber ? "number" : "text"}
          value={value ?? ""}
          onChange={(event) =>
            updateAttribute(
              property.slug,
              event.target.value
            )
          }
          placeholder={
            property.unit
              ? `مقدار (${property.unit})`
              : "مقدار ویژگی را وارد کنید"
          }
          required={Boolean(property.isRequired)}
          dir={isNumber ? "ltr" : "auto"}
          className={`${INPUT_CLASS} ${
            property.unit ? "pl-16" : ""
          }`}
        />

        {property.unit && (
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 rounded-md bg-[#eceff5] px-2 py-1 text-[11px] text-[#5b6e94]">
            {property.unit}
          </span>
        )}
      </div>
    );
  };

  return (
    <section
      dir="rtl"
      className="min-w-0 overflow-hidden rounded-2xl border border-[#ebe9f3] bg-white"
    >
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-[#eceff5] px-4 py-4 sm:px-5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eceff5] text-[#003CFF]">
          <SlidersHorizontal className="h-5 w-5" />
        </div>

        <div className="min-w-0">
          <h2 className="text-sm font-bold text-[#141414]">
            ویژگی‌های محصول
          </h2>

          <p className="mt-1 text-[11px] text-[#5b6e94]">
            مشخصات و ویژگی‌های اختصاصی محصول را تنظیم کنید
          </p>
        </div>
      </div>

      {/* Content */}
      <div className="p-4 sm:p-5">
        {attributeDefinitions.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {attributeDefinitions.map((property) => (
              <div
                key={property.slug}
                className="min-w-0 space-y-2 rounded-xl border border-[#eceff5] bg-white p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-[#4263ce]">
                    {property.name}

                    {property.isRequired && (
                      <span className="mr-1 text-[#d05b61]">
                        *
                      </span>
                    )}
                  </label>

                  {property.unit && (
                    <span className="text-[10px] text-[#6a6663]">
                      {property.unit}
                    </span>
                  )}
                </div>

                {renderField(property)}
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#d5deed] bg-[#f8f9fb] px-4 py-10 text-center">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-white text-[#8495b3]">
              <Info className="h-5 w-5" />
            </div>

            <p className="text-xs font-semibold text-[#526582]">
              ویژگی‌ای برای این دسته‌بندی تعریف نشده است
            </p>

            <p className="mt-1 text-[11px] leading-5 text-[#6a6663]">
              ابتدا برای دسته‌بندی انتخاب‌شده ویژگی تعریف کنید.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
