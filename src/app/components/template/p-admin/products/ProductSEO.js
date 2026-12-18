
"use client";

import {
  SearchCheck,
  Globe2,
  FileText,
  Link2,
  Tags,
  Bot,
  ChevronDown,
  Info,
} from "lucide-react";

const INPUT_CLASS =
  "w-full min-w-0 rounded-xl border border-[#ebe9f3] " +
  "bg-[#f8f9fb] px-3.5 py-3 text-xs text-[#141414] " +
  "outline-none transition-colors " +
  "placeholder:text-[#a0aabd] " +
  "focus:border-[#003CFF] focus:bg-white " +
  "focus:ring-2 focus:ring-[#003CFF]/10";

function Field({
  label,
  icon: Icon,
  hint,
  children,
}) {
  return (
    <div className="min-w-0 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4263ce]">
          <Icon className="h-3.5 w-3.5 text-[#8495b3]" />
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

function CharacterCounter({
  value,
  recommended,
}) {
  const length = value?.length || 0;
  const exceeded = length > recommended;

  const percentage = Math.min(
    (length / recommended) * 100,
    100
  );

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-[10px]">
        <span className="text-[#6a6663]">
          تعداد کاراکترها
        </span>

        <span
          className={
            exceeded
              ? "font-semibold text-[#c74755]"
              : "font-medium text-[#5b6e94]"
          }
        >
          {length.toLocaleString("fa-IR")}
          {" / "}
          {recommended.toLocaleString("fa-IR")}
        </span>
      </div>

      <div className="h-1.5 overflow-hidden rounded-full bg-[#eceff5]">
        <div
          className={`h-full rounded-full transition-all ${
            exceeded
              ? "bg-[#c74755]"
              : "bg-[#003CFF]"
          }`}
          style={{ width: `${percentage}%` }}
        />
      </div>

      {exceeded && (
        <p className="text-[10px] text-[#c74755]">
          متن از طول پیشنهادی بیشتر است.
        </p>
      )}
    </div>
  );
}

export default function ProductSEO({
  form,
  setForm,
}) {
  const change = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const previewTitle =
    form.seoTitle ||
    form.title ||
    "عنوان محصول در نتایج جستجو";

  const previewDescription =
    form.seoDescription ||
    form.shortDescription ||
    "توضیحات متای محصول در این قسمت نمایش داده می‌شود.";

  const previewUrl = form.slug
    ? `example.com/products/${form.slug}`
    : "example.com/products/product-slug";

  return (
    <section
      dir="rtl"
      className="min-w-0 overflow-hidden rounded-2xl border border-[#ebe9f3] bg-white"
    >
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-[#eceff5] px-4 py-4 sm:px-5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eceff5] text-[#003CFF]">
          <SearchCheck className="h-5 w-5" />
        </div>

        <div>
          <h2 className="text-sm font-bold text-[#141414]">
            تنظیمات سئو محصول
          </h2>

          <p className="mt-1 text-[11px] text-[#5b6e94]">
            مدیریت متادیتا و پیش‌نمایش نتایج جستجو
          </p>
        </div>
      </div>

      <div className="space-y-6 p-4 sm:p-5">
        {/* Search preview */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Globe2 className="h-4 w-4 text-[#5b6e94]" />

            <h3 className="text-xs font-semibold text-[#4263ce]">
              پیش‌نمایش نتیجه جستجو
            </h3>
          </div>

          <div className="min-w-0 rounded-xl border border-[#ebe9f3] bg-[#f8f9fb] p-4 sm:p-5">
            <div className="max-w-[650px] space-y-2">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-full border border-[#ebe9f3] bg-white text-[#003CFF]">
                  <Globe2 className="h-4 w-4" />
                </div>

                <div className="min-w-0">
                  <p className="text-xs font-medium text-[#4263ce]">
                    فروشگاه اینترنتی
                  </p>

                  <p
                    dir="ltr"
                    className="truncate text-right text-[10px] text-[#5b6e94]"
                  >
                    {previewUrl}
                  </p>
                </div>
              </div>

              <p className="line-clamp-2 cursor-default text-base font-medium leading-7 text-[#1a0dab]">
                {previewTitle}
              </p>

              <p className="line-clamp-3 text-xs leading-6 text-[#526582]">
                {previewDescription}
              </p>
            </div>
          </div>
        </div>

        <div className="border-t border-[#eceff5]" />

        {/* Meta title */}
        <Field
          label="عنوان متا (Meta Title)"
          icon={FileText}
          hint="طول پیشنهادی: حدود ۶۰ کاراکتر"
        >
          <input
            name="seoTitle"
            value={form.seoTitle || ""}
            onChange={change}
            placeholder="عنوان مناسب برای نمایش در گوگل"
            className={`${INPUT_CLASS} h-11 py-2`}
          />

          <CharacterCounter
            value={form.seoTitle || ""}
            recommended={60}
          />
        </Field>

        {/* Meta description */}
        <Field
          label="توضیحات متا (Meta Description)"
          icon={FileText}
          hint="طول پیشنهادی: حدود ۱۶۰ کاراکتر"
        >
          <textarea
            name="seoDescription"
            value={form.seoDescription || ""}
            onChange={change}
            rows={4}
            placeholder="توضیحی جذاب درباره محصول برای نتایج جستجو بنویسید..."
            className={`${INPUT_CLASS} min-h-28 resize-y leading-7`}
          />

          <CharacterCounter
            value={form.seoDescription || ""}
            recommended={160}
          />
        </Field>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Keywords */}
          <Field
            label="کلمات کلیدی متا"
            icon={Tags}
            hint="با کاما جدا کنید"
          >
            <input
              name="seoKeywords"
              value={form.seoKeywords || ""}
              onChange={change}
              placeholder="کارت حافظه, خرید مموری کارت"
              className={`${INPUT_CLASS} h-11 py-2`}
            />
          </Field>

          {/* Robots */}
          <Field
            label="دستور ربات‌های جستجو"
            icon={Bot}
          >
            <div className="relative">
              <select
                name="robots"
                value={form.robots || "index,follow"}
                onChange={change}
                className={`${INPUT_CLASS} h-11 appearance-none py-2 pl-10`}
              >
                <option value="index,follow">
                  index, follow
                </option>

                <option value="noindex,follow">
                  noindex, follow
                </option>

                <option value="noindex,nofollow">
                  noindex, nofollow
                </option>
              </select>

              <ChevronDown className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6a6663]" />
            </div>
          </Field>
        </div>

        {/* Canonical */}
        <Field
          label="آدرس کنونیکال (Canonical URL)"
          icon={Link2}
          hint="آدرس اصلی و ترجیحی محصول"
        >
          <input
            name="canonical"
            type="url"
            value={form.canonical || ""}
            onChange={change}
            placeholder="https://example.com/products/product-slug"
            dir="ltr"
            className={`${INPUT_CLASS} h-11 py-2 text-left`}
          />
        </Field>

        {/* Help */}
        <div className="flex items-start gap-2.5 rounded-xl border border-[#ebe9f3] bg-[#f8f9fb] p-3">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#5b6e94]" />

          <p className="text-[11px] leading-6 text-[#5b6e94]">
            طول عنوان و توضیحات متا صرفاً راهنمای تقریبی است؛
            گوگل نمایش نتایج را بر اساس عرض متن و شرایط جستجو
            تعیین می‌کند. همچنین کلمات کلیدی متا در رتبه‌بندی
            گوگل کاربرد مستقیمی ندارند.
          </p>
        </div>
      </div>
    </section>
  );
}
