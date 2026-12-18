
"use client";

import { useEffect, useState } from "react";
import swal from "sweetalert";
import CategoriesBox from "./CategoriesBox";

import {
  FolderTree,
  Plus,
  Search,
  X,
  ImagePlus,
  Save,
  Loader2,
  FolderOpen,
} from "lucide-react";

const initialForm = {
  title: "",
  slug: "",
  mainCategory: "onlineshop",
  parent: "",
  thumbnail: null,
  thumbnailPreview: null,
};

const inputClass =
  "h-11 w-full rounded-xl border border-[#ebe9f3] bg-[#f8f9fb] px-3 text-xs text-[#141414] outline-none transition-colors focus:border-[#9db2d3] focus:bg-white focus:ring-2 focus:ring-[#e8eef7]";

const labelClass =
  "mb-2 block text-xs font-semibold text-[#4263ce]";

function flattenCategories(categories, depth = 0) {
  return categories.flatMap((category) => [
    { ...category, depth },
    ...flattenCategories(category.children || [], depth + 1),
  ]);
}

function collectDescendantIds(category) {
  return [
    String(category._id),
    ...(category.children || []).flatMap(collectDescendantIds),
  ];
}

export default function CategoriesManager() {
  const [tree, setTree] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState({});
  const [form, setForm] = useState(initialForm);

  const fetchCategories = async () => {
    try {
      setLoading(true);

      const res = await fetch("/api/categories");

      if (!res.ok) {
        throw new Error("خطا در دریافت دسته‌بندی‌ها");
      }

      const data = await res.json();

      if (data.success) {
        setTree(Array.isArray(data.tree) ? data.tree : []);
      } else {
        throw new Error(
          data.message || "دریافت دسته‌بندی‌ها ناموفق بود"
        );
      }
    } catch (error) {
      console.error("fetchCategories:", error);

      swal(
        "خطا!",
        error.message || "بارگذاری دسته‌بندی‌ها با مشکل مواجه شد",
        "error"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const resetForm = () => {
    setForm({ ...initialForm });
  };

  const closeForm = () => {
    if (saving) return;

    resetForm();
    setShowForm(false);
    setIsEditMode(false);
    setEditingCategory(null);
  };

  const openCreateForm = () => {
    resetForm();
    setIsEditMode(false);
    setEditingCategory(null);
    setShowForm(true);
  };

  const handleEdit = (cat) => {
    setForm({
      title: cat.title || "",
      slug: cat.slug || "",
      mainCategory: cat.mainCategory || "onlineshop",
      parent:
        typeof cat.parent === "object"
          ? cat.parent?._id || ""
          : cat.parent || "",
      thumbnail: null,
      thumbnailPreview: cat.thumbnail || null,
    });

    setEditingCategory(cat);
    setIsEditMode(true);
    setShowForm(true);
  };

  const handleInput = (e) => {
    const { name, value, files } = e.target;

    if (name === "thumbnail") {
      const file = files?.[0];
      if (!file) return;

      const reader = new FileReader();

      reader.onload = () => {
        setForm((prev) => ({
          ...prev,
          thumbnail: file,
          thumbnailPreview: String(reader.result),
        }));
      };

      reader.readAsDataURL(file);
      return;
    }

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const submitCategory = async (e) => {
    e.preventDefault();

    if (!form.title.trim() || !form.slug.trim()) {
      swal("هشدار", "عنوان و اسلاگ الزامی هستند", "warning");
      return;
    }

    const formData = new FormData();

    formData.append("title", form.title.trim());
    formData.append("slug", form.slug.trim());
    formData.append("mainCategory", form.mainCategory);

    if (form.parent) {
      formData.append("parent", form.parent);
    }

    if (form.thumbnail) {
      formData.append("thumbnail", form.thumbnail);
    }

    const url = isEditMode
      ? `/api/categories/${editingCategory._id}`
      : "/api/categories";

    const method = isEditMode ? "PUT" : "POST";

    try {
      setSaving(true);

      const res = await fetch(url, {
        method,
        body: formData,
      });

      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(errorText || "خطای سرور");
      }

      await fetchCategories();

      closeFormAfterSave();

      await swal(
        "موفقیت!",
        isEditMode
          ? "دسته‌بندی با موفقیت ویرایش شد"
          : "دسته‌بندی با موفقیت ایجاد شد",
        "success"
      );
    } catch (error) {
      console.error("submitCategory:", error);

      swal(
        "خطا!",
        "عملیات ذخیره دسته‌بندی ناموفق بود",
        "error"
      );
    } finally {
      setSaving(false);
    }
  };

  const closeFormAfterSave = () => {
    resetForm();
    setShowForm(false);
    setIsEditMode(false);
    setEditingCategory(null);
  };

  const deleteCategory = async (id) => {
    const confirmed = await swal({
      title: "حذف دسته‌بندی",
      text: "این دسته‌بندی و زیرمجموعه‌های آن حذف می‌شوند. آیا مطمئن هستید؟",
      icon: "warning",
      buttons: ["انصراف", "حذف دسته‌بندی"],
      dangerMode: true,
    });

    if (!confirmed) return;

    try {
      const res = await fetch(`/api/categories/${id}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        throw new Error("حذف دسته‌بندی ناموفق بود");
      }

      await fetchCategories();

      swal(
        "حذف شد!",
        "دسته‌بندی با موفقیت حذف شد",
        "success"
      );
    } catch (error) {
      console.error("deleteCategory:", error);

      swal("خطا!", "حذف دسته‌بندی ناموفق بود", "error");
    }
  };

  const toggleExpand = (id) => {
    setExpanded((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const allCategories = flattenCategories(tree);

  const excludedIds = isEditMode && editingCategory
    ? collectDescendantIds(editingCategory)
    : [];

  const availableParents = allCategories.filter(
    (category) =>
      !excludedIds.includes(String(category._id))
  );

  return (
    <section
      dir="rtl"
      className="min-h-screen space-y-5 bg-[#f8f9fb] py-6 text-[#141414]"
    >
      <div className="rounded-2xl border border-[#ebe9f3] bg-white p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#141414] text-white">
              <FolderTree className="h-6 w-6" strokeWidth={1.7} />
            </div>

            <div>
              <h1 className="text-lg font-bold text-[#141414] sm:text-xl">
                مدیریت دسته‌بندی‌ها
              </h1>

              <p className="mt-1 text-xs leading-5 text-[#5b6e94]">
                ایجاد، ویرایش و سازمان‌دهی دسته‌بندی‌های محصولات
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={openCreateForm}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#141414] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#003CFF]"
          >
            <Plus className="h-4 w-4" />
            افزودن دسته‌بندی
          </button>
        </div>
      </div>

      {showForm && (
        <div className="rounded-2xl border border-[#ebe9f3] bg-white p-5 sm:p-6">
          <div className="mb-5 flex items-center justify-between gap-3 border-b border-[#eceff5] pb-4">
            <div>
              <h2 className="text-base font-bold text-[#141414]">
                {isEditMode
                  ? "ویرایش دسته‌بندی"
                  : "افزودن دسته‌بندی جدید"}
              </h2>

              <p className="mt-1 text-xs text-[#6a6663]">
                اطلاعات دسته‌بندی را تکمیل کنید.
              </p>
            </div>

            <button
              type="button"
              onClick={closeForm}
              disabled={saving}
              aria-label="بستن فرم"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#ebe9f3] text-[#5b6e94] hover:bg-[#eceff5]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form onSubmit={submitCategory} className="space-y-5">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className={labelClass}>
                  عنوان دسته‌بندی *
                </label>

                <input
                  name="title"
                  value={form.title}
                  onChange={handleInput}
                  required
                  placeholder="مثال: کارت حافظه"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>
                  نامک (Slug) *
                </label>

                <input
                  dir="ltr"
                  name="slug"
                  value={form.slug}
                  onChange={handleInput}
                  required
                  placeholder="memory-card"
                  className={`${inputClass} text-left`}
                />
              </div>

              <div>
                <label className={labelClass}>
                  دسته اصلی
                </label>

                <select
                  name="mainCategory"
                  value={form.mainCategory}
                  onChange={handleInput}
                  required
                  className={inputClass}
                >
                  <option value="onlineshop">
                    فروشگاه آنلاین
                  </option>

                  <option value="drugstore">
                    داروخانه
                  </option>
                </select>
              </div>

              <div>
                <label className={labelClass}>
                  دسته‌بندی والد
                </label>

                <select
                  name="parent"
                  value={form.parent}
                  onChange={handleInput}
                  className={inputClass}
                >
                  <option value="">بدون والد (دسته اصلی)</option>

                  {availableParents.map((category) => (
                    <option
                      key={category._id}
                      value={category._id}
                    >
                      {"— ".repeat(category.depth)}
                      {category.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="rounded-xl border border-[#ebe9f3] bg-[#fbfcfe] p-4">
              <label className={labelClass}>
                تصویر دسته‌بندی
              </label>

              <div className="flex flex-wrap items-center gap-4">
                <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-dashed border-[#c5d3e8] bg-white">
                  {form.thumbnailPreview ? (
                    <img
                      src={form.thumbnailPreview}
                      alt="پیش‌نمایش دسته‌بندی"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <ImagePlus className="h-7 w-7 text-[#a0aec5]" />
                  )}
                </div>

                <div className="space-y-2">
                  <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-[#ebe9f3] bg-white px-4 text-xs font-semibold text-[#4263ce] transition-colors hover:bg-[#eceff5]">
                    <ImagePlus className="h-4 w-4" />
                    انتخاب تصویر

                    <input
                      type="file"
                      accept="image/*"
                      name="thumbnail"
                      onChange={handleInput}
                      className="hidden"
                    />
                  </label>

                  <p className="text-[10px] text-[#6a6663]">
                    تصویر مناسب برای نمایش در فروشگاه انتخاب کنید.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-col-reverse gap-2 border-t border-[#eceff5] pt-4 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={closeForm}
                disabled={saving}
                className="h-11 rounded-xl border border-[#ebe9f3] px-6 text-xs font-semibold text-[#526582] transition-colors hover:bg-[#f8f9fb] disabled:opacity-50"
              >
                انصراف
              </button>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#141414] px-6 text-xs font-semibold text-white transition-colors hover:bg-[#003CFF] disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}

                {saving
                  ? "در حال ذخیره..."
                  : isEditMode
                    ? "بروزرسانی دسته‌بندی"
                    : "ایجاد دسته‌بندی"}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="rounded-2xl border border-[#ebe9f3] bg-white">
        <div className="flex flex-col gap-4 border-b border-[#eceff5] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-bold text-[#141414]">
              ساختار دسته‌بندی‌ها
            </h2>

            <p className="mt-1 text-[11px] text-[#6a6663]">
              {allCategories.length.toLocaleString("fa-IR")} دسته‌بندی ثبت‌شده
            </p>
          </div>

          <div className="relative w-full sm:max-w-sm">
            <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6a6663]" />

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="جستجوی نام یا نامک..."
              className={`${inputClass} pr-10 pl-10`}
            />

            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="پاک کردن جستجو"
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6a6663] hover:text-[#141414]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        <div className="p-4">
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, index) => (
                <div
                  key={index}
                  className="h-16 animate-pulse rounded-xl bg-[#eceff5]"
                />
              ))}
            </div>
          ) : tree.length === 0 ? (
            <div className="py-16 text-center">
              <FolderOpen className="mx-auto h-10 w-10 text-[#a0aec5]" />

              <p className="mt-3 text-sm font-semibold text-[#141414]">
                هنوز دسته‌بندی ثبت نشده است
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {tree.map((cat) => (
                <CategoriesBox
                  key={cat._id}
                  cat={cat}
                  level={0}
                  expanded={expanded}
                  toggleExpand={toggleExpand}
                  onDelete={deleteCategory}
                  onEdit={handleEdit}
                  search={search}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
