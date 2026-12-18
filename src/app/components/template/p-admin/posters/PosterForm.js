
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  ImagePlus,
  Link2,
  Loader2,
  Save,
  Settings2,
  ArrowRight,
} from "lucide-react";

import PosterTypeSelect from "./PosterTypeSelect";
import PosterImageUpload from "./PosterImageUpload";
import PosterStatusToggle from "./PosterStatusToggle";

const defaultState = {
  title: "",
  type: "main",
  href: "",
  linkTarget: "_self",
  isActive: true,
  order: 0,
};

const inputClass =
  "h-11 w-full rounded-lg border border-[#d5deed] bg-[#f8f9fb] px-3 " +
  "text-xs text-[#141414] outline-none transition-colors " +
  "placeholder:text-[#a0aabd] hover:border-[#b8c7e0] " +
  "focus-visible:ring-2 focus-visible:ring-[#003cff] focus-visible:ring-offset-2";

function SectionHeading({ icon: Icon, title, description }) {
  return (
    <div className="mb-5 flex items-center gap-3 border-b border-[#eceff5] pb-4">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#eceff5] text-[#003CFF]">
        <Icon className="h-4 w-4" />
      </div>
      <div>
        <h3 className="text-sm font-bold text-[#141414]">{title}</h3>
        <p className="mt-1 text-[11px] text-[#6a6663]">
          {description}
        </p>
      </div>
    </div>
  );
}

