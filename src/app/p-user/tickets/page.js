import { FiMessageSquare } from "react-icons/fi";
import { redirect } from "next/navigation";

import TicketsClient from "@/app/components/template/p-user/tickets/TicketsClient";
import { authUser } from "@/utils/auth-server";

export default async function TicketsPage() {
  const user = await authUser();

  if (!user) {
    redirect("/login-register");
  }

  return (
    <section
      dir="rtl"
      aria-labelledby="tickets-heading"
      className="min-w-0 space-y-5 font-yekan-bakh text-text"
    >
      <header className="rounded-md border border-border bg-white p-4 sm:p-5">
        <div className="flex items-center gap-2.5">
          <FiMessageSquare
            size={20}
            aria-hidden="true"
            className="shrink-0 text-action"
          />

          <h1
            id="tickets-heading"
            className="text-lg font-bold text-text-dark sm:text-xl"
          >
            تیکت‌های من
          </h1>
        </div>

        <p className="mt-2 text-sm leading-7 text-text-muted">
          درخواست خود را ثبت کنید و پاسخ پشتیبانی را از همین بخش پیگیری کنید.
        </p>
      </header>

      <TicketsClient />
    </section>
  );
}