
"use client";

import { useEffect, useState } from "react";
import swal from "sweetalert";
import {
  Plus,
  X,
  Save,
  Loader2,
  Settings2,
  ListChecks,
} from "lucide-react";

const defaultFormData = {
  name: "",
  slug: "",
  category: "",
  kind: "attribute",
  valueType: "text",
  isRequired: false,
  isFilterable: false,
  isMultiple: false,
  appliesToChildren: false,
  unit: "",
  options: [],
  sortOrder: 0,
  isActive: true,
};

const inputClass =
  "h-11 w-full rounded-xl border border-[#ebe9f3] bg-[#f8f9fb] px-3 text-xs text-[#141414] outline-none transition-colors placeholder:text-[#a0aabd] focus:border-[#9db2d3] focus:bg-white focus:ring-2 focus:ring-[#e8eef7]";

const labelClass =
  "mb-2 block text-xs font-semibold text-[#4263ce]";

export default function CategoryPropertyForm({
  initialValues,
  onSubmit,
  onCancel,
  isLoading,
}) {
  const [formData, setFormData] = useState(defaultFormData);
  const [categories, setCategories] = useState([]);
  const [optionValue, setOptionValue] = useState("");

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    if (initialValues) {
      setFormData({
        ...defaultFormData,
        ...initialValues,
        category:
          typeof initialValues.category === "object"
            ? initialValues.category?._id || ""
            : initialValues.category || "",
        options: Array.isArray(initialValues.options)
          ? initialValues.options
          : [],
      });
    } else {
      setFormData({ ...defaultFormData });
    }

    setOptionValue("");
  }, [initialValues]);

  const fetchCategories = async () => {
    try {
      const res = await fetch("/api/admin/categories");
      const data = await res.json();

      if (!res.ok) {
        throw new Error(
          data?.message || "خطا در دریافت دسته‌بندی‌ها"
        );
      }

      setCategories(
        Array.isArray(data)
          ? data
          : data?.data || data?.items || []
      );
    } catch (error) {
      console.error("fetchCategories error:", error);

      swal({
        title: "خطا",
        text: error.message || "دریافت دسته‌بندی‌ها با مشکل مواجه شد",
        icon: "error",
        button: "باشه",
      });
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setFormData((prev) => {
      const nextValue = type === "checkbox" ? checked : value;
      const next = { ...prev, [name]: nextValue };

      if (name === "kind" && value === "variant") {
        next.isFilterable = false;

        if (next.valueType === "boolean") {
          next.valueType = "text";
        }
      }

      if (name === "valueType" && value !== "select") {
        next.options = [];
        next.isMultiple = false;
      }

      return next;
    });
  };

  const addOption = () => {
    const value = optionValue.trim();

    if (!value) return;

    if (formData.options.includes(value)) {
      swal({
        title: "گزینه تکراری",
        text: "این گزینه قبلاً اضافه شده است.",
        icon: "warning",
        button: "باشه",
      });
      return;
    }

    setFormData((prev) => ({
      ...prev,
      options: [...prev.options, value],
    }));

    setOptionValue("");
  };

  const removeOption = (index) => {
    setFormData((prev) => ({
      ...prev,
      options: prev.options.filter(
        (_, itemIndex) => itemIndex !== index
      ),
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (
      !formData.name.trim() ||
      !formData.slug.trim() ||
      !formData.category
    ) {
      swal({
        title: "خطا",
        text: "نام ویژگی، نامک و دسته‌بندی الزامی هستند",
        icon: "error",
        button: "باشه",
      });
      return;
    }

    onSubmit(formData);
  };

  return (
    <form
      dir="rtl"
      onSubmit={handleSubmit}
      className="space-y-5"
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label htmlFor="property-name" className={labelClass}>
            نام ویژگی <span className="text-red-500">*</span>
          </label>

          <input
            id="property-name"
            name="name"
            value={formData.name}
            onChange={handleChange}
            required
            placeholder="مثال: رنگ"
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="property-slug" className={labelClass}>
            نامک (Slug) <span className="text-red-500">*</span>
          </label>

          <input
            id="property-slug"
            dir="ltr"
            name="slug"
            value={formData.slug}
            onChange={handleChange}
            required
            placeholder="color"
            className={`${inputClass} text-left`}
          />
        </div>

        <div className="md:col-span-2">
          <label htmlFor="property-category" className={labelClass}>
            دسته‌بندی <span className="text-red-500">*</span>
          </label>

          <select
            id="property-category"
            name="category"
            value={formData.category}
            onChange={handleChange}
            required
            className={inputClass}
          >
            <option value="">انتخاب دسته‌بندی</option>

            {categories.map((category) => (
              <option
                key={category._id}
                value={category._id}
              >
                {category.title || category.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="property-kind" className={labelClass}>
            کاربرد ویژگی
          </label>

          <select
            id="property-kind"
            name="kind"
            value={formData.kind}
            onChange={handleChange}
            className={inputClass}
          >
            <option value="attribute">ویژگی محصول</option>
            <option value="variant">ویژگی تنوع</option>
          </select>
        </div>

        <div>
          <label htmlFor="property-value-type" className={labelClass}>
            نوع مقدار
          </label>

          <select
            id="property-value-type"
            name="valueType"
            value={formData.valueType}
            onChange={handleChange}
            className={inputClass}
          >
            <option value="text">متنی</option>
            <option value="number">عددی</option>
            <option value="select">انتخابی</option>

            {formData.kind !== "variant" && (
              <option value="boolean">بله / خیر</option>
            )}
          </select>
        </div>

        <div>
          <label htmlFor="property-unit" className={labelClass}>
            واحد اندازه‌گیری
          </label>

          <input
            id="property-unit"
            name="unit"
            value={formData.unit}
            onChange={handleChange}
            placeholder="مثال: سانتی‌متر، کیلوگرم"
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="property-sort" className={labelClass}>
            ترتیب نمایش
          </label>

          <input
            id="property-sort"
            type="number"
            name="sortOrder"
            value={formData.sortOrder}
            onChange={handleChange}
            className={inputClass}
          />
        </div>
      </div>

      {formData.valueType === "select" && (
        <div className="rounded-xl border border-[#ebe9f3] bg-[#f8f9fb] p-4">
          <div className="mb-3 flex items-center gap-2">
            <ListChecks className="h-4 w-4 text-[#003CFF]" />

            <h3 className="text-xs font-bold text-[#141414]">
              گزینه‌های قابل انتخاب
            </h3>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              value={optionValue}
              onChange={(e) => setOptionValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addOption();
                }
              }}
              placeholder="مثال: قرمز"
              className={`${inputClass} flex-1 bg-white`}
            />

            <button
              type="button"
              onClick={addOption}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#141414] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#003CFF]"
            >
              <Plus className="h-4 w-4" />
              افزودن
            </button>
          </div>

          {formData.options.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {formData.options.map((option, index) => (
                <button
                  key={`${option}-${index}`}
                  type="button"
                  onClick={() => removeOption(index)}
                  title="حذف گزینه"
                  className="inline-flex items-center gap-2 rounded-lg border border-[#ebe9f3] bg-white px-3 py-2 text-[11px] font-medium text-[#4263ce] transition-colors hover:border-[#f0d5d8] hover:bg-[#fff1f2] hover:text-[#c74755]"
                >
                  {option}
                  <X className="h-3.5 w-3.5" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="rounded-xl border border-[#ebe9f3] p-4">
        <div className="mb-4 flex items-center gap-2">
          <Settings2 className="h-4 w-4 text-[#003CFF]" />

          <h3 className="text-xs font-bold text-[#141414]">
            تنظیمات ویژگی
          </h3>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <SettingCheckbox
            name="isRequired"
            checked={formData.isRequired}
            onChange={handleChange}
            label="اجباری باشد"
            description="تکمیل این ویژگی الزامی است."
          />

          {formData.kind !== "variant" && (
            <SettingCheckbox
              name="isFilterable"
              checked={formData.isFilterable}
              onChange={handleChange}
              label="قابل فیلتر باشد"
              description="در فیلتر محصولات قابل استفاده باشد."
            />
          )}

          {formData.valueType === "select" && (
            <SettingCheckbox
              name="isMultiple"
              checked={formData.isMultiple}
              onChange={handleChange}
              label="چند انتخابی باشد"
              description="امکان انتخاب چند گزینه وجود داشته باشد."
            />
          )}

          <SettingCheckbox
            name="appliesToChildren"
            checked={formData.appliesToChildren}
            onChange={handleChange}
            label="اعمال به زیردسته‌ها"
            description="برای دسته‌بندی‌های زیرمجموعه نیز اعمال شود."
          />

          <SettingCheckbox
            name="isActive"
            checked={formData.isActive}
            onChange={handleChange}
            label="ویژگی فعال باشد"
            description="این ویژگی در سیستم قابل استفاده باشد."
          />
        </div>
      </div>

      <div className="flex flex-col-reverse gap-2 border-t border-[#eceff5] pt-4 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={onCancel}
          disabled={isLoading}
          className="h-11 rounded-xl border border-[#ebe9f3] bg-white px-6 text-xs font-semibold text-[#526582] transition-colors hover:bg-[#f8f9fb] disabled:opacity-50"
        >
          انصراف
        </button>

        <button
          type="submit"
          disabled={isLoading}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#141414] px-6 text-xs font-semibold text-white transition-colors hover:bg-[#003CFF] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}

          {isLoading
            ? "در حال ذخیره..."
            : initialValues
              ? "ذخیره ویرایش"
              : "ایجاد ویژگی"}
        </button>
      </div>
    </form>
  );
}

function SettingCheckbox({
  name,
  checked,
  onChange,
  label,
  description,
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#eceff5] bg-[#fbfcfe] p-3 transition-colors hover:border-[#c5d3e8]">
      <input
        type="checkbox"
        name={name}
        checked={Boolean(checked)}
        onChange={onChange}
        className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-[#003CFF]"
      />

      <span className="min-w-0">
        <span className="block text-xs font-semibold text-[#4263ce]">
          {label}
        </span>

        <span className="mt-1 block text-[10px] leading-5 text-[#6a6663]">
          {description}
        </span>
      </span>
    </label>
  );
}
