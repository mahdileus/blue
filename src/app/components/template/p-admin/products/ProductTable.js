"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import ProductRow from "./ProductRow";
import BulkEditProductsModal from "./BulkEditProductsModal";
import ProductExcelExport from "./ProductExcelExport";
import ProductPagination from "./ProductPagination";

export default function ProductTable({
  products = [],
  pagination,
}) {
  const router = useRouter();

  const actionLock = useRef(false);

  const [selectedIds, setSelectedIds] = useState([]);
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [loadingAction, setLoadingAction] = useState("");

  const isBusy = Boolean(loadingAction) || isBulkModalOpen;

  const allIds = useMemo(() => {
    return products.map((product) => String(product._id));
  }, [products]);

  const isAllSelected =
    allIds.length > 0 &&
    allIds.every((id) => selectedIds.includes(id));

  const isSomeSelected =
    !isAllSelected &&
    allIds.some((id) => selectedIds.includes(id));

  function toggleSelect(id) {
    if (isBusy || actionLock.current) return;

    const normalizedId = String(id);

    setSelectedIds((prev) => {
      if (prev.includes(normalizedId)) {
        return prev.filter((item) => item !== normalizedId);
      }

      return [...prev, normalizedId];
    });
  }

  function toggleSelectAll() {
    if (isBusy || actionLock.current) return;

    setSelectedIds((prev) => {
      const currentPageSelected =
        allIds.length > 0 &&
        allIds.every((id) => prev.includes(id));

      if (currentPageSelected) {
        // فقط انتخاب‌های صفحه فعلی برداشته می‌شوند.
        return prev.filter((id) => !allIds.includes(id));
      }

      // انتخاب‌های صفحات قبلی نیز حفظ می‌شوند.
      return [...new Set([...prev, ...allIds])];
    });
  }

  function clearSelection() {
    setSelectedIds([]);
  }

  async function handleQuickPublishStatus(publishStatus) {
    if (
      !selectedIds.length ||
      isBusy ||
      actionLock.current
    ) {
      return;
    }

    actionLock.current = true;
    setLoadingAction(publishStatus);

    try {
      const res = await fetch("/api/admin/products/bulk-update", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ids: selectedIds,
          action: "set-publish-status",
          value: publishStatus,
        }),
      });

      const data = await res.json().catch(() => null);

      if (!res.ok || data?.success === false) {
        alert(data?.message || "خطا در تغییر وضعیت محصولات");
        return;
      }

      if (!data) {
        alert("پاسخ سرور معتبر نیست؛ صفحه را تازه کنید.");
        return;
      }

      clearSelection();
      router.refresh();
    } catch (error) {
      console.error(error);
      alert("خطا در ارتباط با سرور");
    } finally {
      actionLock.current = false;
      setLoadingAction("");
    }
  }

  async function handleBulkDelete() {
    if (
      !selectedIds.length ||
      isBusy ||
      actionLock.current
    ) {
      return;
    }

    const confirmed = window.confirm(
      `آیا از حذف ${selectedIds.length} محصول مطمئن هستید؟`
    );

    if (!confirmed) return;

    actionLock.current = true;
    setLoadingAction("delete");

    try {
      const res = await fetch("/api/admin/products/bulk-update", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ids: selectedIds,
          action: "delete",
        }),
      });

      const data = await res.json().catch(() => null);

      if (!res.ok || data?.success === false) {
        alert(data?.message || "خطا در حذف گروهی محصولات");
        return;
      }

      if (!data) {
        alert("پاسخ سرور معتبر نیست؛ صفحه را تازه کنید.");
        return;
      }

      clearSelection();
      router.refresh();
    } catch (error) {
      console.error(error);
      alert("خطا در ارتباط با سرور");
    } finally {
      actionLock.current = false;
      setLoadingAction("");
    }
  }

