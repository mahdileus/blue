
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import swal from "sweetalert";
import {
  FolderTree,
  Folder,
  FolderOpen,
  Plus,
  Pencil,
  Trash2,
  Search,
  X,
  Check,
  Save,
  Loader2,
  RefreshCw,
  FileText,
  Layers3,
  ChevronLeft,
  ChevronDown,
  Hash,
  ListFilter,
} from "lucide-react";

const endpoint = "/api/admin/article-categories";

const initialForm = {
  title: "",
  slug: "",
  description: "",
  parent: "",
  sortOrder: 0,
  isActive: true,
};

const inputClass =
  "h-11 w-full rounded-xl border border-[#ebe9f3] bg-[#f8f9fb] px-3 text-sm text-[#141414] outline-none transition-colors placeholder:text-[#9ba8ba] focus:border-[#a6b9d6] focus:bg-white focus:ring-2 focus:ring-[#e8eef7]";

const labelClass = "mb-2 block text-xs font-semibold text-[#4263ce]";

function slugifyFa(text = "") {
  return String(text)
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^\u0600-\u06FFa-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function getParentId(item) {
  if (!item?.parent) return "";
  return String(item.parent?._id || item.parent);
}

function buildTree(items = []) {
  const byId = new Map(
    items.map((item) => [
      String(item._id),
      { ...item, children: [] },
    ])
  );

  const roots = [];

  for (const item of byId.values()) {
    const parentId = getParentId(item);

    if (
      parentId &&
      parentId !== String(item._id) &&
      byId.has(parentId)
    ) {
      byId.get(parentId).children.push(item);
    } else {
      roots.push(item);
    }
  }

  const sortFn = (a, b) => {
    const orderA = Number(a.sortOrder || 0);
    const orderB = Number(b.sortOrder || 0);

    if (orderA !== orderB) return orderA - orderB;

    return String(a.title || "").localeCompare(
      String(b.title || ""),
      "fa"
    );
  };

  const sortRecursive = (nodes, visited = new Set()) => {
    nodes.sort(sortFn);

    for (const node of nodes) {
      const id = String(node._id);

      if (visited.has(id)) continue;

      visited.add(id);
      sortRecursive(node.children, visited);
    }
  };

  sortRecursive(roots);

  return roots;
}

function flattenTree(nodes = [], depth = 0) {
  const result = [];

  for (const node of nodes) {
    result.push({
      ...node,
      __depth: depth,
    });

    if (node.children?.length) {
      result.push(...flattenTree(node.children, depth + 1));
    }
  }

  return result;
}

function countDescendants(node) {
  if (!node?.children?.length) return 0;

  return node.children.reduce(
    (count, child) => count + 1 + countDescendants(child),
    0
  );
}

function collectDescendantIds(node) {
  const ids = new Set();

  function walk(current) {
    for (const child of current?.children || []) {
      const id = String(child._id);

      if (ids.has(id)) continue;

      ids.add(id);
      walk(child);
    }
  }

  walk(node);
  return ids;
}

function extractList(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.categories)) return data.categories;
  return [];
}

function matchesCategory(item, query) {
  if (!query) return true;

  return [
    item.title,
    item.slug,
    item.description,
  ].some((value) =>
    String(value || "").toLowerCase().includes(query)
  );
}

function matchesBranch(node, query) {
  return (
    matchesCategory(node, query) ||
    (node.children || []).some((child) =>
      matchesBranch(child, query)
    )
  );
}

function FormField({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  dir = "rtl",
  maxLength,
  required = false,
}) {
  return (
    <div>
      <label className={labelClass}>
        {label}
        {required && <span className="mr-1 text-rose-500">*</span>}
      </label>

      <input
        type={type}
        dir={dir}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        maxLength={maxLength}
        required={required}
        className={inputClass}
      />
    </div>
  );
}

