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
  low: {
    label: "کم",
    style: "border-[#becbe1] bg-[#dde4f0] text-[#003CFF]",
  },
  medium: {
    label: "متوسط",
    style: "border-[#e4c998] bg-[#f5e5c9] text-[#8a5313]",
  },
  high: {
    label: "زیاد",
    style: "border-[#e7b7bd] bg-[#f3dada] text-[#a52332]",
  },
};

const fallback = {
  label: "نامشخص",
  style: "border-[#cbd5e1] bg-[#e2e8f0] text-[#475569]",
};

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString("fa-IR");
}

export default function TicketMeta({ ticket }) {
  const status = statuses[ticket.status] || fallback;
  const priority = priorities[ticket.priority] || fallback;

  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-y border-[#e5eaf2] bg-[#f8f9fb] px-4 py-4 text-xs sm:px-5">
      <div className="flex items-center gap-2">
        <span className="text-[#5b6e94]">وضعیت</span>

        <span
          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${status.style}`}
        >
          <span
            aria-hidden="true"
            className="h-[5px] w-[5px] rounded-full bg-current"
          />
          {status.label}
        </span>
      </div>

      <div className="flex items-center gap-2">
        <span className="text-[#5b6e94]">اولویت</span>

        <span
          className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${priority.style}`}
        >
          {priority.label}
        </span>
      </div>

      <div className="flex items-center gap-2 sm:ms-auto">
        <span className="text-[#5b6e94]">تاریخ ثبت</span>

        <span className="tabular-nums text-[#526582]">
          {formatDate(ticket.createdAt)}
        </span>
      </div>
    </div>
  );
}