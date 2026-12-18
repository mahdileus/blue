
"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef } from "react";
import {
  Package,
  Link2,
  AlignLeft,
  FileText,
  FolderTree,
  Factory,
  Eye,
  Tags,
  BadgeCheck,
  ChevronDown,
  Info,
} from "lucide-react";

const CKEditor = dynamic(
  () => import("@/app/components/module/ckeditor/CKEditorWrapper"),
  { ssr: false }
);

const slugify = (text = "") =>
  String(text)
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^\u0600-\u06FFa-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

function getId(value) {
  if (!value) return "";
  return String(value?._id || value);
}

function getCategoryChain(categoryId, categories) {
  if (!categoryId) return [];

  const byId = new Map(
    categories.map((item) => [getId(item._id), item])
  );

  const ids = [];
  const visited = new Set();

  let currentId = getId(categoryId);

  while (currentId && !visited.has(currentId)) {
    visited.add(currentId);

    const category = byId.get(currentId);
    if (!category) break;

    ids.push(currentId);
    currentId = getId(category.parent);
  }

  return ids;
}

const INPUT_CLASS =
  "h-11 w-full min-w-0 rounded-xl border border-[#ebe9f3] " +
  "bg-[#f8f9fb] px-3.5 text-sm text-[#141414] " +
  "outline-none transition-colors " +
  "placeholder:text-[#a0aabd] " +
  "focus:border-[#003cff] focus:bg-white " +
  "focus:ring-2 focus:ring-[#003cff]/10 " +
  "disabled:cursor-not-allowed disabled:bg-[#f1f3f7] " +
  "disabled:text-[#9aa5b7]";

