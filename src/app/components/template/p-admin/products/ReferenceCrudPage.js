
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import swal from "sweetalert";

import {
  Plus,
  Pencil,
  Trash2,
  Search,
  X,
  Image as ImageIcon,
  UploadCloud,
  LoaderCircle,
  Save,
  Check,
  Layers3,
  Globe2,
  Hash,
  FolderTree,
  Package,
  RefreshCw,
} from "lucide-react";

const INPUT =
  "h-11 w-full rounded-xl border border-[#ebe9f3] " +
  "bg-[#f8f9fb] px-3.5 text-xs text-[#141414] " +
  "outline-none transition-colors placeholder:text-[#a0aabd] " +
  "focus:border-[#003CFF] focus:bg-white " +
  "focus:ring-2 focus:ring-[#003CFF]/10";

const createInitialForm = () => ({
  title: "",
  codeValue: "",
  website: "",
  isActive: true,
  logoFile: null,
  logoPreview: "",
  categories: [],
});

function normalizeCode(value = "", uppercase = true) {
  const result = String(value).trim();
  return uppercase ? result.toUpperCase() : result;
}

function getItemsFromResponse(data, responseKey) {
  if (
    responseKey &&
    Array.isArray(data?.[responseKey])
  ) {
    return data[responseKey];
  }

  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.manufacturers)) {
    return data.manufacturers;
  }

  return [];
}

function getId(value) {
  if (!value) return "";
  return String(value?._id || value);
}

function normalizeSelectedCategories(item) {
  const raw = item?.categories || item?.category || [];

  return Array.isArray(raw)
    ? raw.map(getId)
    : raw
      ? [getId(raw)]
      : [];
}

function Field({ label, children, required = false }) {
  return (
    <div className="space-y-2">
      <label className="block text-xs font-semibold text-[#4263ce]">
        {label}
        {required && (
          <span className="mr-1 text-[#c74755]">*</span>
        )}
      </label>
      {children}
    </div>
  );
}

