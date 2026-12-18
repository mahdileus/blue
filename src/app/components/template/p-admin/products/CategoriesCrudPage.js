
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import swal from "sweetalert";
import {
  Plus,
  Search,
  FolderTree,
  Folder,
  FolderOpen,
  Pencil,
  Trash2,
  X,
  Check,
  LoaderCircle,
  ChevronDown,
  RefreshCw,
  Layers3,
  Info,
} from "lucide-react";

const ENDPOINT = "/api/admin/categories";

const INITIAL_FORM = {
  title: "",
  slug: "",
  parent: "",
  sortOrder: 0,
  isActive: true,
};

const FIELD_CLASS =
  "h-11 w-full rounded-xl border border-[#ebe9f3] " +
  "bg-[#f8f9fb] px-3.5 text-sm text-[#141414] " +
  "outline-none transition-colors placeholder:text-[#a0aabd] " +
  "focus:border-[#003cff] focus:ring-2 focus:ring-[#003cff]/10";

function slugifyFa(text = "") {
  return String(text)
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^\u0600-\u06FFa-z0-9-]/g, "");
}

function getId(value) {
  if (!value) return "";
  return String(value?._id || value);
}

function buildTree(items = []) {
  const byId = new Map(
    items.map((item) => [
      getId(item._id),
      { ...item, children: [] },
    ])
  );

  const roots = [];

  for (const item of byId.values()) {
    const id = getId(item._id);
    const parentId = getId(item.parent);

    if (
      parentId &&
      parentId !== id &&
      byId.has(parentId)
    ) {
      byId.get(parentId).children.push(item);
    } else {
      roots.push(item);
    }
  }

  const sortNodes = (nodes, visited = new Set()) => {
    nodes.sort(
      (a, b) =>
        Number(a.sortOrder || 0) -
        Number(b.sortOrder || 0)
    );

    for (const node of nodes) {
      const id = getId(node._id);

      if (visited.has(id)) {
        node.children = [];
        continue;
      }

      visited.add(id);
      sortNodes(node.children, visited);
    }
  };

  sortNodes(roots);

  return roots;
}

function flattenTree(nodes = [], depth = 0, visited = new Set()) {
  const result = [];

  for (const node of nodes) {
    const id = getId(node._id);
    if (visited.has(id)) continue;

    visited.add(id);

    result.push({
      ...node,
      __depth: depth,
    });

    if (node.children?.length) {
      result.push(
        ...flattenTree(node.children, depth + 1, visited)
      );
    }
  }

  return result;
}

function getDescendantIds(node, result = new Set()) {
  for (const child of node?.children || []) {
    const id = getId(child._id);
    if (result.has(id)) continue;

    result.add(id);
    getDescendantIds(child, result);
  }

  return result;
}

function countDescendants(node) {
  return getDescendantIds(node).size;
}

function InputField({
  label,
  value,
  onChange,
  placeholder,
  dir = "rtl",
  type = "text",
  required = false,
  disabled = false,
}) {
  return (
    <label className="block space-y-2">
      <span className="block text-xs font-semibold text-[#4263ce]">
        {label}
        {required && (
          <span className="mr-1 text-[#d05b61]">*</span>
        )}
      </span>

      <input
        dir={dir}
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        disabled={disabled}
        className={FIELD_CLASS}
      />
    </label>
  );
}

