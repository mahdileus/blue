
"use client";

import { useEffect, useState } from "react";
import { AlertCircle, ImageOff, Loader2 } from "lucide-react";
import PosterForm from "./PosterForm";

export default function EditPosterContainer({ posterId }) {
  const [poster, setPoster] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const fetchPoster = async () => {
      try {
        setLoading(true);
        setError("");

        const res = await fetch(`/api/admin/posters/${posterId}`, {
          cache: "no-store",
        });

        const data = await res.json();

        if (!res.ok || !data?.success) {
          throw new Error(data?.message || "خطا در دریافت اطلاعات پوستر");
        }

        if (!cancelled) setPoster(data.data || null);
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "خطا در دریافت اطلاعات پوستر");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    if (posterId) {
      fetchPoster();
    } else {
      setLoading(false);
    }

    return () => {
      cancelled = true;
    };
  }, [posterId]);

  if (loading) {
    return (
      <div className="space-y-4" role="status">
        <div className="flex items-center gap-2 text-xs text-[#5b6e94]">
          <Loader2 className="h-4 w-4 animate-spin text-[#003CFF]" />
          در حال دریافت اطلاعات پوستر...
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="h-11 animate-pulse rounded-lg bg-[#eceff5]"
            />
          ))}
        </div>
        <div className="h-40 animate-pulse rounded-xl bg-[#eceff5]" />
      </div>
    );
  }

  if (error) {
    return (
      <div role="alert" className="flex items-center gap-2 rounded-xl border border-[#e7b7bd] bg-[#fbf0f1] px-4 py-3 text-xs text-[#a52332]">
        <AlertCircle className="h-4 w-4 shrink-0" />
        {error}
      </div>
    );
  }

  if (!poster) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-[#5b6e94]">
        <ImageOff className="mb-3 h-8 w-8" />
        <p className="text-sm font-semibold">پوستری برای ویرایش پیدا نشد</p>
      </div>
    );
  }

  return <PosterForm mode="edit" initialData={poster} />;
}