return (
  <>
    <div
      dir="rtl"
      className="min-w-0 overflow-hidden rounded-2xl border border-[#ebe9f3] bg-white text-[#141414]"
    >
      {/* خروجی کل محصولات */}
      <div className="flex flex-col gap-3 px-4 py-4 sm:px-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-sm font-semibold">
            خروجی محصولات
          </h2>

          <p className="mt-1 text-xs leading-6 text-[#5b6e94]">
            فایل اکسل تمام محصولات و تنوع‌ها، مستقل از فیلتر و صفحه فعلی
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <ProductExcelExport
            scope="all"
            disabled={isBusy}
          />
        </div>
      </div>

      {/* محصولات انتخاب‌شده */}
      {selectedIds.length > 0 && (
        <div className="border-t border-[#ebe9f3] bg-[#f8f9fb] px-4 py-4 sm:px-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div
                aria-live="polite"
                className="flex items-center gap-2 text-xs font-semibold text-[#003CFF]"
              >
                <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-md border border-[#becbe1] bg-[#dde4f0] px-1.5 tabular-nums">
                  {selectedIds.length.toLocaleString("fa-IR")}
                </span>

                <span>محصول انتخاب شده</span>
              </div>

              <p className="mt-1.5 text-[11px] leading-6 text-[#5b6e94]">
                انتخاب‌ها با جابه‌جایی بین صفحات حفظ می‌شوند.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <ProductExcelExport
                scope="selected"
                selectedIds={selectedIds}
                disabled={isBusy}
              />
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#e1e7f0] pt-3">
            <button
              type="button"
              disabled={isBusy}
              onClick={() => setIsBulkModalOpen(true)}
              className="inline-flex h-9 items-center justify-center rounded-lg border border-[#003CFF] bg-[#003CFF] px-3 text-xs font-medium text-white transition-colors enabled:hover:bg-[#141414] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#003cff] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              ویرایش گروهی
            </button>

            <button
              type="button"
              disabled={isBusy}
              onClick={() => handleQuickPublishStatus("published")}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-[#b3d7c2] bg-[#d5ecdf] px-3 text-xs font-medium text-[#166044] transition-colors enabled:hover:bg-[#c5e3d3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#003cff] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span
                aria-hidden="true"
                className="h-[5px] w-[5px] rounded-full bg-current"
              />

              {loadingAction === "published"
                ? "در حال انتشار…"
                : "انتشار"}
            </button>

            <button
              type="button"
              disabled={isBusy}
              onClick={() => handleQuickPublishStatus("draft")}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-[#d5deed] bg-white px-3 text-xs font-medium text-[#526582] transition-colors enabled:hover:bg-[#e8eef7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#003cff] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span
                aria-hidden="true"
                className="h-[5px] w-[5px] rounded-full bg-current"
              />

              {loadingAction === "draft"
                ? "در حال تغییر وضعیت…"
                : "پیش‌نویس"}
            </button>

            <button
              type="button"
              disabled={isBusy}
              onClick={handleBulkDelete}
              className="inline-flex h-9 items-center justify-center rounded-lg border border-[#e7c6cb] bg-[#fbf0f1] px-3 text-xs font-medium text-[#a52332] transition-colors enabled:hover:bg-[#f3dada] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#003cff] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loadingAction === "delete"
                ? "در حال حذف…"
                : "حذف گروهی"}
            </button>

            <button
              type="button"
              disabled={isBusy}
              onClick={clearSelection}
              className="inline-flex h-9 items-center justify-center rounded-lg px-3 text-xs text-[#5b6e94] transition-colors enabled:hover:bg-[#e8eef7] enabled:hover:text-[#003CFF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#003cff] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 sm:ms-auto"
            >
              لغو انتخاب‌ها
            </button>
          </div>
        </div>
      )}

      {/* جدول محصولات */}
      <div className="overflow-x-auto border-t border-[#e5eaf2]">
        <table
          aria-label="فهرست محصولات"
          className="w-full min-w-[960px] border-collapse text-right text-xs"
        >
          <thead className="border-b border-[#e5eaf2] bg-[#f8f9fb] text-[#5b6e94]">
            <tr>
              <th scope="col" className="w-12 px-4 py-3.5">
                <input
                  type="checkbox"
                  checked={isAllSelected}
                  ref={(element) => {
                    if (element) {
                      element.indeterminate = isSomeSelected;
                    }
                  }}
                  disabled={isBusy || allIds.length === 0}
                  onChange={toggleSelectAll}
                  aria-label="انتخاب همه محصولات صفحه فعلی"
                  title="انتخاب همه محصولات صفحه فعلی"
                  className="h-4 w-4 cursor-pointer rounded border-[#c5d1e4] accent-[#003CFF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#003cff] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                />
              </th>

              {["تصویر", "عنوان", "قیمت", "موجودی", "وضعیت"].map(
                (title) => (
                  <th
                    key={title}
                    scope="col"
                    className="whitespace-nowrap px-4 py-3.5 font-medium"
                  >
                    {title}
                  </th>
                )
              )}

              <th
                scope="col"
                className="px-4 py-3.5 text-center font-medium"
              >
                عملیات
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-[#eceff5]">
            {products.map((product) => (
              <ProductRow
                key={product._id}
                product={product}
                checked={selectedIds.includes(String(product._id))}
                onToggleSelect={() => toggleSelect(product._id)}
              />
            ))}

            {products.length === 0 && (
              <tr>
                <td
                  colSpan={7}
                  className="px-4 py-16 text-center"
                >
                  <p className="text-sm font-semibold text-[#4263ce]">
                    محصولی پیدا نشد
                  </p>

                  <p className="mt-2 text-xs text-[#6a6663]">
                    عبارت جستجو یا فیلترهای انتخاب‌شده را بررسی کنید.
                  </p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <ProductPagination pagination={pagination} />
    </div>

    <BulkEditProductsModal
      isOpen={isBulkModalOpen}
      onClose={() => setIsBulkModalOpen(false)}
      selectedIds={selectedIds}
      onSuccess={() => {
        clearSelection();
        setIsBulkModalOpen(false);
        router.refresh();
      }}
    />
  </>
);
}