function StatCard({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-[#e4eaf3] bg-[#fbfcfe] p-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#edf2f9] text-[#4263ce]">
        <Icon className="h-5 w-5" />
      </div>

      <div>
        <p className="text-[11px] text-[#6a6663]">{label}</p>
        <p className="mt-1 text-lg font-bold text-[#141414]">
          {Number(value || 0).toLocaleString("fa-IR")}
        </p>
      </div>
    </div>
  );
}

function StatusBadge({ active }) {
  return (
    <span
      className={[
        "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold",
        active
          ? "border-[#cfe8db] bg-[#effaf3] text-[#23845b]"
          : "border-[#ebe9f3] bg-[#f1f4f8] text-[#5b6e94]",
      ].join(" ")}
    >
      <span
        className={[
          "h-1.5 w-1.5 rounded-full",
          active ? "bg-[#23845b]" : "bg-[#9ca9ba]",
        ].join(" ")}
      />
      {active ? "فعال" : "غیرفعال"}
    </span>
  );
}

export default function ArticleCategoriesPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [open, setOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState({ ...initialForm });

  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState({});
  const [mounted, setMounted] = useState(false);

  const tree = useMemo(() => buildTree(items), [items]);
  const flatTree = useMemo(() => flattenTree(tree), [tree]);

  const editingTreeItem = useMemo(() => {
    if (!editingItem?._id) return null;

    return flatTree.find(
      (item) => String(item._id) === String(editingItem._id)
    );
  }, [flatTree, editingItem]);

  const blockedParentIds = useMemo(() => {
    if (!editingTreeItem) return new Set();

    const ids = collectDescendantIds(editingTreeItem);
    ids.add(String(editingTreeItem._id));

    return ids;
  }, [editingTreeItem]);
  useEffect(() => {
    setMounted(true);
  }, []);
  const parentOptions = useMemo(
    () =>
      flatTree.filter(
        (cat) =>
          !blockedParentIds.has(String(cat._id)) &&
          (cat.__depth || 0) < 2
      ),
    [flatTree, blockedParentIds]
  );

  const query = search.trim().toLowerCase();

  const visibleRoots = useMemo(
    () => tree.filter((item) => matchesBranch(item, query)),
    [tree, query]
  );

  const matchedCount = useMemo(
    () =>
      !query
        ? items.length
        : items.filter((item) => matchesCategory(item, query)).length,
    [items, query]
  );

  const activeCount = items.filter(
    (item) => item.isActive
  ).length;

  const fetchItems = useCallback(async () => {
    setLoading(true);

    try {
      const res = await fetch(endpoint, {
        method: "GET",
        cache: "no-store",
        credentials: "include",
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(
          data?.message || "خطا در دریافت دسته‌بندی‌ها"
        );
      }

      setItems(extractList(data));
    } catch (error) {
      console.error("Fetch article categories:", error);

      swal({
        title: error.message || "خطا در دریافت دسته‌بندی‌ها",
        icon: "error",
        button: "باشه",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleEscape = (event) => {
      if (event.key === "Escape" && !saving) {
        setOpen(false);
        setEditingItem(null);
        setForm({ ...initialForm });
      }
    };

    window.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleEscape);
    };
  }, [open, saving]);

  const closeModal = () => {
    if (saving) return;

    setOpen(false);
    setEditingItem(null);
    setForm({ ...initialForm });
  };

  const openCreateModal = () => {
    setEditingItem(null);
    setForm({ ...initialForm });
    setOpen(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);

    setForm({
      title: item.title || "",
      slug: item.slug || "",
      description: item.description || "",
      parent: getParentId(item),
      sortOrder: item.sortOrder ?? 0,
      isActive: item.isActive ?? true,
    });

    setOpen(true);
  };

  const validateForm = () => {
    const title = form.title.trim();
    const slug = slugifyFa(form.slug || form.title);

    if (!title || title.length > 120) {
      swal(
        "خطا",
        "عنوان دسته‌بندی باید بین ۱ تا ۱۲۰ کاراکتر باشد.",
        "error"
      );
      return false;
    }

    if (!slug) {
      swal("خطا", "اسلاگ دسته‌بندی معتبر نیست.", "error");
      return false;
    }

    if (
      form.parent &&
      blockedParentIds.has(String(form.parent))
    ) {
      swal(
        "خطا",
        "امکان انتخاب خود دسته‌بندی یا زیردسته‌های آن به عنوان والد وجود ندارد.",
        "error"
      );
      return false;
    }

    if (
      form.parent &&
      !parentOptions.some(
        (cat) => String(cat._id) === String(form.parent)
      )
    ) {
      swal(
        "خطا",
        "دسته‌بندی والد انتخاب‌شده معتبر نیست.",
        "error"
      );
      return false;
    }

    return true;
  };

  const submitHandler = async (event) => {
    event.preventDefault();

    if (!validateForm() || saving) return;

    const isEdit = Boolean(editingItem?._id);

    const payload = {
      title: form.title.trim(),
      slug: slugifyFa(form.slug || form.title),
      description: form.description.trim(),
      parent: form.parent || null,
      sortOrder: Number(form.sortOrder) || 0,
      isActive: Boolean(form.isActive),
    };

    setSaving(true);

    try {
      const url = isEdit
        ? `${endpoint}/${editingItem._id}`
        : endpoint;

      const res = await fetch(url, {
        method: isEdit ? "PUT" : "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(
          data?.message || "خطا در ذخیره دسته‌بندی"
        );
      }

      setOpen(false);
      setEditingItem(null);
      setForm({ ...initialForm });

      await fetchItems();

      swal({
        title: isEdit
          ? "دسته‌بندی با موفقیت ویرایش شد"
          : "دسته‌بندی با موفقیت اضافه شد",
        icon: "success",
        button: "باشه",
      });
    } catch (error) {
      console.error("Save article category:", error);

      swal({
        title: error.message || "خطای سرور",
        icon: "error",
        button: "باشه",
      });
    } finally {
      setSaving(false);
    }
  };

  const deleteHandler = async (item) => {
    const confirmed = await swal({
      title: `حذف «${item.title}»؟`,
      text: "اگر این دسته‌بندی زیرمجموعه یا مقاله داشته باشد، ممکن است حذف آن مجاز نباشد.",
      icon: "warning",
      buttons: ["انصراف", "بله، حذف شود"],
      dangerMode: true,
    });

    if (!confirmed) return;

    setDeletingId(String(item._id));

    try {
      const res = await fetch(`${endpoint}/${item._id}`, {
        method: "DELETE",
        credentials: "include",
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(
          data?.message || "خطا در حذف دسته‌بندی"
        );
      }

      await fetchItems();

      swal({
        title: "دسته‌بندی مقاله حذف شد",
        icon: "success",
        button: "باشه",
      });
    } catch (error) {
      console.error("Delete article category:", error);

      swal({
        title: error.message || "خطای سرور",
        icon: "error",
        button: "باشه",
      });
    } finally {
      setDeletingId(null);
    }
  };

  const toggleExpand = (id) => {
    setExpanded((previous) => ({
      ...previous,
      [id]: !previous[id],
    }));
  };

  const renderCategory = (item, depth = 0) => {
    if (!matchesBranch(item, query)) return null;

    const children = item.children || [];
    const hasChildren = children.length > 0;
    const isExpanded = query
      ? true
      : Boolean(expanded[String(item._id)]);

    const descendants = countDescendants(item);
    const parentId = getParentId(item);
    const parent = items.find(
      (cat) => String(cat._id) === parentId
    );

    return (
      <div key={item._id} className="min-w-0">
        <div className="rounded-xl border border-[#e3eaf3] bg-white transition-colors hover:border-[#c8d5e7] hover:bg-[#fbfcfe]">
          <div className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:gap-4 sm:p-4">
            <div className="flex min-w-0 flex-1 items-start gap-2 sm:items-center">
              <button
                type="button"
                onClick={() => toggleExpand(String(item._id))}
                disabled={!hasChildren || Boolean(query)}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#ebe9f3] bg-[#f8f9fb] text-[#526582] disabled:opacity-40"
                aria-label={
                  isExpanded ? "بستن زیردسته‌ها" : "نمایش زیردسته‌ها"
                }
              >
                {hasChildren ? (
                  isExpanded ? (
                    <ChevronDown className="h-4 w-4" />
                  ) : (
                    <ChevronLeft className="h-4 w-4" />
                  )
                ) : (
                  <Folder className="h-4 w-4" />
                )}
              </button>

              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eceff5] text-[#526b99]">
                {hasChildren ? (
                  <FolderOpen className="h-5 w-5" />
                ) : (
                  <Folder className="h-5 w-5" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="break-words text-sm font-bold text-[#141414]">
                    {item.title}
                  </h3>

                  <StatusBadge active={item.isActive} />
                </div>

                <p
                  dir="ltr"
                  className="mt-1 text-right text-[11px] text-[#6a6663]"
                >
                  /{item.slug}
                </p>

                {item.description && (
                  <p className="mt-1 line-clamp-2 text-xs leading-5 text-[#5b6e94]">
                    {item.description}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center sm:flex sm:items-center sm:gap-3">
              <div className="rounded-lg bg-[#f8f9fb] px-2 py-2 sm:min-w-20">
                <p className="text-[10px] text-[#6a6663]">
                  ترتیب
                </p>
                <p className="mt-1 text-xs font-semibold text-[#4263ce]">
                  {Number(item.sortOrder || 0).toLocaleString("fa-IR")}
                </p>
              </div>

              <div className="rounded-lg bg-[#f8f9fb] px-2 py-2 sm:min-w-20">
                <p className="text-[10px] text-[#6a6663]">
                  سطح
                </p>
                <p className="mt-1 text-xs font-semibold text-[#4263ce]">
                  {(depth + 1).toLocaleString("fa-IR")}
                </p>
              </div>

              <div className="rounded-lg bg-[#f8f9fb] px-2 py-2 sm:min-w-20">
                <p className="text-[10px] text-[#6a6663]">
                  زیرمجموعه
                </p>
                <p className="mt-1 text-xs font-semibold text-[#4263ce]">
                  {descendants.toLocaleString("fa-IR")}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:border-r sm:border-[#eceff5] sm:pr-3">
              <button
                type="button"
                onClick={() => openEditModal(item)}
                className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#ebe9f3] bg-white px-3 text-xs font-semibold text-[#4263ce] transition-colors hover:bg-[#eceff5] sm:flex-none"
              >
                <Pencil className="h-3.5 w-3.5" />
                ویرایش
              </button>

              <button
                type="button"
                disabled={deletingId === String(item._id)}
                onClick={() => deleteHandler(item)}
                className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#f0d5d8] bg-white px-3 text-xs font-semibold text-[#c74755] transition-colors hover:bg-[#fff1f2] disabled:opacity-50 sm:flex-none"
              >
                {deletingId === String(item._id) ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Trash2 className="h-3.5 w-3.5" />
                )}
                حذف
              </button>
            </div>
          </div>

          {depth > 0 && (
            <div className="border-t border-[#eceff5] px-4 py-2 text-[10px] text-[#6a6663]">
              والد: {parent?.title || "دسته اصلی"}
            </div>
          )}
        </div>

        {hasChildren && isExpanded && (
          <div className="mr-4 mt-2 space-y-2 border-r-2 border-[#ebe9f3] pr-3 sm:mr-6 sm:pr-4">
            {children.map((child) =>
              renderCategory(child, depth + 1)
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <section dir="rtl" className="w-full space-y-5 text-[#141414]">
      <div className="rounded-2xl border border-[#ebe9f3] bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#141414] text-white">
              <FolderTree className="h-6 w-6" strokeWidth={1.7} />
            </div>

            <div>
              <h1 className="text-lg font-bold text-[#141414] sm:text-xl">
                دسته‌بندی مقالات
              </h1>

              <p className="mt-1 text-xs leading-6 text-[#5b6e94]">
                مدیریت ساختار دسته‌بندی‌ها و زیرمجموعه‌های مقالات
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#141414] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#003CFF]"
          >
            <Plus className="h-4 w-4" />
            افزودن دسته‌بندی
          </button>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 border-t border-[#eceff5] pt-5 lg:grid-cols-4">
          <StatCard
            icon={Layers3}
            label="کل دسته‌بندی‌ها"
            value={items.length}
          />
          <StatCard
            icon={Check}
            label="دسته‌بندی‌های فعال"
            value={activeCount}
          />
          <StatCard
            icon={FolderOpen}
            label="دسته‌بندی‌های اصلی"
            value={tree.length}
          />
          <StatCard
            icon={FileText}
            label="نتایج جستجو"
            value={matchedCount}
          />
        </div>
      </div>

      <div className="rounded-2xl border border-[#ebe9f3] bg-white">
        <div className="flex flex-col gap-3 border-b border-[#eceff5] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-bold text-[#141414]">
              <ListFilter className="h-4 w-4 text-[#526b99]" />
              لیست دسته‌بندی‌ها
            </h2>
            <p className="mt-1 text-[11px] text-[#6a6663]">
              دسته‌ها را باز کنید تا زیرمجموعه‌های آن‌ها نمایش داده شوند.
            </p>
          </div>

          <div className="flex w-full items-center gap-2 sm:w-auto">
            <div className="relative min-w-0 flex-1 sm:w-72">
              <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6a6663]" />

              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="جستجوی عنوان، اسلاگ یا توضیحات..."
                className={`${inputClass} pr-10 pl-9`}
              />

              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6a6663]"
                  aria-label="پاک کردن جستجو"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={fetchItems}
              disabled={Boolean(loading)}
              title="بروزرسانی"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#ebe9f3] bg-white text-[#4263ce] transition-colors hover:bg-[#eceff5] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw
                className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
              />
            </button>
          </div>
        </div>

        <div className="p-4">
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, index) => (
                <div
                  key={index}
                  className="h-20 animate-pulse rounded-xl bg-[#eceff5]"
                />
              ))}
            </div>
          ) : visibleRoots.length === 0 ? (
            <div className="py-16 text-center">
              <FolderOpen className="mx-auto h-10 w-10 text-[#a0aec5]" />

              <p className="mt-3 text-sm font-semibold text-[#141414]">
                دسته‌بندی‌ای برای نمایش پیدا نشد
              </p>

              <p className="mt-1 text-xs text-[#6a6663]">
                {query
                  ? "عبارت جستجو را تغییر دهید."
                  : "برای شروع، یک دسته‌بندی جدید ایجاد کنید."}
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {visibleRoots.map((item) =>
                renderCategory(item)
              )}
            </div>
          )}
        </div>
      </div>

      {open && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-5">
          <div
            className="absolute inset-0 bg-[#141414]/50 backdrop-blur-[3px]"
            onClick={closeModal}
          />

          <div
            role="dialog"
            aria-modal="true"
            aria-label={
              editingItem
                ? "ویرایش دسته‌بندی مقاله"
                : "افزودن دسته‌بندی مقاله"
            }
            className="relative z-10 flex max-h-[calc(100dvh-24px)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#ebe9f3] bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3 border-b border-[#eceff5] p-5">
              <div>
                <h2 className="text-base font-bold text-[#141414]">
                  {editingItem
                    ? "ویرایش دسته‌بندی مقاله"
                    : "افزودن دسته‌بندی مقاله"}
                </h2>

                <p className="mt-1 text-xs text-[#6a6663]">
                  مشخصات دسته‌بندی را تکمیل کنید.
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#ebe9f3] text-[#5b6e94] hover:bg-[#eceff5] disabled:opacity-50"
                aria-label="بستن"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={submitHandler}
              className="overflow-y-auto p-5"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField
                  label="عنوان دسته‌بندی"
                  value={form.title}
                  required
                  maxLength={120}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      title: event.target.value,
                      slug: previous.slug
                        ? previous.slug
                        : slugifyFa(event.target.value),
                    }))
                  }
                  placeholder="مثلاً آموزش سئو"
                />

                <FormField
                  label="اسلاگ"
                  dir="ltr"
                  value={form.slug}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      slug: slugifyFa(event.target.value),
                    }))
                  }
                  placeholder="seo-training"
                />

                <div>
                  <label className={labelClass}>
                    دسته‌بندی والد
                  </label>

                  <select
                    value={form.parent}
                    onChange={(event) =>
                      setForm((previous) => ({
                        ...previous,
                        parent: event.target.value,
                      }))
                    }
                    className={inputClass}
                  >
                    <option value="">
                      بدون والد (دسته اصلی)
                    </option>

                    {parentOptions.map((cat) => (
                      <option key={cat._id} value={cat._id}>
                        {"— ".repeat(cat.__depth || 0)}
                        {cat.title}
                      </option>
                    ))}
                  </select>
                </div>

                <FormField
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
                />
              </div>

              <div className="mt-4">
                <label className={labelClass}>
                  توضیحات دسته‌بندی
                </label>

                <textarea
                  value={form.description}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      description: event.target.value,
                    }))
                  }
                  maxLength={300}
                  rows={4}
                  placeholder="توضیح کوتاه درباره این دسته‌بندی..."
                  className="w-full resize-none rounded-xl border border-[#ebe9f3] bg-[#f8f9fb] px-3 py-3 text-sm leading-7 text-[#141414] outline-none placeholder:text-[#9ba8ba] focus:border-[#a6b9d6] focus:bg-white focus:ring-2 focus:ring-[#e8eef7]"
                />

                <p className="mt-1 text-left text-[10px] text-[#6a6663]">
                  {form.description.length.toLocaleString("fa-IR")} / ۳۰۰
                </p>
              </div>

              <label className="mt-4 flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-[#ebe9f3] bg-[#f8f9fb] p-4">
                <div>
                  <p className="text-xs font-semibold text-[#141414]">
                    وضعیت انتشار دسته‌بندی
                  </p>

                  <p className="mt-1 text-[11px] leading-5 text-[#6a6663]">
                    دسته‌بندی فعال برای نمایش در سایت در نظر گرفته می‌شود.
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
                  className="h-4 w-4 shrink-0 accent-[#141414]"
                />
              </label>

              <div className="mt-5 flex flex-col-reverse gap-2 border-t border-[#eceff5] pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeModal}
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
                    : editingItem
                      ? "ذخیره تغییرات"
                      : "افزودن دسته‌بندی"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
