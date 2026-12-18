export const dashboardCardClass =
  "min-w-0 rounded-2xl border border-border bg-white";

export const dashboardButtonClass = `
  inline-flex min-h-10 items-center justify-center gap-2
  rounded-2xl border border-border bg-white px-3 py-2
  text-xs font-semibold text-text-dark transition-colors
  hover:border-primary hover:text-action
  focus-visible:outline-2 focus-visible:outline-offset-2
  focus-visible:outline-action
  disabled:cursor-not-allowed disabled:opacity-50
`;

export const profileFields = [
  { key: "name", label: "نام و نام خانوادگی" },
  { key: "phone", label: "شماره موبایل" },
  { key: "idCard", label: "کد ملی" },
  { key: "email", label: "ایمیل" },
];

export function hasValue(value) {
  return String(value ?? "").trim().length > 0;
}

export function formatNumber(value) {
  const number = Number(value);

  return new Intl.NumberFormat("fa-IR").format(
    Number.isFinite(number) ? number : 0
  );
}

export function formatMembershipDate(value) {
  if (!value) return null;

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return null;

  return {
    iso: date.toISOString(),
    label: date.toLocaleDateString("fa-IR", {
      year: "numeric",
      month: "long",
      day: "numeric",
      timeZone: "Asia/Tehran",
    }),
  };
}

export function normalizeDigits(value) {
  return String(value ?? "")
    .replace(/[۰-۹]/g, (digit) =>
      String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit))
    )
    .replace(/[٠-٩]/g, (digit) =>
      String("٠١٢٣٤٥٦٧٨٩".indexOf(digit))
    );
}