export default function PosterForm({
  mode = "create",
  initialData = null,
}) {
  const router = useRouter();

  const [form, setForm] = useState(defaultState);
  const [imageFile, setImageFile] = useState(null);
  const [mobileImageFile, setMobileImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [mobileImagePreview, setMobileImagePreview] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (initialData) {
      setForm({
        title: initialData.title || "",
        type: initialData.type || "main",
        href: initialData.href || "",
        linkTarget: initialData.linkTarget || "_self",
        isActive:
          typeof initialData.isActive === "boolean"
            ? initialData.isActive
            : true,
        order: initialData.order ?? 0,
      });

      setImagePreview(initialData.image || "");
      setMobileImagePreview(initialData.mobileImage || "");
    }
  }, [initialData]);

  useEffect(() => {
    if (!imageFile) return;

    const objectUrl = URL.createObjectURL(imageFile);
    setImagePreview(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
  }, [imageFile]);

  useEffect(() => {
    if (!mobileImageFile) return;

    const objectUrl = URL.createObjectURL(mobileImageFile);
    setMobileImagePreview(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
  }, [mobileImageFile]);

  const changeHandler = (e) => {
    const { name, value, type, checked } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const imageChangeHandler = (e) => {
    setImageFile(e.target.files?.[0] || null);
  };

  const mobileImageChangeHandler = (e) => {
    setMobileImageFile(e.target.files?.[0] || null);
  };

  const validateForm = () => {
    if (!form.type) return "نوع پوستر الزامی است";
    if (mode === "create" && !imageFile)
      return "تصویر اصلی الزامی است";
    return "";
  };

  const submitHandler = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    const validationError = validateForm();

    if (validationError) {
      setError(validationError);
      return;
    }

    try {
      setSubmitting(true);

      const formData = new FormData();
      formData.append("title", form.title);
      formData.append("type", form.type);
      formData.append("href", form.href);
      formData.append("linkTarget", form.linkTarget);
      formData.append("isActive", String(form.isActive));
      formData.append("order", String(form.order));

      if (imageFile) {
        formData.append("image", imageFile);
      }

      if (mobileImageFile) {
        formData.append("mobileImage", mobileImageFile);
      }

      const url =
        mode === "create"
          ? "/api/admin/posters"
          : `/api/admin/posters/${initialData?._id}`;

      const method = mode === "create" ? "POST" : "PATCH";

      const res = await fetch(url, {
        method,
        body: formData,
      });

      const data = await res.json();

      if (!res.ok || !data?.success) {
        throw new Error(
          data?.message || "خطا در ثبت اطلاعات پوستر"
        );
      }

      setSuccess(
        mode === "create"
          ? "پوستر با موفقیت ایجاد شد"
          : "پوستر با موفقیت ویرایش شد"
      );

      if (mode === "create") {
        setForm(defaultState);
        setImageFile(null);
        setMobileImageFile(null);
        setImagePreview("");
        setMobileImagePreview("");
      }

      setTimeout(() => {
        router.push("/p-admin/posters");
        router.refresh();
      }, 700);
    } catch (err) {
      setError(err.message || "خطا در ثبت اطلاعات پوستر");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      dir="rtl"
      onSubmit={submitHandler}
      className="space-y-6 text-[#141414]"
    >
      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-[#e7b7bd] bg-[#fbf0f1] px-4 py-3 text-xs font-medium text-[#a52332]"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-[#b3d7c2] bg-[#edf5f0] px-4 py-3 text-xs font-medium text-[#166044]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {success}
        </div>
      )}

      {/* اطلاعات اصلی */}
      <section>
        <SectionHeading
          icon={Settings2}
          title="اطلاعات پوستر"
          description="مشخصات اصلی و ترتیب نمایش را تعیین کنید"
        />

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div>
            <label className="mb-2 block text-xs font-semibold text-[#4263ce]">
              عنوان پوستر
            </label>
            <input
              type="text"
              name="title"
              value={form.title}
              onChange={changeHandler}
              placeholder="مثلاً پوستر جشنواره"
              className={inputClass}
            />
          </div>

          <PosterTypeSelect
            value={form.type}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                type: e.target.value,
              }))
            }
          />

          <div>
            <label className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[#4263ce]">
              <Link2 className="h-3.5 w-3.5" />
              لینک مقصد
            </label>
            <input
              type="text"
              name="href"
              value={form.href}
              onChange={changeHandler}
              placeholder="/products"
              className={inputClass}
              dir="ltr"
            />
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold text-[#4263ce]">
              نوع باز شدن لینک
            </label>
            <select
              name="linkTarget"
              value={form.linkTarget}
              onChange={changeHandler}
              className={inputClass}
            >
              <option value="_self">همان صفحه</option>
              <option value="_blank">تب جدید</option>
            </select>
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold text-[#4263ce]">
              ترتیب نمایش
            </label>
            <input
              type="number"
              name="order"
              value={form.order}
              onChange={changeHandler}
              className={inputClass}
            />
          </div>

          <div className="flex items-end">
            <div className="w-full">
              <PosterStatusToggle
                checked={form.isActive}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    isActive: e.target.checked,
                  }))
                }
              />
            </div>
          </div>
        </div>
      </section>

      {/* تصاویر */}
      <section>
        <SectionHeading
          icon={ImagePlus}
          title="تصاویر پوستر"
          description="تصاویر مناسب دسکتاپ و موبایل را بارگذاری کنید"
        />

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <PosterImageUpload
            label="تصویر اصلی (دسکتاپ)"
            file={imageFile}
            onChange={imageChangeHandler}
            required={mode === "create"}
            previewUrl={imagePreview}
          />

          <PosterImageUpload
            label="تصویر موبایل"
            file={mobileImageFile}
            onChange={mobileImageChangeHandler}
            previewUrl={mobileImagePreview}
          />
        </div>
      </section>

      {/* عملیات */}
      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#eceff5] pt-5">
        <button
          type="button"
          onClick={() => router.push("/p-admin/posters")}
          className="inline-flex items-center gap-2 rounded-lg border border-[#d5deed] bg-white px-4 py-2.5 text-xs font-semibold text-[#4263ce] transition hover:bg-[#eceff5]"
        >
          <ArrowRight className="h-4 w-4" />
          بازگشت
        </button>

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-2 rounded-lg bg-[#003CFF] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#141414] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#003cff] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          {submitting
            ? "در حال ذخیره..."
            : mode === "create"
              ? "ایجاد پوستر"
              : "ذخیره تغییرات"}
        </button>
      </div>
    </form>
  );
}
