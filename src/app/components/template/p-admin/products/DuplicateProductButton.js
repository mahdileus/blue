
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import swal from "sweetalert";
import { Copy, LoaderCircle } from "lucide-react";

export default function DuplicateProductButton({ productId }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleDuplicate = async () => {
    if (!productId || loading) return;

    const confirmed = await swal({
      title: "کپی محصول",
      text: "آیا می‌خواهید یک نسخه جدید از این محصول ساخته شود؟",
      icon: "warning",
      buttons: ["انصراف", "بله، کپی شود"],
    });

    if (!confirmed) return;

    try {
      setLoading(true);

      const response = await fetch(
        `/api/admin/products/${encodeURIComponent(productId)}/duplicate`,
        { method: "POST" }
      );

      const data = await response.json().catch(() => null);

      if (!response.ok || data?.success === false) {
        throw new Error(
          data?.message || "ساخت کپی محصول انجام نشد."
        );
      }

      await swal({
        title: "کپی محصول ساخته شد",
        text: "نسخه جدید محصول با موفقیت ایجاد شد.",
        icon: "success",
        button: "تأیید",
      });

      router.refresh();
    } catch (error) {
      console.error("Duplicate product error:", error);

      await swal({
        title: "خطا در کپی محصول",
        text: error?.message || "لطفاً دوباره تلاش کنید.",
        icon: "error",
        button: "باشه",
      });
    } finally {
      setLoading(false);
    }
  };

  if (!productId) return null;

  return (
    <button
      type="button"
      onClick={handleDuplicate}
      disabled={loading}
      aria-busy={loading}
      aria-label={loading ? "در حال کپی محصول" : "کپی محصول"}
      title={loading ? "در حال کپی..." : "کپی محصول"}
      className="
        group inline-flex h-9 w-9 shrink-0
        items-center justify-center rounded-xl
        border border-[#d5deed] bg-white
        text-[#003CFF] transition-all duration-200
        hover:border-[#b9c9e1] hover:bg-[#eceff5]
        focus-visible:outline-none
        focus-visible:ring-2 focus-visible:ring-[#003cff]
        disabled:cursor-not-allowed disabled:opacity-60
      "
    >
      {loading ? (
        <LoaderCircle
          className="h-4 w-4 animate-spin motion-reduce:animate-none"
          aria-hidden="true"
        />
      ) : (
        <Copy
          className="h-4 w-4 transition-transform group-hover:scale-105"
          aria-hidden="true"
        />
      )}
    </button>
  );
}
