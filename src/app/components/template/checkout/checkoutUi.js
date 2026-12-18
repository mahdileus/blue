export const sectionClass = `
  min-w-0 rounded-3xl border border-border
  bg-white p-4 sm:p-6
`;

export const inputClass = `
  min-h-11 w-full rounded-xl
  border border-border bg-white px-3 py-2.5
  text-sm text-text-dark
  placeholder:text-text-muted/60
  outline-none transition-colors
  focus:border-action focus:ring-2 focus:ring-action/10
  disabled:cursor-not-allowed disabled:opacity-60
`;

export const primaryClass = `
  inline-flex min-h-11 items-center justify-center gap-2
  rounded-full bg-action px-5 py-3
  text-sm font-semibold text-white
  transition-colors hover:bg-text-dark
  focus-visible:outline-2 focus-visible:outline-offset-2
  focus-visible:outline-action
  disabled:cursor-not-allowed disabled:opacity-50
`;

export const secondaryClass = `
  inline-flex min-h-11 items-center justify-center gap-2
  rounded-sm border border-border bg-white px-4 py-2.5
  text-xs font-medium text-text-dark
  transition-colors hover:border-action hover:text-action
  focus-visible:outline-2 focus-visible:outline-offset-2
  focus-visible:outline-action
  disabled:cursor-not-allowed disabled:opacity-50
`;

export function toNumber(value, fallback = 0) {
  if (value == null || value === "") return fallback;

  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

export function formatPrice(value) {
  return `${toNumber(value).toLocaleString("fa-IR")} تومان`;
}

export function toEnglishDigits(value) {
  return String(value ?? "")
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)));
}