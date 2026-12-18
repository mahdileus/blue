
"use client";

import Link from "next/link";
import { Images, Plus, AlertCircle, Loader2 } from "lucide-react";
import useAdminPosters from "@/hooks/useAdminPosters";
import PostersTable from "./PostersTable";

export default function PostersPage() {
  const { posters, loading, error, refetch } = useAdminPosters();

  return (
    <div dir="rtl" className="space-y-5 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#ebe9f3] bg-[#eceff5] text-[#003CFF]">
            <Images className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-[#141414] md:text-xl">
              مدیریت پوسترها
            </h1>
            <p className="mt-1 text-xs text-[#5b6e94]">
              مشاهده، ویرایش و حذف پوسترهای فروشگاه
            </p>
          </div>
        </div>

        <Link
          href="/p-admin/posters/create"
          className="inline-flex items-center gap-2 rounded-lg bg-[#003CFF] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#141414] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#003cff]"
        >
          <Plus className="h-4 w-4" />
          ایجاد پوستر جدید
        </Link>
      </div>

      {loading ? (
        <div role="status" className="rounded-2xl border border-[#ebe9f3] bg-white p-5">
          <div className="mb-4 flex items-center gap-2 text-xs text-[#5b6e94]">
            <Loader2 className="h-4 w-4 animate-spin text-[#003CFF]" />
            در حال دریافت پوسترها...
          </div>
          <div className="space-y-3">
            {[1, 2, 3, 4].map((item) => (
              <div
                key={item}
                className="h-14 animate-pulse rounded-xl bg-[#eceff5]"
              />
            ))}
          </div>
        </div>
      ) : error ? (
        <div role="alert" className="flex items-center gap-2 rounded-xl border border-[#e7b7bd] bg-[#fbf0f1] px-4 py-3 text-xs text-[#a52332]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      ) : (
        <PostersTable posters={posters} onDeleted={refetch} />
      )}
    </div>
  );
}
