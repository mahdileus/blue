"use client";

import { Loader2 } from "lucide-react";

const statusStyles = {
  pending: "border-[#e4c998] bg-[#f5e5c9] text-[#8a5313]",
  answered: "border-[#b3d7c2] bg-[#d5ecdf] text-[#166044]",
  closed: "border-[#cbd5e1] bg-[#e2e8f0] text-[#475569]",
};

const priorityStyles = {
  low: "border-[#becbe1] bg-[#dde4f0] text-[#003CFF]",
  medium: "border-[#e4c998] bg-[#f5e5c9] text-[#8a5313]",
  high: "border-[#e7b7bd] bg-[#f3dada] text-[#a52332]",
};

const selectClass =
  "h-9 min-w-0 w-full rounded-lg border px-2 text-xs font-semibold " +
  "outline-none focus-visible:ring-2 focus-visible:ring-[#003cff] " +
  "focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60";

export default function TicketMeta({
  ticket,
  onChange,
  disabled = false,
  saving = false,
}) {
  return (
    <div className="border-y border-[#e5eaf2] bg-[#f8f9fb] px-4 py-4 sm:px-5">
      <div className="grid grid-cols-1 items-end gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="min-w-0">
          <p className="mb-2 text-[11px] text-[#5b6e94]">
            کاربر
          </p>

          <p className="break-words text-xs font-semibold leading-6 text-[#4263ce]">
            <bdi>
              {ticket.user?.name || ticket.user?.email || "—"}
            </bdi>
          </p>
        </div>

        <div className="min-w-0">
          <p className="mb-2 text-[11px] text-[#5b6e94]">
            دپارتمان
          </p>

          <p className="text-xs font-medium leading-6 text-[#4263ce]">
            {ticket.department?.title || "—"}
          </p>
        </div>

        <label className="flex min-w-0 flex-col gap-2 text-[11px] text-[#5b6e94]">
          وضعیت تیکت
          <select
            disabled={disabled}
            value={ticket.status}
            onChange={(event) =>
              onChange({
                status: event.target.value,
                priority: ticket.priority,
              })
            }
            className={`${selectClass} ${
              statusStyles[ticket.status] ||
              "border-[#cbd5e1] bg-white text-[#475569]"
            }`}
          >
            <option value="pending">در انتظار پاسخ</option>
            <option value="answered">پاسخ داده‌شده</option>
            <option value="closed">بسته‌شده</option>
          </select>
        </label>

        <label className="flex min-w-0 flex-col gap-2 text-[11px] text-[#5b6e94]">
          اولویت
          <select
            disabled={disabled}
            value={ticket.priority}
            onChange={(event) =>
              onChange({
                status: ticket.status,
                priority: event.target.value,
              })
            }
            className={`${selectClass} ${
              priorityStyles[ticket.priority] ||
              "border-[#cbd5e1] bg-white text-[#475569]"
            }`}
          >
            <option value="low">کم</option>
            <option value="medium">متوسط</option>
            <option value="high">زیاد</option>
          </select>
        </label>
      </div>

      {saving && (
        <p
          role="status"
          className="mt-3 flex items-center gap-1.5 text-[11px] text-[#647793]"
        >
          <Loader2
            className="h-3 w-3 animate-spin motion-reduce:animate-none"
            aria-hidden="true"
          />
          در حال ذخیره تغییرات…
        </p>
      )}
    </div>
  );
}