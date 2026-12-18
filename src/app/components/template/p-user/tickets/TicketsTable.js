import Link from "next/link";
import { FiArrowLeft, FiInbox, FiLoader } from "react-icons/fi";

const statuses = {
  pending: {
    label: "در انتظار پاسخ",
    style: "border-amber-200 bg-amber-50 text-amber-800",
  },
  answered: {
    label: "پاسخ داده‌شده",
    style: "border-emerald-200 bg-emerald-50 text-emerald-800",
  },
  closed: {
    label: "بسته‌شده",
    style: "border-border bg-light-gray text-text-muted",
  },
};

const priorities = {
  low: {
    label: "کم",
    style: "border-border bg-light-gray text-text-muted",
  },
  medium: {
    label: "متوسط",
    style: "border-amber-200 bg-amber-50 text-amber-800",
  },
  high: {
    label: "زیاد",
    style: "border-rose-200 bg-rose-50 text-rose-700",
  },
};

const linkClass =
  "rounded text-action transition-colors hover:text-primary " +
  "focus-visible:outline-none focus-visible:ring-2 " +
  "focus-visible:ring-primary focus-visible:ring-offset-2";

function getConfig(map, value) {
  const key = String(value || "").trim().toLowerCase();

  return map[key] || {
    label: "نامشخص",
    style: "border-border bg-light-gray text-text-muted",
  };
}

function Badge({ config }) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-md border px-2 py-1 text-xs font-medium ${config.style}`}
    >
      {config.label}
    </span>
  );
}

function formatDate(value) {
  if (!value) return "ثبت نشده";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "ثبت نشده";

  return new Intl.DateTimeFormat("fa-IR", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "Asia/Tehran",
  }).format(date);
}

function ticketHref(ticket) {
  return `/p-user/tickets/${encodeURIComponent(String(ticket._id))}`;
}

export default function TicketsTable({
  tickets = [],
  loading = false,
  hasFilters = false,
}) {
  if (loading) {
    return (
      <div
        role="status"
        className="flex min-h-60 items-center justify-center gap-2 p-6 text-sm text-text-muted"
      >
        <FiLoader
          size={18}
          aria-hidden="true"
          className="text-action motion-safe:animate-spin"
        />
        در حال دریافت تیکت‌ها…
      </div>
    );
  }

  if (!tickets.length) {
    return (
      <div className="px-5 py-14 text-center">
        <FiInbox
          size={28}
          aria-hidden="true"
          className="mx-auto text-action"
        />

        <h2 className="mt-4 text-base font-bold text-text-dark">
          {hasFilters ? "تیکتی با این فیلترها پیدا نشد" : "هنوز تیکتی ثبت نکرده‌اید"}
        </h2>

        <p className="mx-auto mt-2 max-w-md text-sm leading-7 text-text-muted">
          {hasFilters
            ? "عبارت جستجو یا وضعیت انتخاب‌شده را تغییر دهید."
            : "برای ارتباط با پشتیبانی، از دکمه «تیکت جدید» استفاده کنید."}
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="divide-y divide-border md:hidden">
        {tickets.map((ticket) => (
          <article key={String(ticket._id)} className="space-y-4 p-4">
            <h2 className="break-words text-sm font-bold leading-7 text-text-dark">
              <Link
                href={ticketHref(ticket)}
                className="rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                {ticket.title || "بدون عنوان"}
              </Link>
            </h2>

            <dl className="flex flex-wrap gap-x-5 gap-y-3">
              <div>
                <dt className="mb-1.5 text-xs text-text-muted">وضعیت</dt>
                <dd>
                  <Badge config={getConfig(statuses, ticket.status)} />
                </dd>
              </div>

              <div>
                <dt className="mb-1.5 text-xs text-text-muted">اولویت</dt>
                <dd>
                  <Badge config={getConfig(priorities, ticket.priority)} />
                </dd>
              </div>
            </dl>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
              <p className="text-xs leading-6 text-text-muted">
                آخرین به‌روزرسانی:{" "}
                {formatDate(ticket.updatedAt || ticket.createdAt)}
              </p>

              <Link
                href={ticketHref(ticket)}
                aria-label={`مشاهده تیکت ${ticket.title || "بدون عنوان"}`}
                className={`${linkClass} inline-flex items-center gap-1.5 text-xs font-medium`}
              >
                مشاهده
                <FiArrowLeft size={14} aria-hidden="true" />
              </Link>
            </div>
          </article>
        ))}
      </div>

      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[680px] border-collapse text-right text-sm">
          <caption className="sr-only">فهرست تیکت‌های پشتیبانی شما</caption>

          <thead className="border-b border-border bg-light-gray text-text-muted">
            <tr>
              {[
                "عنوان درخواست",
                "وضعیت",
                "اولویت",
                "آخرین به‌روزرسانی",
                "مشاهده",
              ].map((title) => (
                <th
                  key={title}
                  scope="col"
                  className="whitespace-nowrap px-5 py-3.5 text-xs font-medium"
                >
                  {title}
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-border">
            {tickets.map((ticket) => (
              <tr
                key={String(ticket._id)}
                className="transition-colors hover:bg-light-gray"
              >
                <th scope="row" className="px-5 py-4 text-right font-medium">
                  <Link
                    href={ticketHref(ticket)}
                    className="block max-w-sm break-words rounded leading-7 text-text-dark transition-colors hover:text-action focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    {ticket.title || "بدون عنوان"}
                  </Link>
                </th>

                <td className="px-5 py-4">
                  <Badge config={getConfig(statuses, ticket.status)} />
                </td>

                <td className="px-5 py-4">
                  <Badge config={getConfig(priorities, ticket.priority)} />
                </td>

                <td className="whitespace-nowrap px-5 py-4 text-xs text-text-muted">
                  {formatDate(ticket.updatedAt || ticket.createdAt)}
                </td>

                <td className="px-5 py-4">
                  <Link
                    href={ticketHref(ticket)}
                    aria-label={`مشاهده تیکت ${ticket.title || "بدون عنوان"}`}
                    className={`${linkClass} inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium`}
                  >
                    مشاهده
                    <FiArrowLeft size={14} aria-hidden="true" />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}