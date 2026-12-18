
"use client";

import { useRef, useState } from "react";
import swal from "sweetalert";
import {
  FileSpreadsheet,
  Download,
  LoaderCircle,
  Users,
  Handshake,
} from "lucide-react";

export default function ProductExcelExport({
  selectedIds = [],
  scope = "selected",
  disabled = false,
}) {
  const [exporting, setExporting] = useState("");
  const locked = useRef(false);

  const isAll = scope === "all";

  async function downloadExcel(priceType) {
    if (disabled || locked.current) return;

    const ids = [
      ...new Set(
        selectedIds
          .filter(Boolean)
          .map(String)
      ),
    ];

    if (!isAll && (ids.length === 0 || ids.length > 500)) {
      await swal({
        title: "انتخاب محصولات",
        text: "برای خروجی انتخابی، بین ۱ تا ۵۰۰ محصول انتخاب کنید.",
        icon: "warning",
        button: "متوجه شدم",
      });

      return;
    }

    locked.current = true;
    setExporting(priceType);

    const controller = new AbortController();

    const timeout = setTimeout(() => {
      controller.abort();
    }, 180000);

    let downloadUrl = null;

    try {
      const response = await fetch(
        "/api/admin/products/export",
        {
          method: "POST",
          credentials: "same-origin",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            scope,
            priceType,
            ...(!isAll ? { ids } : {}),
          }),
          signal: controller.signal,
        }
      );

      if (!response.ok) {
        const data = await response
          .json()
          .catch(() => null);

        throw new Error(
          data?.message || "دریافت فایل اکسل انجام نشد."
        );
      }

      const contentType =
        response.headers.get("Content-Type") || "";

      if (
        !contentType.includes(
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        )
      ) {
        throw new Error(
          "پاسخ سرور فایل اکسل نیست؛ ورود مدیر و مسیر API را بررسی کنید."
        );
      }

      const blob = await response.blob();

      if (!blob.size) {
        throw new Error("فایل دریافتی خالی است.");
      }

      const date = new Date()
        .toISOString()
        .slice(0, 10);

      downloadUrl = URL.createObjectURL(blob);

      const link = document.createElement("a");

      link.href = downloadUrl;
      link.download = `products-${scope}-${priceType}-${date}.xlsx`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      const urlToRevoke = downloadUrl;

      setTimeout(() => {
        URL.revokeObjectURL(urlToRevoke);
      }, 10000);

      downloadUrl = null;
    } catch (error) {
      console.error("Product Excel export error:", error);

      if (downloadUrl) {
        URL.revokeObjectURL(downloadUrl);
      }

      await swal({
        title: "خطا در خروجی اکسل",
        text:
          error?.name === "AbortError"
            ? "دریافت فایل بیش از حد طول کشید؛ دوباره تلاش کنید."
            : error?.message ||
              "خطا در ارتباط با سرور.",
        icon: "error",
        button: "متوجه شدم",
      });
    } finally {
      clearTimeout(timeout);
      locked.current = false;
      setExporting("");
    }
  }

  const isDisabled =
    disabled ||
    Boolean(exporting) ||
    (!isAll && selectedIds.length === 0);

  const buttons = [
    {
      type: "regular",
      label: isAll
        ? "اکسل کل محصولات — مشتری"
        : "اکسل انتخاب‌شده‌ها — مشتری",
      loadingLabel: "در حال ساخت اکسل مشتری...",
      icon: Users,
    },
    {
      type: "partner",
      label: isAll
        ? "اکسل کل محصولات — همکار"
        : "اکسل انتخاب‌شده‌ها — همکار",
      loadingLabel: "در حال ساخت اکسل همکار...",
      icon: Handshake,
    },
  ];

  return (
    <div
      dir="rtl"
      className="flex flex-wrap items-center gap-2"
    >
      {buttons.map((item) => {
        const Icon = item.icon;
        const isLoading = exporting === item.type;

        return (
          <button
            key={item.type}
            type="button"
            disabled={isDisabled}
            onClick={() => downloadExcel(item.type)}
            aria-busy={isLoading}
            className="
              inline-flex min-h-10 items-center
              justify-center gap-2 rounded-xl
              border border-[#d5deed] bg-white
              px-3.5 py-2 text-xs font-semibold
              text-[#4263ce] transition-colors
              hover:border-[#b9c9e1]
              hover:bg-[#eceff5]
              hover:text-[#141414]
              focus-visible:outline-none
              focus-visible:ring-2
              focus-visible:ring-[#003cff]
              disabled:cursor-not-allowed
              disabled:opacity-50
            "
          >
            {isLoading ? (
              <LoaderCircle
                className="h-4 w-4 animate-spin"
                aria-hidden="true"
              />
            ) : (
              <Icon
                className="h-4 w-4 text-[#003CFF]"
                aria-hidden="true"
              />
            )}

            <span>
              {isLoading
                ? item.loadingLabel
                : item.label}
            </span>

            {!isLoading && (
              <Download
                className="h-3.5 w-3.5 text-[#8495b3]"
                aria-hidden="true"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
