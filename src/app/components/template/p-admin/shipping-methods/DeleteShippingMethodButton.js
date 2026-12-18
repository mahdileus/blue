
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2, Loader2 } from "lucide-react";
import swal from "sweetalert";

export default function DeleteShippingMethodButton({ id, name }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const deleteHandler = async () => {
    if (loading) return;

    const willDelete = await swal({
      title: "حذف روش ارسال",
      text: `آیا از حذف "${name}" مطمئن هستی؟`,
      icon: "warning",
      buttons: ["لغو", "حذف"],
      dangerMode: true,
    });

    if (!willDelete) return;

    try {
      setLoading(true);

      const res = await fetch(`/api/admin/shipping-methods/${id}`, {
        method: "DELETE",
      });

      const result = await res.json();

      if (!res.ok) {
        throw new Error(result?.message || "خطا در حذف روش ارسال");
      }

      await swal({
        title: "موفق",
        text: "روش ارسال با موفقیت حذف شد",
        icon: "success",
        button: "باشه",
      });

      router.refresh();
    } catch (error) {
      console.error("DeleteShippingMethodButton error:", error);

      swal({
        title: "خطا",
        text: error.message || "حذف انجام نشد",
        icon: "error",
        button: "متوجه شدم",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={deleteHandler}
      disabled={loading}
      title={`حذف ${name}`}
      aria-label={`حذف ${name}`}
      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#e7c6cb] bg-[#fbf0f1] text-[#a52332] transition-colors hover:bg-[#f3dada] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#003cff] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40"
    >
      {loading ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : (
        <Trash2 className="h-3.5 w-3.5" />
      )}
    </button>
  );
}
