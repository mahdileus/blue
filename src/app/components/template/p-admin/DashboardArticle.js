"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import Swal from "sweetalert";
import dynamic from "next/dynamic";

const CKEditorComponent = dynamic(
  () => import("../../module/ckeditor/CKEditorWrapper"),
  { ssr: false }
);

export default function ArticleForm() {
  const router = useRouter();

  const [form, setForm] = useState({
    title: "",
    slug: "",
    category: "",
    author: "",
    shortDescription: "",
    timeToRead: "",
    tags: "",
    longDescription: "",
    thumbnail: null,
    metaTitle: "",
    metaDescription: "",
    metaKeywords: "",
    canonicalUrl: "",
    seoSchema: "",
    viewCount: "0",
    isPublished: false,
  });

  const [isLoading, setIsLoading] = useState(false);

  const inputClass =
    "w-full rounded-xl border px-3 py-3 outline-none focus:border-primary/70 focus:ring-2 focus:ring-primary/30";

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleImageChange = (e) => {
    setForm((prev) => ({ ...prev, thumbnail: e.target.files[0] }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    const fd = new FormData();

    for (const key in form) {
      if (key === "tags" || key === "metaKeywords") {
        const cleaned = form[key]
          .split(",")
          .map((i) => i.trim())
          .filter((i) => i !== "");
        fd.append(key, JSON.stringify(cleaned));
      } else if (key === "seoSchema") {
        fd.append(
          key,
          JSON.stringify(form[key] ? JSON.parse(form[key]) : {})
        );
      } else if (key === "isPublished") {
        fd.append(key, form[key] ? "true" : "false");
      } else {
        fd.append(key, form[key]);
      }
    }

    const res = await fetch("/api/article", {
      method: "POST",
      body: fd,
    });

    if (res.status === 201) {
      Swal({
        title: "مقاله با موفقیت ایجاد شد",
        icon: "success",
        buttons: "باشه",
      }).then(() => {
        router.refresh();
      });
    } else {
      Swal({
        title: "خطا سمت سرور",
        icon: "error",
        buttons: "فهمیدم",
      });
    }

    setIsLoading(false);
  };

  return (
    <section className="w-full px-4 sm:px-6 lg:px-8">
      <form
        onSubmit={handleSubmit}
        className="mx-auto w-full max-w-3xl space-y-4 rounded-2xl bg-white border  p-6 shadow-2xl"
      >
        <h2 className="text-xl font-semibold text-black">
          افزودن مقاله جدید
        </h2>

        <input
          name="title"
          className={inputClass}
          placeholder="عنوان"
          value={form.title}
          onChange={handleChange}
        />

        <input
          name="slug"
          className={inputClass}
          placeholder="نامک"
          value={form.slug}
          onChange={handleChange}
        />

        <input
          name="author"
          className={inputClass}
          placeholder="نویسنده"
          value={form.author}
          onChange={handleChange}
        />

        <input
          name="category"
          className={inputClass}
          placeholder="دسته‌بندی"
          value={form.category}
          onChange={handleChange}
        />

        <input
          name="shortDescription"
          className={inputClass}
          placeholder="توضیح کوتاه"
          value={form.shortDescription}
          onChange={handleChange}
        />

        <input
          name="timeToRead"
          type="number"
          className={inputClass}
          placeholder="زمان مطالعه"
          value={form.timeToRead}
          onChange={handleChange}
        />

        <input
          name="tags"
          className={inputClass}
          placeholder="تگ‌ها (با , جدا کن)"
          value={form.tags}
          onChange={handleChange}
        />

        <label className="text-sm text-white/70">محتوای مقاله</label>

        <div className="overflow-hidden rounded-xl border border-white/20 bg-white/5">
          <CKEditorComponent
            value={form.longDescription}
            onChange={(data) =>
              setForm((prev) => ({ ...prev, longDescription: data }))
            }
          />
        </div>

        <input
          name="metaTitle"
          className={inputClass}
          placeholder="Meta Title"
          value={form.metaTitle}
          onChange={handleChange}
        />

        <textarea
          name="metaDescription"
          className={inputClass}
          placeholder="Meta Description"
          value={form.metaDescription}
          onChange={handleChange}
        />

        <input
          name="metaKeywords"
          className={inputClass}
          placeholder="Meta Keywords"
          value={form.metaKeywords}
          onChange={handleChange}
        />

        <input
          name="canonicalUrl"
          className={inputClass}
          placeholder="Canonical URL"
          value={form.canonicalUrl}
          onChange={handleChange}
        />

        <textarea
          name="seoSchema"
          className={inputClass}
          placeholder="JSON-LD Schema"
          value={form.seoSchema}
          onChange={handleChange}
        />

        <input
          name="viewCount"
          type="number"
          className={inputClass}
          placeholder="تعداد بازدید"
          value={form.viewCount}
          onChange={handleChange}
        />

        <label className="flex items-center gap-2 text-black">
          <input
            type="checkbox"
            name="isPublished"
            checked={form.isPublished}
            onChange={handleChange}
          />
          انتشار مقاله
        </label>

        <div className="space-y-1">
          <label className="text-sm text-white/70">تصویر مقاله</label>
          <input
            type="file"
            accept="image/*"
            onChange={handleImageChange}
            className="w-full text-black"
          />
        </div>

        <button
          disabled={isLoading}
          className="w-full rounded-xl border border-primary/40 bg-primary/90 py-3 text-white shadow-lg shadow-primary/20 transition hover:opacity-90 disabled:opacity-50"
        >
          {isLoading ? "در حال ارسال..." : "ارسال مقاله"}
        </button>
      </form>
    </section>
  );
}
