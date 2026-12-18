
"use client";

import { useState } from "react";
import {
  Layers3,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Star,
  ChevronDown,
  Package,
  Tag,
} from "lucide-react";

const makeTempId = () =>
  `variant-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

const INPUT =
  "h-10 w-full min-w-0 rounded-xl border border-[#ebe9f3] " +
  "bg-[#f8f9fb] px-3 text-xs text-[#141414] outline-none " +
  "transition-colors placeholder:text-[#a0aabd] " +
  "focus:border-[#003CFF] focus:bg-white " +
  "focus:ring-2 focus:ring-[#003CFF]/10";

function normalizeOptions(options = []) {
  return (Array.isArray(options) ? options : []).map((option) => {
    if (typeof option === "string") {
      return { label: option, value: option };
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

function normalizeName(value) {
  return String(value || "")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();
}

function sanitizeNumberInput(value, allowDecimal = false) {
  if (value === "") return "";

  let cleaned = String(value).replace(/[^\d.]/g, "");

  if (!allowDecimal) {
    return cleaned.replace(/\./g, "");
  }

  const parts = cleaned.split(".");

  if (parts.length > 1) {
    cleaned = `${parts[0]}.${parts.slice(1).join("")}`;
  }

  return cleaned;
}

function Field({ label, children, hint }) {
  return (
    <div className="min-w-0 space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-1">
        <label className="text-[11px] font-semibold text-[#526582]">
          {label}
        </label>

        {hint && (
          <span className="text-[10px] text-[#6a6663]">
            {hint}
          </span>
        )}
      </div>

      {children}
    </div>
  );
}

export default function ProductVariants({
  variants = [],
  setVariants,
  variantDefinitions = [],
}) {
  const [collapsed, setCollapsed] = useState({});

  const createVariant = () => ({
    _tempId: makeTempId(),
    name: "",
    sku: "",
    price: "",
    discountPercent: "",
    partnerPrice: "",
    partnerDiscountPercent: "",
    stock: "",
    image: "",
    isDefault: false,
    options: {},
  });

  const addVariant = () => {
    setVariants((previous) => [
      ...previous,
      createVariant(),
    ]);
  };

  const removeVariant = (index) => {
    setVariants((previous) =>
      previous.filter((_, i) => i !== index)
    );
  };

  const update = (index, field, value) => {
    setVariants((previous) =>
      previous.map((item, i) => {
        if (i !== index) return item;

        let nextValue = value;

        if (
          field === "price" ||
          field === "partnerPrice"
        ) {
          nextValue = sanitizeNumberInput(value, true);
        }

        if (
          field === "discountPercent" ||
          field === "partnerDiscountPercent"
        ) {
          nextValue = sanitizeNumberInput(value);

          if (nextValue !== "" && Number(nextValue) > 99) {
            nextValue = "99";
          }
        }

        if (field === "stock") {
          nextValue = sanitizeNumberInput(value);
        }

        return {
          ...item,
          [field]: nextValue,
        };
      })
    );
  };

  const updateOption = (index, key, value) => {
    setVariants((previous) =>
      previous.map((item, i) =>
        i === index
          ? {
              ...item,
              options: {
                ...(item.options || {}),
                [key]: value,
              },
            }
          : item
      )
    );
  };

  const toggleMultipleOption = (index, key, value) => {
    setVariants((previous) =>
      previous.map((item, i) => {
        if (i !== index) return item;

        const current = Array.isArray(item.options?.[key])
          ? item.options[key]
          : [];

        const exists = current.includes(value);

        return {
          ...item,
          options: {
            ...(item.options || {}),
            [key]: exists
              ? current.filter((entry) => entry !== value)
              : [...current, value],
          },
        };
      })
    );
  };

  const setDefaultVariant = (index) => {
    setVariants((previous) =>
      previous.map((item, i) => ({
        ...item,
        isDefault: i === index,
      }))
    );
  };

  const buildVariantName = (variant) =>
    variantDefinitions
      .map((property) => {
        const value = variant.options?.[property.slug];

        return Array.isArray(value)
          ? value.join(" / ")
          : value;
      })
      .filter(Boolean)
      .join(" / ");

  const getVariantError = (variant, index) => {
    const generatedName = buildVariantName(variant);

    const name = String(
      variant.name || generatedName || ""
    ).trim();

    if (!name) {
      return "نام تنوع یا حداقل یکی از گزینه‌ها را وارد کنید.";
    }

    for (const property of variantDefinitions) {
      if (!property.isRequired) continue;

      const value = variant.options?.[property.slug];

      if (
        value === undefined ||
        value === null ||
        value === "" ||
        (Array.isArray(value) && value.length === 0)
      ) {
        return `${property.name} الزامی است.`;
      }
    }

    const duplicate = variants.some((item, i) => {
      if (i === index) return false;

      const itemName =
        item.name || buildVariantName(item);

      return (
        normalizeName(itemName) === normalizeName(name)
      );
    });

    if (duplicate) return "این تنوع تکراری است.";

    if (
      variant.price === "" ||
      variant.price === null ||
      variant.price === undefined
    ) {
      return "قیمت تنوع الزامی است.";
    }

    if (
      !Number.isFinite(Number(variant.price)) ||
      Number(variant.price) < 0
    ) {
      return "قیمت تنوع نامعتبر است.";
    }

    for (const field of [
      "discountPercent",
      "partnerDiscountPercent",
    ]) {
      const value = variant[field];

      if (
        value !== "" &&
        value !== null &&
        value !== undefined &&
        (
          !Number.isFinite(Number(value)) ||
          Number(value) < 0 ||
          Number(value) > 99
        )
      ) {
        return "درصد تخفیف باید بین صفر تا ۹۹ باشد.";
      }
    }

    for (const field of ["partnerPrice", "stock"]) {
      const value = variant[field];

      if (
        value !== "" &&
        value !== null &&
        value !== undefined &&
        (
          !Number.isFinite(Number(value)) ||
          Number(value) < 0
        )
      ) {
        return "قیمت همکار یا موجودی نامعتبر است.";
      }
    }

    return "";
  };

  const renderOptionField = (variant, index, property) => {
    const value = variant.options?.[property.slug];
    const options = normalizeOptions(property.options);

    if (property.valueType === "boolean") {
      return (
        <label className="flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-[#ebe9f3] bg-[#f8f9fb] px-3 text-xs text-[#526582]">
          <input
            type="checkbox"
            checked={Boolean(value)}
            onChange={(event) =>
              updateOption(
                index,
                property.slug,
                event.target.checked
              )
            }
            className="h-4 w-4 accent-[#003CFF]"
          />
          فعال
        </label>
      );
    }

    if (
      property.valueType === "select" &&
      property.isMultiple
    ) {
      const selectedValues = Array.isArray(value)
        ? value
        : [];

      return (
        <div className="flex min-h-10 flex-wrap gap-2 rounded-xl border border-[#ebe9f3] bg-[#f8f9fb] p-2">
          {options.length ? (
            options.map((option) => {
              const selected = selectedValues.includes(
                option.value
              );

              return (
                <label
                  key={option.value}
                  className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-[11px] transition-colors ${
                    selected
                      ? "border-[#b9c9e1] bg-[#e8eef7] text-[#003CFF]"
                      : "border-[#ebe9f3] bg-white text-[#526582]"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={selected}
                    onChange={() =>
                      toggleMultipleOption(
                        index,
                        property.slug,
                        option.value
                      )
                    }
                    className="h-3.5 w-3.5 accent-[#003CFF]"
                  />
                  {option.label}
                </label>
              );
            })
          ) : (
            <span className="p-1 text-[11px] text-[#6a6663]">
              گزینه‌ای تعریف نشده است.
            </span>
          )}
        </div>
      );
    }

    if (property.valueType === "select") {
      return (
        <div className="relative">
          <select
            value={value ?? ""}
            onChange={(event) =>
              updateOption(
                index,
                property.slug,
                event.target.value
              )
            }
            className={`${INPUT} appearance-none pl-9`}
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

          <ChevronDown className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6a6663]" />
        </div>
      );
    }

    return (
      <input
        type={
          property.valueType === "number"
            ? "number"
            : "text"
        }
        value={value ?? ""}
        onChange={(event) =>
          updateOption(
            index,
            property.slug,
            event.target.value
          )
        }
        placeholder={
          property.unit
            ? `مقدار (${property.unit})`
            : "مقدار"
        }
        className={INPUT}
      />
    );
  };

  return (
    <section
      dir="rtl"
      className="overflow-hidden rounded-2xl border border-[#ebe9f3] bg-white"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eceff5] p-4 sm:p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#eceff5] text-[#003CFF]">
            <Layers3 className="h-5 w-5" />
          </div>

          <div>
            <h2 className="text-sm font-bold text-[#141414]">
              تنوع‌های محصول
            </h2>
            <p className="mt-1 text-[11px] text-[#5b6e94]">
              مدیریت مشخصات، قیمت و موجودی هر تنوع
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={addVariant}
          className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#141414] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#003CFF]"
        >
          <Plus className="h-4 w-4" />
          افزودن تنوع
        </button>
      </div>

      <div className="space-y-4 p-4 sm:p-5">
        {variantDefinitions.length === 0 && (
          <div className="flex items-start gap-2 rounded-xl border border-[#ebe9f3] bg-[#f8f9fb] p-3 text-[11px] leading-6 text-[#5b6e94]">
            <AlertCircle className="mt-1 h-4 w-4 shrink-0" />
            برای دسته‌بندی انتخاب‌شده ویژگی تنوع تعریف نشده است.
            همچنان می‌توانید تنوع را به‌صورت دستی ایجاد کنید.
          </div>
        )}

        {variants.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#cbd6e6] bg-[#f8f9fb] px-4 py-10 text-center">
            <Package className="mb-3 h-9 w-9 text-[#a0aabd]" />

            <p className="text-xs font-semibold text-[#526582]">
              هنوز تنوعی ثبت نشده است
            </p>

            <p className="mt-2 text-[11px] text-[#6a6663]">
              برای شروع، روی دکمه افزودن تنوع کلیک کنید.
            </p>
          </div>
        ) : (
          variants.map((variant, index) => {
            const error = getVariantError(variant, index);
            const generatedName = buildVariantName(variant);
            const itemKey =
              variant._tempId || variant._id || index;

            const isCollapsed = Boolean(
              collapsed[itemKey]
            );

            return (
              <div
                key={itemKey}
                className={`overflow-hidden rounded-xl border transition-colors ${
                  variant.isDefault
                    ? "border-[#a9bcda]"
                    : "border-[#ebe9f3]"
                }`}
              >
                {/* Variant header */}
                <div className="flex flex-wrap items-center justify-between gap-3 bg-[#f8f9fb] px-4 py-3">
                  <button
                    type="button"
                    onClick={() =>
                      setCollapsed((previous) => ({
                        ...previous,
                        [itemKey]: !previous[itemKey],
                      }))
                    }
                    className="flex min-w-0 items-center gap-2 text-right"
                  >
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#5b6e94] transition-transform ${
                        isCollapsed ? "rotate-90" : ""
                      }`}
                    />

                    <span className="text-xs font-bold text-[#141414]">
                      تنوع {Number(index + 1).toLocaleString("fa-IR")}
                    </span>

                    <span className="max-w-[180px] truncate text-[11px] text-[#5b6e94]">
                      {variant.name || generatedName || "بدون نام"}
                    </span>
                  </button>

                  <div className="flex items-center gap-2">
                    {variant.isDefault && (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-[#e8eef7] px-2 py-1 text-[10px] font-semibold text-[#003CFF]">
                        <Star className="h-3 w-3" />
                        پیش‌فرض
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => removeVariant(index)}
                      title="حذف تنوع"
                      aria-label={`حذف تنوع ${index + 1}`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#f0d5d8] bg-white text-[#c74755] hover:bg-[#fff1f2]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {!isCollapsed && (
                  <div className="space-y-5 p-4">
                    {variantDefinitions.length > 0 && (
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                        {variantDefinitions.map((property) => (
                          <Field
                            key={property.slug}
                            label={
                              <>
                                {property.name}
                                {property.isRequired && (
                                  <span className="mr-1 text-[#c74755]">
                                    *
                                  </span>
                                )}
                              </>
                            }
                            hint={property.unit || ""}
                          >
                            {renderOptionField(
                              variant,
                              index,
                              property
                            )}
                          </Field>
                        ))}
                      </div>
                    )}

                    <Field
                      label="نام تنوع"
                      hint="در صورت خالی بودن، از مشخصات ساخته می‌شود"
                    >
                      <input
                        value={variant.name || ""}
                        onChange={(event) =>
                          update(
                            index,
                            "name",
                            event.target.value
                          )
                        }
                        placeholder={
                          generatedName ||
                          "مثلاً رنگ مشکی / ظرفیت ۱۲۸ گیگابایت"
                        }
                        className={INPUT}
                      />
                    </Field>

                    <div className="border-t border-[#eceff5]" />

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                      <Field label="کد SKU">
                        <input
                          value={variant.sku || ""}
                          onChange={(event) =>
                            update(index, "sku", event.target.value)
                          }
                          placeholder="SKU"
                          dir="ltr"
                          className={`${INPUT} text-left`}
                        />
                      </Field>

                      <Field label="قیمت مشتری" hint="تومان">
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={variant.price ?? ""}
                          onChange={(event) =>
                            update(index, "price", event.target.value)
                          }
                          placeholder="0"
                          className={INPUT}
                        />
                      </Field>

                      <Field label="تخفیف مشتری" hint="درصد">
                        <input
                          type="number"
                          min="0"
                          max="99"
                          value={variant.discountPercent ?? ""}
                          onChange={(event) =>
                            update(
                              index,
                              "discountPercent",
                              event.target.value
                            )
                          }
                          placeholder="0"
                          className={INPUT}
                        />
                      </Field>

                      <Field label="قیمت همکار" hint="تومان">
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={variant.partnerPrice ?? ""}
                          onChange={(event) =>
                            update(
                              index,
                              "partnerPrice",
                              event.target.value
                            )
                          }
                          placeholder="0"
                          className={INPUT}
                        />
                      </Field>

                      <Field label="تخفیف همکار" hint="درصد">
                        <input
                          type="number"
                          min="0"
                          max="99"
                          value={
                            variant.partnerDiscountPercent ?? ""
                          }
                          onChange={(event) =>
                            update(
                              index,
                              "partnerDiscountPercent",
                              event.target.value
                            )
                          }
                          placeholder="0"
                          className={INPUT}
                        />
                      </Field>

                      <Field label="موجودی" hint="عدد">
                        <input
                          type="number"
                          min="0"
                          value={variant.stock ?? ""}
                          onChange={(event) =>
                            update(
                              index,
                              "stock",
                              event.target.value
                            )
                          }
                          placeholder="0"
                          className={INPUT}
                        />
                      </Field>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#eceff5] pt-4">
                      <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#526582]">
                        <input
                          type="radio"
                          name="defaultVariant"
                          checked={Boolean(variant.isDefault)}
                          onChange={() =>
                            setDefaultVariant(index)
                          }
                          className="h-4 w-4 accent-[#003CFF]"
                        />
                        انتخاب به‌عنوان تنوع پیش‌فرض
                      </label>

                      {error ? (
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#c74755]">
                          <AlertCircle className="h-4 w-4" />
                          {error}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#24734e]">
                          <CheckCircle2 className="h-4 w-4" />
                          اطلاعات معتبر
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}

        {variants.length > 0 && (
          <div className="flex items-center justify-between rounded-xl bg-[#f8f9fb] px-4 py-3 text-[11px] text-[#5b6e94]">
            <span className="inline-flex items-center gap-2">
              <Tag className="h-4 w-4" />
              تعداد تنوع‌های ثبت‌شده
            </span>

            <strong className="text-[#141414]">
              {variants.length.toLocaleString("fa-IR")}
            </strong>
          </div>
        )}
      </div>
    </section>
  );
}