function Field({
  label,
  icon: Icon,
  required = false,
  hint,
  children,
}) {
  return (
    <div className="min-w-0 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="flex items-center gap-1.5 text-xs font-semibold text-[#4263ce]">
          {Icon && (
            <Icon className="h-3.5 w-3.5 text-[#8495b3]" />
          )}

          {label}

          {required && (
            <span className="text-[#d05b61]">*</span>
          )}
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

function SelectInput({
  name,
  value,
  onChange,
  disabled = false,
  children,
}) {
  return (
    <div className="relative">
      <select
        name={name}
        value={value}
        onChange={onChange}
        disabled={disabled}
        className={`${INPUT_CLASS} appearance-none pl-10`}
      >
        {children}
      </select>

      <ChevronDown className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6a6663]" />
    </div>
  );
}

export default function ProductBasicInfo({
  form,
  setForm,
  categories = [],
  manufacturers = [],
}) {
  const manuallyEditedSlug = useRef(false);

  const availableManufacturers = useMemo(() => {
    if (!form.category) return manufacturers || [];

    const categoryChain = getCategoryChain(
      form.category,
      categories
    );

    return (manufacturers || []).filter((manufacturer) => {
      const manufacturerCategories =
        manufacturer.categories ||
        manufacturer.category ||
        [];

      const normalizedCategories = Array.isArray(
        manufacturerCategories
      )
        ? manufacturerCategories.map(getId)
        : manufacturerCategories
          ? [getId(manufacturerCategories)]
          : [];

      if (normalizedCategories.length === 0) {
        return true;
      }

      return normalizedCategories.some((categoryId) =>
        categoryChain.includes(categoryId)
      );
    });
  }, [form.category, manufacturers, categories]);

  useEffect(() => {
    if (!form.manufacturer) return;

    const exists = availableManufacturers.some(
      (item) =>
        getId(item._id) === getId(form.manufacturer)
    );

    if (!exists) {
      setForm((previous) => {
        if (!previous.manufacturer) return previous;

        return {
          ...previous,
          manufacturer: "",
        };
      });
    }
  }, [
    form.manufacturer,
    availableManufacturers,
    setForm,
  ]);

  const change = (event) => {
    const { name, value } = event.target;

    if (name === "title") {
      setForm((previous) => {
        const previousAutoSlug = slugify(
          previous.title || ""
        );

        const shouldUpdateSlug =
          !manuallyEditedSlug.current &&
          (
            !previous.slug ||
            previous.slug === previousAutoSlug
          );

        return {
          ...previous,
          title: value,
          slug: shouldUpdateSlug
            ? slugify(value)
            : previous.slug,
        };
      });

      return;
    }

    if (name === "slug") {
      manuallyEditedSlug.current = true;

      setForm((previous) => ({
        ...previous,
        slug: value,
      }));

      return;
    }

    if (name === "category") {
      setForm((previous) => ({
        ...previous,
        category: value,
        manufacturer: "",
      }));

      return;
    }

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  return (
    <section
      dir="rtl"
      className="min-w-0 overflow-hidden rounded-2xl border border-[#ebe9f3] bg-white"
    >
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-[#eceff5] px-4 py-4 sm:px-5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eceff5] text-[#003CFF]">
          <Package className="h-5 w-5" />
        </div>

        <div className="min-w-0">
          <h2 className="text-sm font-bold text-[#141414]">
            اطلاعات اصلی محصول
          </h2>

          <p className="mt-1 text-[11px] text-[#5b6e94]">
            عنوان، توضیحات، دسته‌بندی و اطلاعات انتشار محصول
          </p>
        </div>
      </div>

      {/* Body */}
      <div className="space-y-6 p-4 sm:p-5">
        {/* Product identity */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Field
            label="عنوان محصول"
            icon={Package}
            required
          >
            <input
              name="title"
              value={form.title || ""}
              onChange={change}
              placeholder="مثلاً کارت حافظه سن دیسک ۱۲۸ گیگابایت"
              className={INPUT_CLASS}
            />
          </Field>

          <Field
            label="اسلاگ (آدرس محصول)"
            icon={Link2}
            hint="آدرس مناسب برای سئو"
          >
            <input
              name="slug"
              value={form.slug || ""}
              onChange={change}
              placeholder="sandisk-memory-card-128gb"
              dir="ltr"
              spellCheck={false}
              className={`${INPUT_CLASS} text-left font-mono text-xs`}
            />
          </Field>
        </div>

        {/* Short description */}
        <Field
          label="توضیح کوتاه"
          icon={AlignLeft}
          hint="برای معرفی خلاصه محصول"
        >
          <textarea
            name="shortDescription"
            value={form.shortDescription || ""}
            onChange={change}
            rows={3}
            placeholder="توضیح کوتاه و کاربردی درباره محصول بنویسید..."
            className={`${INPUT_CLASS} h-auto min-h-24 resize-y py-3 leading-7`}
          />
        </Field>

        {/* Long description */}
        <Field
          label="توضیحات کامل محصول"
          icon={FileText}
          hint="ویرایشگر متن"
        >
          <div className="min-w-0 overflow-hidden rounded-xl border border-[#ebe9f3] bg-white">
            <CKEditor
              value={form.longDescription || ""}
              onChange={(data) =>
                setForm((previous) => ({
                  ...previous,
                  longDescription: data,
                }))
              }
            />
          </div>
        </Field>

        <div className="border-t border-[#eceff5]" />

        {/* Classification */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Field
            label="دسته‌بندی محصول"
            icon={FolderTree}
            required
          >
            <SelectInput
              name="category"
              value={form.category || ""}
              onChange={change}
            >
              <option value="">انتخاب دسته‌بندی</option>

              {categories.map((category) => (
                <option
                  key={getId(category._id)}
                  value={getId(category._id)}
                >
                  {category.parent?.title
                    ? `${category.parent.title} / ${category.title}`
                    : category.title}
                </option>
              ))}
            </SelectInput>
          </Field>

          <Field
            label="شرکت سازنده"
            icon={Factory}
          >
            <SelectInput
              name="manufacturer"
              value={form.manufacturer || ""}
              onChange={change}
              disabled={!form.category}
            >
              <option value="">
                {!form.category
                  ? "ابتدا دسته‌بندی را انتخاب کنید"
                  : "انتخاب شرکت سازنده"}
              </option>

              {availableManufacturers.map((manufacturer) => (
                <option
                  key={getId(manufacturer._id)}
                  value={getId(manufacturer._id)}
                >
                  {manufacturer.title}
                </option>
              ))}
            </SelectInput>

            {form.category &&
              availableManufacturers.length === 0 && (
                <p className="mt-2 text-[11px] text-[#a97943]">
                  برای این دسته‌بندی شرکت سازنده‌ای وجود ندارد.
                </p>
              )}
          </Field>
        </div>

        {/* Publishing */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Field
            label="وضعیت انتشار"
            icon={Eye}
          >
            <SelectInput
              name="publishStatus"
              value={form.publishStatus || "draft"}
              onChange={change}
            >
              <option value="draft">پیش‌نویس</option>
              <option value="published">منتشر شده</option>
              <option value="archived">آرشیو شده</option>
            </SelectInput>
          </Field>

          <Field
            label="نشان محصول (Badge)"
            icon={BadgeCheck}
          >
            <SelectInput
              name="badge"
              value={form.badge || ""}
              onChange={change}
            >
              <option value="">بدون نشان</option>
              <option value="new">جدید</option>
              <option value="sale">تخفیف‌دار</option>
              <option value="hot">پرفروش</option>
            </SelectInput>
          </Field>
        </div>

        {/* Tags */}
        <Field
          label="برچسب‌های محصول"
          icon={Tags}
          hint="با کاما جدا کنید"
        >
          <input
            name="tags"
            value={form.tags || ""}
            onChange={change}
            placeholder="کارت حافظه, سن دیسک, حافظه جانبی"
            className={INPUT_CLASS}
          />
        </Field>

        {/* Info */}
        <div className="flex items-start gap-2.5 rounded-xl border border-[#ebe9f3] bg-[#f8f9fb] p-3">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#5b6e94]" />

          <p className="text-[11px] leading-6 text-[#5b6e94]">
            برای نمایش بهتر محصول در موتورهای جستجو، عنوان
            واضح، اسلاگ مناسب و توضیحات اختصاصی وارد کنید.
            دسته‌بندی و شرکت سازنده نیز به سازمان‌دهی محصولات
            فروشگاه کمک می‌کنند.
          </p>
        </div>
      </div>
    </section>
  );
}
