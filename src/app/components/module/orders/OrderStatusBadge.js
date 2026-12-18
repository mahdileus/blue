const ORDER_STATUS_MAP = {
  pending: {
    label: "در انتظار بررسی",
    className: "border-amber-200 bg-amber-50 text-amber-800",
  },
  processing: {
    label: "در حال پردازش",
    className: "border-primary/25 bg-fourth text-action",
  },
  shipped: {
    label: "ارسال شده",
    className: "border-sky-200 bg-sky-50 text-sky-800",
  },
  delivered: {
    label: "تحویل شده",
    className: "border-emerald-200 bg-emerald-50 text-emerald-800",
  },
  cancelled: {
    label: "لغو شده",
    className: "border-rose-200 bg-rose-50 text-rose-700",
  },
  returned: {
    label: "مرجوع شده",
    className: "border-border bg-light-gray text-text-muted",
  },
};

export default function OrderStatusBadge({ status }) {
  const value = String(status || "").trim().toLowerCase();

  const normalizedStatus =
    value === "canceled" ? "cancelled" : value;

  const config = ORDER_STATUS_MAP[normalizedStatus] || {
    label: "وضعیت نامشخص",
    className: "border-border bg-light-gray text-text-muted",
  };

  return (
    <span
      className={`
        inline-flex items-center rounded border
        px-2 py-0.5 text-[10px] font-medium leading-5
        ${config.className}
      `}
    >
      <span className="sr-only">وضعیت سفارش: </span>
      {config.label}
    </span>
  );
}