
"use client";

import Link from "next/link";
import { ExternalLink, LayoutDashboard } from "lucide-react";
import NotificationBell from "../../common/notifications/NotificationBell";

export default function TopbarClient({
  fullName = "کاربر",
  initials = "U",
}) {
  return (
    <header
      dir="rtl"
      className="sticky top-0 z-20 min-w-0 px-3 pt-3 md:px-4 lg:px-6"
    >
      <div className="flex min-h-[68px] w-full items-center justify-between gap-3 rounded-2xl border border-[#ebe9f3] bg-white px-3 py-2.5 md:px-5">
        {/* Welcome */}
        <div className="flex min-w-0 flex-1 items-center gap-3 pr-12 md:pr-0">
          <div className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eceff5] text-[#003CFF] md:flex">
            <LayoutDashboard className="h-5 w-5" />
          </div>

          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-[#141414] sm:text-sm">
              <span className="text-[#5b6e94]">خوش آمدید، </span>
              {fullName}
            </p>

            <p className="mt-1 hidden text-[11px] text-[#6a6663] sm:block">
              مدیریت فروشگاه دیجی باربر
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex shrink-0 items-center gap-2">
          <Link
            href="/"
            title="مشاهده فروشگاه"
            aria-label="مشاهده فروشگاه"
            className="hidden h-9 items-center gap-2 rounded-lg border border-[#ebe9f3] bg-[#f8f9fb] px-3 text-xs font-medium text-[#526582] transition-colors hover:bg-[#eceff5] sm:inline-flex"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">مشاهده سایت</span>
          </Link>

          <NotificationBell pageHref="/p-admin/notifications" />

          <div
            title={fullName}
            aria-label={`کاربر: ${fullName}`}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#becbe1] bg-[#dde4f0] text-xs font-bold text-[#003CFF] sm:h-10 sm:w-10"
          >
            {initials}
          </div>
        </div>
      </div>
    </header>
  );
}
