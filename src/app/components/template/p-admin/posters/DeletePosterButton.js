
"use client";

import { useState } from "react";
import { Loader2, Trash2 } from "lucide-react";

export default function DeletePosterButton({ posterId, onDeleted }) {
  const [loading, setLoading] = useState(false);

  const deleteHandler = async () => {
    const isConfirmed = window.confirm(
      "آیا از حذف این پوستر مطمئن هستید؟"
    );

    if (!isConfirmed) return;

    try {
      setLoading(true);

      const res = await fetch(`/api/admin/posters/${posterId}`, {
        method: "DELETE",
      });

      const data = await res.json();

      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "حذف پوستر با خطا مواجه شد");
      }

      onDeleted?.();
    } catch (err) {
      alert(err.message || "حذف پوستر با خطا مواجه شد");
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={deleteHandler}
      disabled={loading}
      title={loading ? "در حال حذف" : "حذف پوستر"}
      aria-label="حذف پوستر"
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
