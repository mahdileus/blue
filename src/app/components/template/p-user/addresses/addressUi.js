export const addressButtonClass = `
  inline-flex min-h-10 items-center justify-center gap-2
  rounded-2xl border border-border bg-white px-3 py-2
  text-xs font-semibold text-text-dark transition-colors
  hover:border-primary hover:text-action
  focus-visible:outline-2 focus-visible:outline-offset-2
  focus-visible:outline-action
  disabled:cursor-not-allowed disabled:opacity-50
`;

export const addressPrimaryClass = `
  inline-flex min-h-10 items-center justify-center gap-2
  rounded-full bg-action px-4 py-2
  text-xs font-semibold text-white transition-opacity
  hover:opacity-90
  focus-visible:outline-2 focus-visible:outline-offset-2
  focus-visible:outline-action
  disabled:cursor-not-allowed disabled:opacity-50
`;

export function normalizeDigits(value) {
  return String(value ?? "")
    .replace(/[۰-۹]/g, (digit) =>
      String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit))
    )
    .replace(/[٠-٩]/g, (digit) =>
      String("٠١٢٣٤٥٦٧٨٩".indexOf(digit))
    );
}

export function getErrorMessage(error, fallback) {
  return typeof error?.message === "string"
    ? error.message
    : fallback;
}