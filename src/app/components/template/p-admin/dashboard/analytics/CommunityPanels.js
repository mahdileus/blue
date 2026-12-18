import Link from "next/link";
import { Card, Empty, number, date } from "./Display";
import { growth } from "@/utils/dashboardPeriods";
export function UserPanel({ users, registrations, partnerPending }) {
  const change = growth(registrations.count, registrations.previous);
  return (
    <Card title="کاربران جدید" subtitle="آخرین ۶ ثبت‌نام سایت · مستقل از بازه">
      <div className="mb-4 rounded-xl bg-slate-50 p-3 text-xs leading-6">
        <p>
          ثبت‌نام در بازه انتخابی:{" "}
          <strong>{number(registrations.count)}</strong>
        </p>
        <p className="text-slate-400">
          {change === null
            ? "دوره قبل صفر بوده؛ درصد قابل محاسبه نیست"
            : `${change > 0 ? "+" : ""}${number(change)}٪ نسبت به بازه قبلی هم‌طول`}
        </p>
      </div>
      {users.length ? (
        <ul className="divide-y divide-slate-100">
          {users.map((user) => (
            <li
              key={user._id}
              className="flex justify-between gap-3 py-3 text-xs"
            >
              <div>
                <p className="font-medium text-slate-700">
                  {user.name || "بدون نام"}
                </p>
                <p className="mt-1 text-slate-400">
                  {user.role === "ADMIN"
                    ? "مدیر"
                    : user.customerType === "PARTNER" &&
                        user.partnerStatus === "APPROVED"
                      ? "همکار تأییدشده"
                      : "کاربر"}
                </p>
              </div>
              <span className="text-slate-400">{date(user.createdAt)}</span>
            </li>
          ))}
        </ul>
      ) : (
        <Empty />
      )}
      <Link
        href="/p-admin/users"
        className="mt-4 block text-xs text-indigo-600"
      >
        مدیریت کاربران · {number(partnerPending)} درخواست همکاری در انتظار
      </Link>
    </Card>
  );
}
export function TicketPanel({ support }) {
  const priority = { high: "زیاد", medium: "متوسط", low: "کم" };
  return (
    <Card
      title="تیکت‌های قابل پیگیری"
      subtitle="وضعیت فعلی · قدیمی‌ترین درخواست‌ها در اولویت نمایش"
    >
      <div className="mb-4 grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-slate-50 p-3 text-xs">
          در انتظار پاسخ
          <strong className="mt-2 block text-xl">
            {number(support.pendingCount)}
          </strong>
        </div>
        <div className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800">
          اولویت زیاد
          <strong className="mt-2 block text-xl">
            {number(support.highPriority)}
          </strong>
        </div>
      </div>
      {support.pendingTickets.length ? (
        <ul className="divide-y divide-slate-100">
          {support.pendingTickets.map((ticket) => (
            <li key={ticket._id} className="py-3">
              <p className="text-sm text-slate-700">{ticket.title}</p>
              <div className="mt-2 flex justify-between text-xs text-slate-400">
                <span>اولویت {priority[ticket.priority] || "نامشخص"}</span>
                <span>{date(ticket.createdAt)}</span>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <Empty>تیکتی در انتظار پاسخ نیست.</Empty>
      )}
      <Link
        href="/p-admin/tickets"
        className="mt-4 block text-xs text-indigo-600"
      >
        مشاهده همه تیکت‌ها ←
      </Link>
    </Card>
  );
}
export function ContentPanel({ articles, total }) {
  return (
    <Card
      title="مرکز محتوا"
      subtitle={`${number(total)} مقاله ثبت‌شده · آخرین موارد`}
    >
      {articles.length ? (
        <ul className="divide-y divide-slate-100">
          {articles.map((article) => (
            <li key={article._id} className="py-3">
              <p className="text-sm leading-6 text-slate-700">
                {article.title}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                {date(article.createdAt)}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <Empty>مقاله‌ای ثبت نشده است.</Empty>
      )}
      <Link
        href="/p-admin/articles"
        className="mt-4 block text-xs text-indigo-600"
      >
        مدیریت مقالات ←
      </Link>
    </Card>
  );
}
export function ActivityPanel({ items }) {
  return (
    <Card
      title="فعالیت‌های اخیر"
      subtitle="آخرین ثبت‌نام‌ها، سفارش‌ها و تیکت‌ها · تازه‌سازی با دکمه به‌روزرسانی"
    >
      {items.length ? (
        <ol className="space-y-4">
          {items.map((item) => (
            <li key={item.id} className="border-r-2 border-indigo-100 pr-3">
              <div className="flex justify-between gap-2 text-xs">
                <span className="text-slate-700">{item.title}</span>
                <span className="text-slate-400">{date(item.createdAt)}</span>
              </div>
              <p className="mt-1 text-xs leading-6 text-slate-400">
                {item.text || "—"}
              </p>
            </li>
          ))}
        </ol>
      ) : (
        <Empty />
      )}
    </Card>
  );
}
export function QuickActions() {
  return (
    <Card title="اقدامات سریع" subtitle="دسترسی به بخش‌های مدیریت">
      <div className="grid grid-cols-2 gap-3">
        {[
          ["افزودن محصول", "products/create"],
          ["مدیریت کاربران", "users"],
          ["بررسی سفارش‌ها", "orders"],
          ["پاسخ به تیکت‌ها", "tickets"],
          ["مدیریت مقالات", "articles"],
          ["مدیریت محصولات", "products"],
        ].map(([title, path]) => (
          <Link
            key={path}
            className="rounded-xl border border-slate-100 px-4 py-5 text-xs transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
            href={`/p-admin/${path}`}
          >
            {title} ←
          </Link>
        ))}
      </div>
    </Card>
  );
}