export default function ReferenceCrudPage({
  title,
  endpoint,
  titleLabel = "عنوان",
  codeLabel = "کد",
  codeKey = "code",
  uppercaseCode = true,
  updateMethod = "PATCH",
  responseKey = "",
  hasLogo = false,
  hasWebsite = false,
  logoKey = "logo",
  useFormData = false,
  canDelete = true,
  hasCategories = false,
  categories = [],
}) {
  const shouldUseFormData = useFormData || hasLogo;

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState(createInitialForm);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [search, setSearch] = useState("");
  const [categorySearch, setCategorySearch] = useState("");

  const logoObjectUrl = useRef(null);

  const releaseLogoUrl = () => {
    if (logoObjectUrl.current) {
      URL.revokeObjectURL(logoObjectUrl.current);
      logoObjectUrl.current = null;
    }
  };

  useEffect(() => {
    return () => {
      if (logoObjectUrl.current) {
        URL.revokeObjectURL(logoObjectUrl.current);
      }
    };
  }, []);

  const fetchItems = async (signal) => {
    setLoading(true);

    try {
      const response = await fetch(endpoint, {
        method: "GET",
        cache: "no-store",
        ...(signal ? { signal } : {}),
      });

      const data = await response
        .json()
        .catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data?.message || "خطا در دریافت اطلاعات"
        );
      }

      if (!signal?.aborted) {
        setItems(
          getItemsFromResponse(data, responseKey)
        );
      }
    } catch (error) {
      if (error?.name === "AbortError") return;

      await swal({
        title: "خطا در دریافت اطلاعات",
        text: error?.message || "خطا در ارتباط با سرور",
        icon: "error",
        button: "متوجه شدم",
      });
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    const controller = new AbortController();

    fetchItems(controller.signal);

    return () => controller.abort();
  }, [endpoint, responseKey]);

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return items;

    return items.filter((item) => {
      const name = String(
        item?.title || ""
      ).toLowerCase();

      const code = String(
        item?.[codeKey] || ""
      ).toLowerCase();

      return (
        name.includes(query) ||
        code.includes(query)
      );
    });
  }, [items, search, codeKey]);

  const filteredCategories = useMemo(() => {
    const query = categorySearch.trim().toLowerCase();

    return categories.filter((category) => {
      const label = String(
        category?.title || ""
      ).toLowerCase();

      const parent = String(
        category?.parent?.title || ""
      ).toLowerCase();

      return (
        !query ||
        label.includes(query) ||
        parent.includes(query)
      );
    });
  }, [categories, categorySearch]);

  const categoryNames = useMemo(
    () =>
      new Map(
        categories.map((category) => [
          getId(category._id),
          category.title,
        ])
      ),
    [categories]
  );

  const activeCount = items.filter(
    (item) => item.isActive
  ).length;

  const openCreateModal = () => {
    releaseLogoUrl();
    setEditingItem(null);
    setForm(createInitialForm());
    setCategorySearch("");
    setOpen(true);
  };

  const openEditModal = (item) => {
    releaseLogoUrl();

    setEditingItem(item);
    setCategorySearch("");

    setForm({
      title: item?.title || "",
      codeValue: item?.[codeKey] || "",
      website: item?.website || "",
      isActive: item?.isActive ?? true,
      logoFile: null,
      logoPreview: item?.[logoKey] || "",
      categories: normalizeSelectedCategories(item),
    });

    setOpen(true);
  };

  const closeModal = () => {
    if (saving) return;

    setOpen(false);
    releaseLogoUrl();
  };

  const handleLogoChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    releaseLogoUrl();

    const url = URL.createObjectURL(file);
    logoObjectUrl.current = url;

    setForm((previous) => ({
      ...previous,
      logoFile: file,
      logoPreview: url,
    }));

    event.target.value = "";
  };

  const toggleCategory = (id) => {
    setForm((previous) => {
      const exists = previous.categories.includes(id);

      return {
        ...previous,
        categories: exists
          ? previous.categories.filter(
              (item) => item !== id
            )
          : [...previous.categories, id],
      };
    });
  };

  const submitHandler = async (event) => {
    event.preventDefault();

    if (saving) return;

    if (
      !form.title.trim() ||
      !form.codeValue.trim()
    ) {
      await swal({
        title: "اطلاعات ناقص",
        text: "عنوان و کد را وارد کنید.",
        icon: "warning",
        button: "متوجه شدم",
      });
      return;
    }

    setSaving(true);

    try {
      const isEdit = Boolean(editingItem?._id);

      const url = isEdit
        ? `${endpoint}/${editingItem._id}`
        : endpoint;

      const method = isEdit
        ? updateMethod
        : "POST";

      let body;
      const headers = {};

      if (shouldUseFormData) {
        body = new FormData();

        body.append("title", form.title.trim());
        body.append(
          codeKey,
          normalizeCode(
            form.codeValue,
            uppercaseCode
          )
        );

        body.append(
          "isActive",
          String(form.isActive)
        );

        if (hasWebsite) {
          body.append(
            "website",
            form.website.trim()
          );
        }

        if (hasCategories) {
          body.append(
            "categories",
            JSON.stringify(form.categories || [])
          );
        }

        if (form.logoFile) {
          body.append(logoKey, form.logoFile);
        }
      } else {
        headers["Content-Type"] = "application/json";

        body = JSON.stringify({
          title: form.title.trim(),
          [codeKey]: normalizeCode(
            form.codeValue,
            uppercaseCode
          ),
          isActive: Boolean(form.isActive),
          ...(hasWebsite && {
            website: form.website.trim(),
          }),
          ...(hasCategories && {
            categories: form.categories || [],
          }),
        });
      }

      const response = await fetch(url, {
        method,
        headers,
        body,
      });

      const data = await response
        .json()
        .catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data?.message ||
          data?.error ||
          "خطا در ذخیره اطلاعات"
        );
      }

      await swal({
        title: "عملیات موفق",
        text: isEdit
          ? "اطلاعات با موفقیت ویرایش شد."
          : "اطلاعات با موفقیت ثبت شد.",
        icon: "success",
        button: "تأیید",
      });

      setOpen(false);
      releaseLogoUrl();
      await fetchItems();
    } catch (error) {
      await swal({
        title: "خطا در ذخیره‌سازی",
        text: error?.message || "خطای ناشناخته",
        icon: "error",
        button: "متوجه شدم",
      });
    } finally {
      setSaving(false);
    }
  };

  const deleteHandler = async (item) => {
    if (deletingId) return;

    const confirmed = await swal({
      title: "حذف اطلاعات",
      text: `آیا از حذف «${item.title}» مطمئن هستید؟`,
      icon: "warning",
      buttons: ["انصراف", "حذف شود"],
      dangerMode: true,
    });

    if (!confirmed) return;

    setDeletingId(getId(item._id));

    try {
      const response = await fetch(
        `${endpoint}/${item._id}`,
        { method: "DELETE" }
      );

      const data = await response
        .json()
        .catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data?.message || "حذف انجام نشد."
        );
      }

      await swal({
        title: "حذف شد",
        icon: "success",
        button: "تأیید",
      });

      await fetchItems();
    } catch (error) {
      await swal({
        title: "خطا در حذف",
        text: error?.message || "خطای ناشناخته",
        icon: "error",
        button: "متوجه شدم",
      });
    } finally {
      setDeletingId(null);
    }
  };

  const renderStatus = (item) => (
    <span
      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
        item.isActive
          ? "border-[#c9e6d6] bg-[#edf8f1] text-[#24734e]"
          : "border-[#f0d5d8] bg-[#fff1f2] text-[#c74755]"
      }`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {item.isActive ? "فعال" : "غیرفعال"}
    </span>
  );

  const renderCategories = (item) => {
    const selected = normalizeSelectedCategories(item);

    if (!selected.length) {
      return (
        <span className="text-[11px] text-[#6a6663]">
          همه دسته‌ها
        </span>
      );
    }

    return (
      <div className="flex max-w-[300px] flex-wrap gap-1.5">
        {selected.map((id) => (
          <span
            key={id}
            className="rounded-lg border border-[#ebe9f3] bg-[#f8f9fb] px-2 py-1 text-[10px] text-[#526582]"
          >
            {categoryNames.get(id) || id}
          </span>
        ))}
      </div>
    );
  };

  const renderActions = (item) => (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        onClick={() => openEditModal(item)}
        title="ویرایش"
        aria-label={`ویرایش ${item.title}`}
        className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#ebe9f3] bg-white text-[#4263ce] transition-colors hover:bg-[#eceff5]"
      >
        <Pencil className="h-4 w-4" />
      </button>

      {canDelete && (
        <button
          type="button"
          onClick={() => deleteHandler(item)}
          disabled={Boolean(deletingId)}
          title="حذف"
          aria-label={`حذف ${item.title}`}
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#f0d5d8] bg-white text-[#c74755] transition-colors hover:bg-[#fff1f2] disabled:opacity-50"
        >
          {deletingId === getId(item._id) ? (
            <LoaderCircle className="h-4 w-4 animate-spin" />
          ) : (
            <Trash2 className="h-4 w-4" />
          )}
        </button>
      )}
    </div>
  );

  const columnCount =
    4 + Number(hasLogo) + Number(hasCategories);

  return (
    <div dir="rtl" className="space-y-5 pb-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#ebe9f3] bg-white p-4 sm:p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#eceff5] text-[#003CFF]">
            <Layers3 className="h-5 w-5" />
          </div>

          <div>
            <h1 className="text-base font-bold text-[#141414]">
              {title}
            </h1>
            <p className="mt-1 text-[11px] text-[#5b6e94]">
              مدیریت، ثبت و ویرایش {title}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#141414] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#003CFF]"
        >
          <Plus className="h-4 w-4" />
          افزودن {title}
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {[
          {
            label: "کل موارد",
            value: items.length,
            icon: Package,
          },
          {
            label: "موارد فعال",
            value: activeCount,
            icon: Check,
          },
          {
            label: "نتایج جستجو",
            value: filteredItems.length,
            icon: Search,
          },
        ].map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.label}
              className="rounded-xl border border-[#ebe9f3] bg-white p-4"
            >
              <div className="flex items-center gap-2 text-[#5b6e94]">
                <Icon className="h-4 w-4" />
                <span className="text-[11px]">
                  {stat.label}
                </span>
              </div>

              <p className="mt-3 text-xl font-bold text-[#141414]">
                {stat.value.toLocaleString("fa-IR")}
              </p>
            </div>
          );
        })}
      </div>

      {/* Search */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#ebe9f3] bg-white p-4">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6a6663]" />

          <input
            type="search"
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
            placeholder={`جستجو در ${title}...`}
            className={`${INPUT} pr-10`}
          />
        </div>

        <button
          type="button"
          onClick={() => fetchItems()}
          disabled={loading}
          className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#ebe9f3] px-3.5 text-xs font-semibold text-[#526582] hover:bg-[#f8f9fb] disabled:opacity-50"
        >
          <RefreshCw
            className={`h-4 w-4 ${
              loading ? "animate-spin" : ""
            }`}
          />
          بروزرسانی
        </button>
      </div>

      {/* Desktop table */}
      <div className="hidden overflow-hidden rounded-2xl border border-[#ebe9f3] bg-white md:block">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[650px] text-right">
            <thead className="bg-[#f8f9fb]">
              <tr className="text-[11px] font-semibold text-[#5b6e94]">
                <th className="px-4 py-4">ردیف</th>
                {hasLogo && (
                  <th className="px-4 py-4">لوگو</th>
                )}
                <th className="px-4 py-4">
                  {titleLabel}
                </th>
                <th className="px-4 py-4">
                  {codeLabel}
                </th>
                {hasCategories && (
                  <th className="px-4 py-4">
                    دسته‌های مجاز
                  </th>
                )}
                <th className="px-4 py-4">
                  وضعیت
                </th>
                <th className="px-4 py-4">
                  عملیات
                </th>
              </tr>
            </thead>

            <tbody>
              {loading || filteredItems.length === 0 ? (
                <tr>
                  <td
                    colSpan={columnCount + 1}
                    className="px-4 py-12 text-center text-xs text-[#6a6663]"
                  >
                    {loading
                      ? "در حال دریافت اطلاعات..."
                      : "موردی یافت نشد."}
                  </td>
                </tr>
              ) : (
                filteredItems.map((item, index) => (
                  <tr
                    key={getId(item._id)}
                    className="border-t border-[#eceff5] text-xs transition-colors hover:bg-[#f8f9fb]"
                  >
                    <td className="px-4 py-4 text-[#6a6663]">
                      {(index + 1).toLocaleString("fa-IR")}
                    </td>

                    {hasLogo && (
                      <td className="px-4 py-4">
                        <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-xl border border-[#ebe9f3] bg-[#f8f9fb] p-1">
                          {item[logoKey] ? (
                            <img
                              src={item[logoKey]}
                              alt={item.title || "لوگو"}
                              className="h-full w-full object-contain"
                            />
                          ) : (
                            <ImageIcon className="h-5 w-5 text-[#a0aabd]" />
                          )}
                        </div>
                      </td>
                    )}

                    <td className="px-4 py-4 font-semibold text-[#141414]">
                      {item.title}
                    </td>

                    <td
                      dir="ltr"
                      className="px-4 py-4 text-right font-mono text-[11px] text-[#526582]"
                    >
                      {item[codeKey] || item.slug || "—"}
                    </td>

                    {hasCategories && (
                      <td className="px-4 py-4">
                        {renderCategories(item)}
                      </td>
                    )}

                    <td className="px-4 py-4">
                      {renderStatus(item)}
                    </td>

                    <td className="px-4 py-4">
                      {renderActions(item)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile cards */}
      <div className="space-y-3 md:hidden">
        {loading ? (
          <div className="rounded-xl border border-[#ebe9f3] bg-white p-8 text-center text-xs text-[#5b6e94]">
            در حال دریافت اطلاعات...
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="rounded-xl border border-[#ebe9f3] bg-white p-8 text-center text-xs text-[#5b6e94]">
            موردی یافت نشد.
          </div>
        ) : (
          filteredItems.map((item) => (
            <div
              key={getId(item._id)}
              className="space-y-3 rounded-xl border border-[#ebe9f3] bg-white p-4"
            >
              <div className="flex items-start gap-3">
                {hasLogo && (
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#ebe9f3] bg-[#f8f9fb]">
                    {item[logoKey] ? (
                      <img
                        src={item[logoKey]}
                        alt={item.title || "لوگو"}
                        className="h-full w-full object-contain p-1"
                      />
                    ) : (
                      <ImageIcon className="h-5 w-5 text-[#a0aabd]" />
                    )}
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-[#141414]">
                    {item.title}
                  </p>
                  <p className="mt-1 text-[11px] text-[#5b6e94]">
                    {item[codeKey] || "—"}
                  </p>
                </div>

                {renderStatus(item)}
              </div>

              {hasCategories && renderCategories(item)}

              <div className="flex justify-end border-t border-[#eceff5] pt-3">
                {renderActions(item)}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Modal */}
      {open && (
        <div className="fixed inset-0 z-[999] flex items-center justify-center p-3 sm:p-5">
          <button
            type="button"
            tabIndex={-1}
            aria-label="بستن پنجره"
            onClick={closeModal}
            className="absolute inset-0 bg-[#141414]/40 backdrop-blur-sm"
          />

          <form
            onSubmit={submitHandler}
            role="dialog"
            aria-modal="true"
            aria-label={`${editingItem ? "ویرایش" : "افزودن"} ${title}`}
            className="relative flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-[#ebe9f3] bg-white shadow-2xl"
          >
            {/* Modal header */}
            <div className="flex items-center justify-between border-b border-[#eceff5] px-5 py-4">
              <div>
                <h2 className="text-sm font-bold text-[#141414]">
                  {editingItem ? "ویرایش" : "افزودن"} {title}
                </h2>

                <p className="mt-1 text-[11px] text-[#5b6e94]">
                  اطلاعات موردنظر را تکمیل کنید.
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#ebe9f3] text-[#5b6e94] hover:bg-[#f8f9fb] disabled:opacity-50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal body */}
            <div className="space-y-5 overflow-y-auto p-5">
              {hasLogo && (
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-[#4263ce]">
                    لوگو
                  </label>

                  <label className="flex cursor-pointer items-center gap-4 rounded-xl border border-dashed border-[#cbd6e6] bg-[#f8f9fb] p-3 hover:bg-[#eceff5]">
                    <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#ebe9f3] bg-white">
                      {form.logoPreview ? (
                        <img
                          src={form.logoPreview}
                          alt="پیش‌نمایش لوگو"
                          className="h-full w-full object-contain p-2"
                        />
                      ) : (
                        <ImageIcon className="h-7 w-7 text-[#a0aabd]" />
                      )}
                    </div>

                    <div className="flex min-w-0 flex-col gap-2">
                      <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#4263ce]">
                        <UploadCloud className="h-4 w-4" />
                        انتخاب تصویر لوگو
                      </span>

                      <span className="text-[11px] text-[#6a6663]">
                        برای انتخاب یا تغییر لوگو کلیک کنید.
                      </span>
                    </div>

                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleLogoChange}
                      className="sr-only"
                    />
                  </label>
                </div>
              )}

              <Field label={titleLabel} required>
                <input
                  value={form.title}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      title: event.target.value,
                    }))
                  }
                  placeholder={`مثلاً ${title}`}
                  className={INPUT}
                />
              </Field>

              <Field label={codeLabel} required>
                <div className="relative">
                  <Hash className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6a6663]" />

                  <input
                    value={form.codeValue}
                    onChange={(event) =>
                      setForm((previous) => ({
                        ...previous,
                        codeValue: event.target.value,
                      }))
                    }
                    placeholder="کد را وارد کنید"
                    dir="ltr"
                    className={`${INPUT} pr-10 text-left`}
                  />
                </div>
              </Field>

              {hasWebsite && (
                <Field label="وب‌سایت">
                  <div className="relative">
                    <Globe2 className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6a6663]" />

                    <input
                      type="url"
                      value={form.website}
                      onChange={(event) =>
                        setForm((previous) => ({
                          ...previous,
                          website: event.target.value,
                        }))
                      }
                      placeholder="https://example.com"
                      dir="ltr"
                      className={`${INPUT} pr-10 text-left`}
                    />
                  </div>
                </Field>
              )}

              {hasCategories && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <label className="flex items-center gap-2 text-xs font-semibold text-[#4263ce]">
                      <FolderTree className="h-4 w-4 text-[#6a6663]" />
                      دسته‌بندی‌های مجاز
                    </label>

                    <span className="text-[11px] text-[#5b6e94]">
                      {form.categories.length.toLocaleString("fa-IR")} انتخاب
                    </span>
                  </div>

                  <div className="relative">
                    <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6a6663]" />

                    <input
                      type="search"
                      value={categorySearch}
                      onChange={(event) =>
                        setCategorySearch(event.target.value)
                      }
                      placeholder="جستجوی دسته‌بندی..."
                      className={`${INPUT} pr-10`}
                    />
                  </div>

                  <div className="max-h-52 space-y-1 overflow-y-auto rounded-xl border border-[#ebe9f3] bg-[#f8f9fb] p-2">
                    {filteredCategories.length ? (
                      filteredCategories.map((category) => {
                        const id = getId(category._id);
                        const selected =
                          form.categories.includes(id);

                        return (
                          <label
                            key={id}
                            className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 transition-colors ${
                              selected
                                ? "border-[#b9c9e1] bg-[#e8eef7]"
                                : "border-transparent bg-white hover:border-[#ebe9f3]"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={selected}
                              onChange={() =>
                                toggleCategory(id)
                              }
                              className="h-4 w-4 accent-[#003CFF]"
                            />

                            <span className="min-w-0 flex-1 text-[11px] text-[#4263ce]">
                              {category.parent?.title
                                ? `${category.parent.title} / ${category.title}`
                                : category.title}
                            </span>

                            {selected && (
                              <Check className="h-4 w-4 text-[#003CFF]" />
                            )}
                          </label>
                        );
                      })
                    ) : (
                      <p className="p-4 text-center text-[11px] text-[#6a6663]">
                        دسته‌بندی یافت نشد.
                      </p>
                    )}
                  </div>

                  <p className="text-[11px] leading-6 text-[#6a6663]">
                    اگر هیچ دسته‌ای انتخاب نشود، این مورد
                    برای تمام دسته‌بندی‌ها مجاز خواهد بود.
                  </p>
                </div>
              )}

              <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-[#ebe9f3] bg-[#f8f9fb] p-4">
                <div>
                  <p className="text-xs font-semibold text-[#4263ce]">
                    وضعیت نمایش
                  </p>

                  <p className="mt-1 text-[11px] text-[#6a6663]">
                    فعال بودن این مورد در سایت
                  </p>
                </div>

                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      isActive: event.target.checked,
                    }))
                  }
                  className="h-5 w-5 accent-[#003CFF]"
                />
              </label>
            </div>

            {/* Modal footer */}
            <div className="flex items-center justify-end gap-2 border-t border-[#eceff5] bg-[#f8f9fb] p-4">
              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="h-10 rounded-xl border border-[#ebe9f3] bg-white px-4 text-xs font-semibold text-[#526582] hover:bg-[#eceff5] disabled:opacity-50"
              >
                انصراف
              </button>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#141414] px-5 text-xs font-semibold text-white hover:bg-[#003CFF] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? (
                  <LoaderCircle className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}

                {saving
                  ? "در حال ذخیره..."
                  : editingItem
                    ? "ذخیره تغییرات"
                    : "ثبت اطلاعات"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
