
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import swal from "sweetalert";

import CategoryPropertyHeader from "./CategoryPropertyHeader";
import CategoryPropertyToolbar from "./CategoryPropertyToolbar";
import CategoryPropertyList from "./CategoryPropertyList";
import CategoryPropertyModal from "./CategoryPropertyModal";
import CategoryPropertyForm from "./CategoryPropertyForm";

export default function CategoryPropertiesCrudPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

  const getErrorMessage = (data, fallback) =>
    data?.message || data?.error || fallback;

  const normalizePayload = (formData) => {
    const valueType = formData.valueType || "text";
    const kind = formData.kind || "attribute";

    return {
      name: formData.name?.trim() || "",
      slug: formData.slug?.trim().toLowerCase() || "",
      category:
        typeof formData.category === "object"
          ? formData.category?._id || ""
          : formData.category || "",
      kind,
      valueType,
      isRequired: Boolean(formData.isRequired),
      isFilterable:
        kind === "attribute"
          ? Boolean(formData.isFilterable)
          : false,
      isMultiple:
        valueType === "select"
          ? Boolean(formData.isMultiple)
          : false,
      appliesToChildren: Boolean(formData.appliesToChildren),
      unit: formData.unit?.trim() || "",
      options:
        valueType === "select" && Array.isArray(formData.options)
          ? formData.options
              .map((item) => String(item).trim())
              .filter(Boolean)
          : [],
      sortOrder: Number(formData.sortOrder) || 0,
      isActive:
        typeof formData.isActive === "boolean"
          ? formData.isActive
          : true,
    };
  };

  const fetchItems = useCallback(async () => {
    try {
      setPageLoading(true);

      const res = await fetch("/api/admin/category-properties");
      const data = await res.json();

      if (!res.ok || data?.success === false) {
        throw new Error(
          getErrorMessage(data, "خطا در دریافت ویژگی‌ها")
        );
      }

      setItems(Array.isArray(data?.data) ? data.data : []);
    } catch (error) {
      console.error("fetchItems error:", error);

      swal({
        title: "خطا",
        text: error.message || "دریافت اطلاعات با مشکل مواجه شد",
        icon: "error",
        button: "باشه",
      });
    } finally {
      setPageLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();

    if (!q) return items;

    return items.filter((item) => {
      const values = [
        item?.name,
        item?.slug,
        item?.kind,
        item?.valueType,
        item?.category?.title,
        item?.category?.name,
      ];

      return values.some((value) =>
        String(value || "").toLowerCase().includes(q)
      );
    });
  }, [items, search]);

  const openCreateModal = () => {
    setEditingItem(null);
    setOpen(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setOpen(true);
  };

  const closeModal = () => {
    if (loading) return;

    setOpen(false);
    setEditingItem(null);
  };

  const submitHandler = async (formData) => {
    try {
      setLoading(true);

      const payload = normalizePayload(formData);
      const isEdit = Boolean(editingItem?._id);

      const url = isEdit
        ? `/api/admin/category-properties/${editingItem._id}`
        : "/api/admin/category-properties";

      const res = await fetch(url, {
        method: isEdit ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok || data?.success === false || data?.ok === false) {
        throw new Error(
          getErrorMessage(data, "ذخیره اطلاعات ناموفق بود")
        );
      }

      await swal({
        title: "موفق",
        text: isEdit
          ? "ویژگی با موفقیت ویرایش شد"
          : "ویژگی با موفقیت ایجاد شد",
        icon: "success",
        button: "باشه",
      });

      setOpen(false);
      setEditingItem(null);

      await fetchItems();
    } catch (error) {
      console.error("submitHandler error:", error);

      swal({
        title: "خطا",
        text: error.message || "ثبت اطلاعات با مشکل مواجه شد",
        icon: "error",
        button: "باشه",
      });
    } finally {
      setLoading(false);
    }
  };

  const deleteHandler = async (item) => {
    const willDelete = await swal({
      title: "حذف ویژگی",
      text: `آیا از حذف "${item?.name || "این ویژگی"}" مطمئن هستید؟`,
      icon: "warning",
      buttons: ["انصراف", "حذف"],
      dangerMode: true,
    });

    if (!willDelete) return;

    try {
      setLoading(true);

      const res = await fetch(
        `/api/admin/category-properties/${item._id}`,
        { method: "DELETE" }
      );

      const data = await res.json();

      if (!res.ok || data?.success === false || data?.ok === false) {
        throw new Error(
          getErrorMessage(data, "حذف ویژگی ناموفق بود")
        );
      }

      await swal({
        title: "موفق",
        text: "ویژگی با موفقیت حذف شد",
        icon: "success",
        button: "باشه",
      });

      await fetchItems();
    } catch (error) {
      console.error("deleteHandler error:", error);

      swal({
        title: "خطا",
        text: error.message || "حذف اطلاعات با مشکل مواجه شد",
        icon: "error",
        button: "باشه",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <section dir="rtl" className="space-y-5 text-[#141414]">
      <CategoryPropertyHeader onCreate={openCreateModal} />

      <CategoryPropertyToolbar
        search={search}
        onChangeSearch={setSearch}
      />

      <CategoryPropertyList
        items={filteredItems}
        loading={pageLoading}
        onEdit={openEditModal}
        onDelete={deleteHandler}
      />

      <CategoryPropertyModal
        isOpen={open}
        onClose={closeModal}
        title={editingItem ? "ویرایش ویژگی" : "ویژگی جدید"}
      >
        <CategoryPropertyForm
          initialValues={editingItem}
          onSubmit={submitHandler}
          onCancel={closeModal}
          isLoading={loading}
        />
      </CategoryPropertyModal>
    </section>
  );
}
