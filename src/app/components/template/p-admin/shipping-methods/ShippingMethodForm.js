
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Truck,
  Wallet,
  Clock3,
  Settings2,
  Save,
  Loader2,
  ArrowRight,
  FileText,
} from "lucide-react";
import swal from "sweetalert";

const inputClass =
  "h-11 w-full rounded-lg border border-[#d5deed] bg-[#f8f9fb] px-3 " +
  "text-xs text-[#141414] outline-none transition-colors " +
  "placeholder:text-[#a0aabd] hover:border-[#b8c7e0] " +
  "focus-visible:ring-2 focus-visible:ring-[#003cff] focus-visible:ring-offset-2";

const labelClass =
  "mb-2 block text-xs font-semibold text-[#4263ce]";

function SectionHeading({ icon: Icon, title, description }) {
  return (
    <div className="mb-5 flex items-center gap-3 border-b border-[#eceff5] pb-4">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#eceff5] text-[#003CFF]">
        <Icon className="h-4 w-4" />
      </div>
      <div>
        <h3 className="text-sm font-bold text-[#141414]">
          {title}
        </h3>
        <p className="mt-1 text-[11px] text-[#6a6663]">
          {description}
        </p>
      </div>
    </div>
  );
}

export default function ShippingMethodForm({ method = null }) {
  const router = useRouter();
  const isEdit = Boolean(method?._id);

  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    name: method?.name || "",
    description: method?.description || "",
    price: method?.price ?? "",
    freeShippingThreshold: method?.freeShippingThreshold ?? 0,
    estimatedMin: method?.estimatedDays?.min ?? 1,
    estimatedMax: method?.estimatedDays?.max ?? 3,
    isActive: method?.isActive ?? true,
    icon: method?.icon || "truck",
    sortOrder: method?.sortOrder ?? 0,
  });

  const onChange = (e) => {
    const { name, value, type, checked } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const submitHandler = async (e) => {
    e.preventDefault();

    if (loading) return;

    setLoading(true);

    try {
      const res = await fetch(
        isEdit
          ? `/api/admin/shipping-methods/${method._id}`
          : "/api/admin/shipping-methods",
        {
          method: isEdit ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: form.name,
            description: form.description,
            price: Number(form.price),
            freeShippingThreshold: Number(form.freeShippingThreshold),
            estimatedDays: {
              min: Number(form.estimatedMin),
              max: Number(form.estimatedMax),
            },
            isActive: form.isActive,
            icon: form.icon,
            sortOrder: Number(form.sortOrder),
          }),
        }
      );

      const result = await res.json();

      if (!res.ok) {
        throw new Error(result?.message || "خطا در ذخیره روش ارسال");
      }

      await swal({
        title: "موفق",
        text: isEdit
          ? "روش ارسال با موفقیت ویرایش شد"
          : "روش ارسال با موفقیت ایجاد شد",
        icon: "success",
        button: "باشه",
      });

      router.push("/p-admin/shipping-methods");
      router.refresh();
    } catch (error) {
      console.error("ShippingMethodForm submit error:", error);

      swal({
        title: "خطا",
        text: error.message || "مشکلی رخ داده است",
        icon: "error",
        button: "متوجه شدم",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <form
      dir="rtl"
      onSubmit={submitHandler}
      className="space-y-7 rounded-2xl border border-[#ebe9f3] bg-white p-4 text-[#141414] md:p-6"
    >
      {/* اطلاعات اصلی */}
      <section>
        <SectionHeading
          icon={Truck}
          title="اطلاعات روش ارسال"
          description="نام، آیکون و ترتیب نمایش روش ارسال را مشخص کنید"
        />

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div>
            <label className={labelClass}>
              نام روش ارسال
            </label>
            <input
              type="text"
              name="name"
              value={form.name}
              onChange={onChange}
              className={inputClass}
              placeholder="مثلاً پست پیشتاز"
            />
          </div>

          <div>
            <label className={labelClass}>
              آیکون روش ارسال
            </label>
            <input
              type="text"
              name="icon"
              value={form.icon}
              onChange={onChange}
              className={inputClass}
              placeholder="مثلاً truck"
              dir="ltr"
            />
          </div>

          <div>
            <label className={labelClass}>
              ترتیب نمایش
            </label>
            <input
              type="number"
              name="sortOrder"
              value={form.sortOrder}
              onChange={onChange}
              className={inputClass}
              placeholder="0"
            />
          </div>

          <div className="flex items-end">
            <label className="flex w-full cursor-pointer items-center justify-between gap-4 rounded-xl border border-[#ebe9f3] bg-[#f8f9fb] px-4 py-3">
              <div>
                <p className="text-xs font-semibold text-[#141414]">
                  وضعیت روش ارسال
                </p>
                <p className="mt-1 text-[11px] text-[#5b6e94]">
                  {form.isActive
                    ? "روش ارسال فعال است"
                    : "روش ارسال غیرفعال است"}
                </p>
              </div>

              <span className="relative inline-flex shrink-0 items-center">
                <input
                  type="checkbox"
                  name="isActive"
                  checked={form.isActive}
                  onChange={onChange}
                  aria-label="فعال بودن روش ارسال"
                  className="peer sr-only"
                />
                <span className="h-6 w-11 rounded-full bg-[#cbd6e6] transition-colors peer-checked:bg-[#003CFF] peer-focus-visible:ring-2 peer-focus-visible:ring-[#003cff] peer-focus-visible:ring-offset-2" />
                <span className="absolute right-1 h-4 w-4 rounded-full bg-white shadow-sm transition-transform peer-checked:-translate-x-5" />
              </span>
            </label>
          </div>
        </div>
      </section>

      {/* هزینه‌ها */}
      <section>
        <SectionHeading
          icon={Wallet}
          title="هزینه‌های ارسال"
          description="مبلغ ارسال و حداقل سفارش برای ارسال رایگان"
        />

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div>
            <label className={labelClass}>
              هزینه ارسال (تومان)
            </label>
            <input
              type="number"
              name="price"
              value={form.price}
              onChange={onChange}
              className={inputClass}
              placeholder="مثلاً 120000"
            />
          </div>

          <div>
            <label className={labelClass}>
              حداقل مبلغ سفارش برای ارسال رایگان (تومان)
            </label>
            <input
              type="number"
              name="freeShippingThreshold"
              value={form.freeShippingThreshold}
              onChange={onChange}
              className={inputClass}
              placeholder="مثلاً 5000000"
            />
            <p className="mt-2 text-[11px] text-[#6a6663]">
              مقدار صفر یعنی ارسال رایگان برای این روش غیرفعال است.
            </p>
          </div>
        </div>
      </section>

      {/* زمان تحویل */}
      <section>
        <SectionHeading
          icon={Clock3}
          title="زمان تحویل"
          description="بازه تقریبی تحویل سفارش را بر حسب روز مشخص کنید"
        />

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div>
            <label className={labelClass}>
              حداقل روز ارسال
            </label>
            <input
              type="number"
              name="estimatedMin"
              value={form.estimatedMin}
              onChange={onChange}
              className={inputClass}
              placeholder="1"
            />
          </div>

          <div>
            <label className={labelClass}>
              حداکثر روز ارسال
            </label>
            <input
              type="number"
              name="estimatedMax"
              value={form.estimatedMax}
              onChange={onChange}
              className={inputClass}
              placeholder="3"
            />
          </div>
        </div>
      </section>

      {/* توضیحات */}
      <section>
        <SectionHeading
          icon={FileText}
          title="توضیحات"
          description="اطلاعات تکمیلی درباره این روش ارسال"
        />

        <textarea
          name="description"
          value={form.description}
          onChange={onChange}
          className="min-h-[120px] w-full resize-y rounded-lg border border-[#d5deed] bg-[#f8f9fb] px-3 py-3 text-xs leading-6 text-[#141414] outline-none transition-colors placeholder:text-[#a0aabd] hover:border-[#b8c7e0] focus-visible:ring-2 focus-visible:ring-[#003cff] focus-visible:ring-offset-2"
          placeholder="توضیحات روش ارسال..."
        />
      </section>

      {/* عملیات */}
      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#eceff5] pt-5">
        <button
          type="button"
          onClick={() => router.push("/p-admin/shipping-methods")}
          className="inline-flex items-center gap-2 rounded-lg border border-[#d5deed] bg-white px-4 py-2.5 text-xs font-semibold text-[#4263ce] transition hover:bg-[#eceff5]"
        >
          <ArrowRight className="h-4 w-4" />
          بازگشت
        </button>

        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg bg-[#003CFF] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#141414] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#003cff] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}

          {loading
            ? "در حال ذخیره..."
            : isEdit
              ? "ویرایش روش ارسال"
              : "ایجاد روش ارسال"}
        </button>
      </div>
    </form>
  );
}
