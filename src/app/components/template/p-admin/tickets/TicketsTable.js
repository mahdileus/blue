import Link from "next/link";
import { Eye, Inbox, Loader2 } from "lucide-react";

const statuses = {
  pending: {
    label: "در انتظار پاسخ",
    style: "border-[#e4c998] bg-[#f5e5c9] text-[#8a5313]",
  },
  answered: {
    label: "پاسخ داده‌شده",
    style: "border-[#b3d7c2] bg-[#d5ecdf] text-[#166044]",
  },
  closed: {
    label: "بسته‌شده",
    style: "border-[#cbd5e1] bg-[#e2e8f0] text-[#475569]",
  },
};

const priorities = {
  high: {
    label: "زیاد",
    style: "border-[#e7b7bd] bg-[#f3dada] text-[#a52332]",
  },
  medium: {
    label: "متوسط",
    style: "border-[#e4c998] bg-[#f5e5c9] text-[#8a5313]",
  },
  low: {
    label: "کم",
    style: "border-[#becbe1] bg-[#dde4f0] text-[#003CFF]",
  },
};

const unknown = {
  label: "نامشخص",
  style: "border-[#cbd5e1] bg-[#e2e8f0] text-[#475569]",
};

function Badge({ config, dot = false }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${config.style}`}
    >
      {dot && (
        <span
          aria-hidden="true"
          className="h-[5px] w-[5px] shrink-0 rounded-full bg-current"
        />
      )}

      {config.label}
    </span>
  );
}

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString("fa-IR");
}

export default function TicketsTable({ tickets = [], loading }) {
  return (
    <div className="overflow-x-auto">
      <table
        aria-label="فهرست تیکت‌ها"
        aria-busy={loading}
        className="w-full min-w-[980px] border-collapse text-right text-xs"
      >
        <thead className="border-b border-[#e5eaf2] bg-[#fbfcfe] text-[#5b6e94]">
          <tr>
            {[
              "عنوان",
              "کاربر",
              "دپارتمان",
              "وضعیت",
              "اولویت",
              "آخرین به‌روزرسانی",
            ].map((title) => (
              <th
                key={title}
                scope="col"
                className="whitespace-nowrap px-4 py-3.5 font-medium"
              >
                {title}
              </th>
            ))}

            <th
              scope="col"
              className="px-4 py-3.5 text-center font-medium"
            >
              مشاهده
            </th>
          </tr>
        </thead>

        <tbody className="divide-y divide-[#eceff5]">
          {loading ? (
            <tr>
              <td colSpan={7} className="px-4 py-16">
                <div
                  role="status"
                  className="flex items-center justify-center gap-2 text-[#5b6e94]"
                >
                  <Loader2
                    className="h-4 w-4 animate-spin text-[#003CFF] motion-reduce:animate-none"
                    aria-hidden="true"
                  />
                  در حال دریافت تیکت‌ها…
                </div>
              </td>
            </tr>
          ) : tickets.length === 0 ? (
            <tr>
              <td colSpan={7} className="px-4 py-16 text-center">
                <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[#eceff5] text-[#5b6e94]">
                  <Inbox className="h-5 w-5" aria-hidden="true" />
                </div>

                <p className="font-semibold text-[#4263ce]">
                  تیکتی پیدا نشد
                </p>

                <p className="mt-2 text-[#6a6663]">
                  در صورت فعال بودن فیلترها، آن‌ها را تغییر دهید.
                </p>
              </td>
            </tr>
          ) : (
            tickets.map((ticket) => (
              <tr
                key={ticket._id}
                className="transition-colors hover:bg-[#f8f9fb]"
              >
                <td className="px-4 py-4">
                  <Link
                    href={`/p-admin/tickets/${ticket._id}`}
                    title={ticket.title}
                    className="line-clamp-2 min-w-[180px] max-w-[280px] rounded font-semibold leading-6 text-[#141414] hover:text-[#003CFF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#003cff]"
                  >
                    {ticket.title || "بدون عنوان"}
                  </Link>
                </td>

                <td className="px-4 py-4 text-[#526582]">
                  <span
                    title={ticket.user?.name || ticket.user?.email || ""}
                    className="block max-w-[180px] truncate"
                  >
                    <bdi>
                      {ticket.user?.name || ticket.user?.email || "—"}
                    </bdi>
                  </span>
                </td>

                <td className="px-4 py-4 text-[#647793]">
                  <span className="block max-w-[150px] truncate">
                    {ticket.department?.title || "—"}
                  </span>
                </td>

                <td className="px-4 py-4">
                  <Badge
                    config={statuses[ticket.status] || unknown}
                    dot
                  />
                </td>

                <td className="px-4 py-4">
                  <Badge config={priorities[ticket.priority] || unknown} />
                </td>

                <td className="whitespace-nowrap px-4 py-4 tabular-nums text-[#647793]">
                  {formatDate(ticket.updatedAt)}
                </td>

                <td className="px-4 py-4 text-center">
                  <Link
                    href={`/p-admin/tickets/${ticket._id}`}
                    title="مشاهده و پاسخ"
                    aria-label={`مشاهده تیکت ${ticket.title || ""}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#d8e0ee] bg-white text-[#4263ce] transition-colors hover:border-[#b8c7e0] hover:bg-[#e8eef7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#003cff] focus-visible:ring-offset-2"
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}