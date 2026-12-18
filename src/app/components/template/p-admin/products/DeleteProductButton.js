
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import swal from "sweetalert";
import { Trash2, LoaderCircle } from "lucide-react";

export default function DeleteProductButton({ productId }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleDelete = async () => {
    if (!productId || loading) return;

    const confirmed = await swal({
      title: "حذف محصول",
      text: "آیا از حذف این محصول اطمینان دارید؟",
      icon: "warning",
      buttons: ["انصراف", "بله، حذف شود"],
      dangerMode: true,
    });

    if (!confirmed) return;

    try {
      setLoading(true);

      const response = await fetch(
        `/api/admin/products/${encodeURIComponent(productId)}`,
        { method: "DELETE" }
      );

      const data = await response.json().catch(() => null);

      if (!response.ok || data?.success === false) {
        throw new Error(
          data?.message || "حذف محصول انجام نشد."
        );
      }

      await swal({
        title: "محصول حذف شد",
        text: "محصول با موفقیت از فروشگاه حذف شد.",
        icon: "success",
        button: "تأیید",
      });

      router.refresh();
    } catch (error) {
      console.error("Delete product error:", error);

      await swal({
        title: "خطا در حذف محصول",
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
      onClick={handleDelete}
      disabled={loading}
      aria-busy={loading}
      aria-label={loading ? "در حال حذف محصول" : "حذف محصول"}
      title={loading ? "در حال حذف..." : "حذف محصول"}
      className="
        group inline-flex h-9 w-9 shrink-0
        items-center justify-center rounded-xl
        border border-[#f1d6d9] bg-white
        text-[#c74755] transition-all duration-200
        hover:border-[#e8b9c0] hover:bg-[#fff1f2]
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
        <Trash2
          className="h-4 w-4 transition-transform group-hover:scale-105"
          aria-hidden="true"
        />
      )}
    </button>
  );
}
