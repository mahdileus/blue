
"use client";

import Link from "next/link";
import { ArrowRight, Pencil } from "lucide-react";
import EditPosterContainer from "./EditPosterContainer";

export default function EditPosterPage({ posterId }) {
  return (
    <div dir="rtl" className="space-y-5 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#ebe9f3] bg-[#eceff5] text-[#003CFF]">
            <Pencil className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-[#141414] md:text-xl">
              ویرایش پوستر
            </h1>
            <p className="mt-1 text-xs text-[#5b6e94]">
              مدیریت اطلاعات و تصاویر پوستر
            </p>
          </div>
        </div>

        <Link
          href="/p-admin/posters"
          className="inline-flex items-center gap-2 rounded-lg border border-[#d5deed] bg-white px-3.5 py-2 text-xs font-semibold text-[#4263ce] transition hover:bg-[#eceff5]"
        >
          <ArrowRight className="h-4 w-4" />
          بازگشت
        </Link>
      </div>

      <div className="rounded-2xl border border-[#ebe9f3] bg-white p-4 md:p-6">
        <EditPosterContainer posterId={posterId} />
      </div>
    </div>
  );
}
