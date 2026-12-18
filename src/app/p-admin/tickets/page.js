import { MessagesSquare } from "lucide-react";
import { redirect } from "next/navigation";

import TicketsClient from "@/app/components/template/p-admin/tickets/TicketsClient";
import { authAdmin } from "@/utils/auth-server";

export default async function TicketsPage() {
  const admin = await authAdmin();

  if (!admin) redirect("/");

  return (
    <section
      dir="rtl"
      className="min-w-0 space-y-5 p-3 text-[#102657] sm:p-6"
    >
      <header className="flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#d5deed] bg-[#eef2f9] text-[#2b4685]">
          <MessagesSquare className="h-5 w-5" aria-hidden="true" />
        </div>

        <div>
          <h1 className="text-lg font-bold">مدیریت تیکت‌ها</h1>

          <p className="mt-1 text-xs leading-6 text-[#71809a]">
            بررسی درخواست‌ها و پاسخ‌گویی به کاربران
          </p>
        </div>
      </header>

      <TicketsClient />
    </section>
  );
}