function StatusBadge({ active }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
        active
          ? "border-[#cce9db] bg-[#f0faf5] text-[#25805a]"
          : "border-[#e1e5ec] bg-[#f5f6f8] text-[#7a8495]"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          active ? "bg-[#2e9c6d]" : "bg-[#a0a8b6]"
        }`}
      />
      {active ? "فعال" : "غیرفعال"}
    </span>
  );
}

function ActionButtons({ item, onEdit, onDelete, disabled }) {
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => onEdit(item)}
        disabled={disabled}
        title="ویرایش دسته‌بندی"
        aria-label={`ویرایش ${item.title}`}
        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#ebe9f3] bg-white text-[#4263ce] transition-colors hover:border-[#b9c9e1] hover:bg-[#eceff5] hover:text-[#003CFF] disabled:opacity-50"
      >
        <Pencil className="h-4 w-4" />
      </button>

      <button
        type="button"
        onClick={() => onDelete(item)}
        disabled={disabled}
        title="حذف دسته‌بندی"
        aria-label={`حذف ${item.title}`}
        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#f1d6d9] bg-white text-[#c74755] transition-colors hover:bg-[#fff1f2] disabled:opacity-50"
      >
        <Trash2 className="h-4 w-4" />
      </button>
    </div>
  );
}

export default function CategoriesCrudPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [open, setOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState("");

  const [search, setSearch] = useState("");

  const tree = useMemo(() => buildTree(items), [items]);
  const flatTree = useMemo(() => flattenTree(tree), [tree]);

  const filteredTreeFlat = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return flatTree;

    return flatTree.filter((item) => {
      const title = String(item.title || "").toLowerCase();
      const slug = String(item.slug || "").toLowerCase();

      return (
        title.includes(query) ||
        slug.includes(query)
      );
    });
  }, [flatTree, search]);

  const activeCount = useMemo(
    () => items.filter((item) => item.isActive).length,
    [items]
  );

  const rootCount = useMemo(
    () =>
      flatTree.filter((item) => item.__depth === 0).length,
    [flatTree]
  );

  const excludedParentIds = useMemo(() => {
    if (!editingItem) return new Set();

    const editingId = getId(editingItem._id);
    const excluded = new Set([editingId]);

    const node = flatTree.find(
      (item) => getId(item._id) === editingId
    );

    if (node) {
      getDescendantIds(node, excluded);
    }

    return excluded;
  }, [editingItem, flatTree]);

  const fetchItems = useCallback(async (silent = false) => {
    if (silent) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      const response = await fetch(ENDPOINT, {
        cache: "no-store",
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data?.message || "خطا در دریافت دسته‌بندی‌ها"
        );
      }

      const list = Array.isArray(data)
        ? data
        : Array.isArray(data?.data)
          ? data.data
          : Array.isArray(data?.items)
            ? data.items
            : [];

      setItems(list);
    } catch (error) {
      console.error(error);

      await swal({
        title: "خطا در دریافت اطلاعات",
        text: error.message,
        icon: "error",
        button: "باشه",
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  const closeModal = useCallback(() => {
    if (saving) return;

    setOpen(false);
    setEditingItem(null);
    setForm(INITIAL_FORM);
  }, [saving]);

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !saving) {
        closeModal();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, saving, closeModal]);

  const openCreateModal = () => {
    setEditingItem(null);
    setForm(INITIAL_FORM);
    setOpen(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);

    setForm({
      title: item.title || "",
      slug: item.slug || "",
      parent: getId(item.parent),
      sortOrder: item.sortOrder ?? 0,
      isActive: item.isActive ?? true,
    });

    setOpen(true);
  };

  const submitHandler = async (event) => {
    event.preventDefault();

    if (saving) return;

    const title = form.title.trim();

    if (!title) {
      await swal({
        title: "عنوان دسته‌بندی الزامی است",
        icon: "warning",
        button: "باشه",
      });
      return;
    }

    if (
      form.parent &&
      excludedParentIds.has(getId(form.parent))
    ) {
      await swal({
        title: "والد نامعتبر",
        text: "نمی‌توانید یک دسته‌بندی را زیرمجموعه خودش یا فرزندانش قرار دهید.",
        icon: "error",
        button: "باشه",
      });
      return;
    }

    const sortOrder = Number(form.sortOrder);

    if (!Number.isFinite(sortOrder)) {
      await swal({
        title: "ترتیب نمایش نامعتبر است",
        icon: "warning",
        button: "باشه",
      });
      return;
    }

    const payload = {
      title,
      slug: (form.slug || slugifyFa(title)).trim(),
      parent: form.parent || null,
      sortOrder,
      isActive: Boolean(form.isActive),
    };

    const isEdit = Boolean(editingItem?._id);
    const url = isEdit
      ? `${ENDPOINT}/${editingItem._id}`
      : ENDPOINT;

    setSaving(true);

    try {
      const response = await fetch(url, {
        method: isEdit ? "PATCH" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data?.message || "خطا در ذخیره دسته‌بندی"
        );
      }

      // بستن مستقیم مودال پس از موفقیت
      setOpen(false);
      setEditingItem(null);
      setForm(INITIAL_FORM);

      await fetchItems(true);

      await swal({
        title: isEdit
          ? "دسته‌بندی ویرایش شد"
          : "دسته‌بندی اضافه شد",
        icon: "success",
        button: "تأیید",
      });
    } catch (error) {
      console.error(error);

      await swal({
        title: "خطا در ذخیره",
        text: error.message || "لطفاً دوباره تلاش کنید.",
        icon: "error",
        button: "باشه",
      });
    } finally {
      setSaving(false);
    }
  };

  const deleteHandler = async (item) => {
    if (deletingId) return;

    const confirmed = await swal({
      title: `حذف «${item.title}»؟`,
      text: "اگر این دسته‌بندی زیرمجموعه دارد، ابتدا وضعیت آن‌ها را بررسی کنید.",
      icon: "warning",
      buttons: ["انصراف", "بله، حذف شود"],
      dangerMode: true,
    });

    if (!confirmed) return;

    setDeletingId(getId(item._id));

    try {
      const response = await fetch(
        `${ENDPOINT}/${item._id}`,
        { method: "DELETE" }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data?.message || "خطا در حذف دسته‌بندی"
        );
      }

      await fetchItems(true);

      await swal({
        title: "دسته‌بندی حذف شد",
        icon: "success",
        button: "تأیید",
      });
    } catch (error) {
      console.error(error);

      await swal({
        title: "خطا در حذف",
        text: error.message || "لطفاً دوباره تلاش کنید.",
        icon: "error",
        button: "باشه",
      });
    } finally {
      setDeletingId("");
    }
  };

  return (
    <section dir="rtl" className="min-w-0 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#ebe9f3] bg-white p-4 sm:p-5">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#eceff5] text-[#003CFF]">
            <FolderTree className="h-5 w-5" />
          </div>

          <div>
            <h2 className="text-base font-bold text-[#141414]">
              ساختار دسته‌بندی‌ها
            </h2>
            <p className="mt-1 text-xs leading-5 text-[#5b6e94]">
              مدیریت دسته‌های اصلی و زیرمجموعه‌های فروشگاه
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#141414] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#003CFF]"
        >
          <Plus className="h-4 w-4" />
          افزودن دسته‌بندی
        </button>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          {
            label: "کل دسته‌بندی‌ها",
            value: items.length,
            icon: Layers3,
          },
          {
            label: "دسته‌های اصلی",
            value: rootCount,
            icon: Folder,
          },
          {
            label: "دسته‌های فعال",
            value: activeCount,
            icon: Check,
          },
          {
            label: "نتایج جستجو",
            value: filteredTreeFlat.length,
            icon: Search,
          },
        ].map(({ label, value, icon: Icon }) => (
          <div
            key={label}
            className="rounded-xl border border-[#ebe9f3] bg-white p-3.5 sm:p-4"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-[#5b6e94]">
                {label}
              </span>
              <Icon className="h-4 w-4 text-[#8495b3]" />
            </div>

            <p className="mt-3 text-xl font-bold text-[#141414]">
              {value.toLocaleString("fa-IR")}
            </p>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#ebe9f3] bg-white p-3 sm:p-4">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6a6663]" />

          <input
            type="search"
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
            placeholder="جستجو در عنوان یا اسلاگ..."
            aria-label="جستجوی دسته‌بندی‌ها"
            className={`${FIELD_CLASS} pr-10`}
          />
        </div>

        <button
          type="button"
          onClick={() => fetchItems(true)}
          disabled={loading || refreshing}
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#ebe9f3] bg-white px-3.5 text-xs font-medium text-[#526582] transition-colors hover:bg-[#f8f9fb] disabled:opacity-50"
        >
          <RefreshCw
            className={`h-4 w-4 ${
              refreshing ? "animate-spin" : ""
            }`}
          />
          بروزرسانی
        </button>
      </div>

      {/* Desktop table */}
      <div className="hidden overflow-hidden rounded-2xl border border-[#ebe9f3] bg-white md:block">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-right">
            <thead className="bg-[#f8f9fb]">
              <tr className="border-b border-[#eceff5] text-[11px] font-semibold text-[#5b6e94]">
                <th className="px-4 py-3.5">عنوان دسته‌بندی</th>
                <th className="px-4 py-3.5">اسلاگ</th>
                <th className="px-4 py-3.5 text-center">
                  ترتیب
                </th>
                <th className="px-4 py-3.5">وضعیت</th>
                <th className="px-4 py-3.5 text-left">
                  عملیات
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#eceff5]">
              {loading ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-12 text-center text-xs text-[#5b6e94]"
                  >
                    <LoaderCircle className="mx-auto mb-3 h-5 w-5 animate-spin text-[#003CFF]" />
                    در حال دریافت دسته‌بندی‌ها...
                  </td>
                </tr>
              ) : filteredTreeFlat.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-12 text-center text-xs text-[#5b6e94]"
                  >
                    دسته‌بندی‌ای برای نمایش پیدا نشد.
                  </td>
                </tr>
              ) : (
                filteredTreeFlat.map((item) => {
                  const depth = item.__depth || 0;
                  const descendants = countDescendants(item);

                  return (
                    <tr
                      key={getId(item._id)}
                      className="transition-colors hover:bg-[#fafbfd]"
                    >
                      <td className="px-4 py-3">
                        <div
                          className="flex min-w-0 items-center gap-2"
                          style={{
                            paddingRight: `${Math.min(depth, 8) * 14}px`,
                          }}
                        >
                          {depth === 0 ? (
                            <FolderOpen className="h-4 w-4 shrink-0 text-[#003CFF]" />
                          ) : (
                            <span className="shrink-0 text-[#b1bdcf]">
                              └
                            </span>
                          )}

                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-[#141414]">
                              {item.title}
                            </p>

                            {descendants > 0 && (
                              <p className="mt-1 text-[10px] text-[#6a6663]">
                                {descendants.toLocaleString("fa-IR")} زیرمجموعه
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="max-w-[220px] px-4 py-3">
                        <span
                          dir="ltr"
                          className="block truncate text-left font-mono text-[11px] text-[#5b6e94]"
                        >
                          {item.slug || "—"}
                        </span>
                      </td>

                      <td className="px-4 py-3 text-center text-xs text-[#526582]">
                        {Number(item.sortOrder || 0).toLocaleString("fa-IR")}
                      </td>

                      <td className="px-4 py-3">
                        <StatusBadge active={item.isActive} />
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex justify-end">
                          <ActionButtons
                            item={item}
                            onEdit={openEditModal}
                            onDelete={deleteHandler}
                            disabled={Boolean(deletingId)}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile cards */}
      <div className="space-y-3 md:hidden">
        {loading ? (
          <div className="rounded-xl border border-[#ebe9f3] bg-white p-8 text-center text-xs text-[#5b6e94]">
            در حال دریافت دسته‌بندی‌ها...
          </div>
        ) : filteredTreeFlat.length === 0 ? (
          <div className="rounded-xl border border-[#ebe9f3] bg-white p-8 text-center text-xs text-[#5b6e94]">
            دسته‌بندی‌ای برای نمایش پیدا نشد.
          </div>
        ) : (
          filteredTreeFlat.map((item) => {
            const depth = item.__depth || 0;
            const descendants = countDescendants(item);

            return (
              <div
                key={getId(item._id)}
                className="min-w-0 rounded-xl border border-[#ebe9f3] bg-white p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-2">
                    <Folder className="mt-0.5 h-4 w-4 shrink-0 text-[#003CFF]" />

                    <div className="min-w-0">
                      <p className="break-words text-sm font-semibold text-[#141414]">
                        {item.title}
                      </p>

                      <p
                        dir="ltr"
                        className="mt-1 break-all text-left font-mono text-[11px] text-[#6a6663]"
                      >
                        {item.slug || "—"}
                      </p>
                    </div>
                  </div>

                  <StatusBadge active={item.isActive} />
                </div>

                <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-[#5b6e94]">
                  <span className="rounded-lg bg-[#f8f9fb] px-2.5 py-1.5">
                    سطح: {depth.toLocaleString("fa-IR")}
                  </span>

                  <span className="rounded-lg bg-[#f8f9fb] px-2.5 py-1.5">
                    ترتیب: {Number(item.sortOrder || 0).toLocaleString("fa-IR")}
                  </span>

                  {descendants > 0 && (
                    <span className="rounded-lg bg-[#f8f9fb] px-2.5 py-1.5">
                      {descendants.toLocaleString("fa-IR")} زیرمجموعه
                    </span>
                  )}
                </div>

                <div className="mt-3 flex justify-end border-t border-[#eceff5] pt-3">
                  <ActionButtons
                    item={item}
                    onEdit={openEditModal}
                    onDelete={deleteHandler}
                    disabled={Boolean(deletingId)}
                  />
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Modal */}
      {open && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#141414]/40 p-3 backdrop-blur-[2px] sm:p-5">
          <button
            type="button"
            onClick={closeModal}
            aria-label="بستن پنجره"
            className="absolute inset-0"
          />

          <div
            role="dialog"
            aria-modal="true"
            aria-label={
              editingItem
                ? "ویرایش دسته‌بندی"
                : "افزودن دسته‌بندی"
            }
            className="relative flex max-h-[calc(100dvh-24px)] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-[#ebe9f3] bg-white shadow-[0_20px_65px_rgba(16,38,87,0.16)]"
          >
            {/* Modal header */}
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#eceff5] px-4 py-4 sm:px-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eceff5] text-[#003CFF]">
                  {editingItem ? (
                    <Pencil className="h-5 w-5" />
                  ) : (
                    <Plus className="h-5 w-5" />
                  )}
                </div>

                <div>
                  <h2 className="text-base font-bold text-[#141414]">
                    {editingItem
                      ? "ویرایش دسته‌بندی"
                      : "افزودن دسته‌بندی"}
                  </h2>

                  <p className="mt-1 text-[11px] text-[#5b6e94]">
                    اطلاعات و ساختار دسته‌بندی را تنظیم کنید
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                aria-label="بستن"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#ebe9f3] text-[#5b6e94] hover:bg-[#f8f9fb] disabled:opacity-50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={submitHandler}
              className="flex min-h-0 flex-1 flex-col"
            >
              <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-4 py-5 sm:px-6">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <InputField
                    label="عنوان دسته‌بندی"
                    value={form.title}
                    onChange={(event) =>
                      setForm((previous) => ({
                        ...previous,
                        title: event.target.value,
                        slug: previous.slug
                          ? previous.slug
                          : slugifyFa(event.target.value),
                      }))
                    }
                    placeholder="مثلاً کارت حافظه"
                    required
                    disabled={saving}
                  />

                  <InputField
                    label="اسلاگ (Slug)"
                    dir="ltr"
                    value={form.slug}
                    onChange={(event) =>
                      setForm((previous) => ({
                        ...previous,
                        slug: event.target.value,
                      }))
                    }
                    placeholder="memory-card"
                    disabled={saving}
                  />

                  <label className="block space-y-2">
                    <span className="block text-xs font-semibold text-[#4263ce]">
                      دسته‌بندی والد
                    </span>

                    <div className="relative">
                      <select
                        value={form.parent}
                        onChange={(event) =>
                          setForm((previous) => ({
                            ...previous,
                            parent: event.target.value,
                          }))
                        }
                        disabled={saving}
                        className={`${FIELD_CLASS} appearance-none pl-9`}
                      >
                        <option value="">
                          بدون والد (دسته اصلی)
                        </option>

                        {flatTree
                          .filter(
                            (category) =>
                              !excludedParentIds.has(
                                getId(category._id)
                              )
                          )
                          .map((category) => (
                            <option
                              key={getId(category._id)}
                              value={getId(category._id)}
                            >
                              {"— ".repeat(
                                Math.min(category.__depth || 0, 8)
                              )}
                              {category.title}
                            </option>
                          ))}
                      </select>

                      <ChevronDown className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6a6663]" />
                    </div>
                  </label>

                  <InputField
                    label="ترتیب نمایش"
                    type="number"
                    dir="ltr"
                    value={String(form.sortOrder)}
                    onChange={(event) =>
                      setForm((previous) => ({
                        ...previous,
                        sortOrder: event.target.value,
                      }))
                    }
                    placeholder="0"
                    disabled={saving}
                  />
                </div>

                <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-[#ebe9f3] bg-[#f8f9fb] p-3.5">
                  <div>
                    <p className="text-xs font-semibold text-[#141414]">
                      وضعیت دسته‌بندی
                    </p>
                    <p className="mt-1 text-[11px] text-[#5b6e94]">
                      دسته‌بندی فعال باشد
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
                    disabled={saving}
                    className="h-4 w-4 accent-[#003CFF]"
                  />
                </label>

                <div className="flex items-start gap-2 rounded-xl bg-[#f8f9fb] p-3">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#5b6e94]" />

                  <p className="text-[11px] leading-6 text-[#5b6e94]">
                    انتخاب دسته والد، این دسته‌بندی را به
                    زیرمجموعه آن تبدیل می‌کند. برای ایجاد
                    دسته اصلی، گزینه «بدون والد» را انتخاب کنید.
                  </p>
                </div>
              </div>

              {/* Footer */}
              <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-[#eceff5] bg-white px-4 py-4 sm:flex-row sm:justify-end sm:px-6">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="h-10 rounded-xl border border-[#ebe9f3] bg-white px-5 text-xs font-semibold text-[#526582] hover:bg-[#f8f9fb] disabled:opacity-50"
                >
                  انصراف
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#141414] px-5 text-xs font-semibold text-white hover:bg-[#003CFF] disabled:opacity-50"
                >
                  {saving ? (
                    <LoaderCircle className="h-4 w-4 animate-spin" />
                  ) : (
                    <Check className="h-4 w-4" />
                  )}

                  {saving ? "در حال ذخیره..." : "ذخیره دسته‌بندی"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
