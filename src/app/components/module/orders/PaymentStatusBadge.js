const PAYMENT_STATUS_MAP = {
  unpaid: {
    label: "پرداخت نشده",
    className: "border-border bg-light-gray text-text-muted",
  },
  pending: {
    label: "در انتظار پرداخت",
    className: "border-amber-200 bg-amber-50 text-amber-800",
  },
  paid: {
    label: "پرداخت شده",
    className: "border-emerald-200 bg-emerald-50 text-emerald-800",
  },
  failed: {
    label: "پرداخت ناموفق",
    className: "border-rose-200 bg-rose-50 text-rose-700",
  },
  refunded: {
    label: "عودت وجه",
    className: "border-primary/25 bg-fourth text-action",
  },
  cancelled: {
    label: "لغو پرداخت",
    className: "border-border bg-light-gray text-text-muted",
  },
};

export default function PaymentStatusBadge({ status }) {
  const value = String(status || "").trim().toLowerCase();

  const normalizedStatus =
    value === "canceled" ? "cancelled" : value;

  const config = PAYMENT_STATUS_MAP[normalizedStatus] || {
    label: "پرداخت نامشخص",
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
      <span className="sr-only">وضعیت پرداخت: </span>
      {config.label}
    </span>
  );
}