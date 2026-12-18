
"use client";

import {
  Save,
  RotateCcw,
  LoaderCircle,
  AlertCircle,
  CheckCircle2,
  ChevronDown,
} from "lucide-react";

export default function BulkPriceSaveBar({
  show,
  saving,
  changedCount,
  message,
  errors,
  onSave,
  onDiscard,
}) {
  if (!show && !message) return null;

  const errorList = Array.isArray(errors)
    ? errors
    : [];

  const count = Number(changedCount || 0);

  return (
    <>
      {/* Prevent content from being hidden behind the bar */}
      <div
        aria-hidden="true"
        className="h-28 sm:h-24"
      />

      <div
        dir="rtl"
        role="region"
        aria-label="ذخیره تغییرات قیمت"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[#ebe9f3] bg-white/95 px-3 py-3 shadow-[0_-8px_30px_rgba(16,38,87,0.08)] backdrop-blur-xl sm:px-5"
      >
        <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Summary */}
          <div className="flex min-w-0 items-start gap-3">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                show
                  ? "bg-[#eceff5] text-[#003CFF]"
                  : "bg-[#edf8f1] text-[#24734e]"
              }`}
            >
              {show ? (
                <Save className="h-5 w-5" />
              ) : (
                <CheckCircle2 className="h-5 w-5" />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-xs font-bold text-[#141414]">
                  {show
                    ? "تغییرات ذخیره‌نشده"
                    : "نتیجه ذخیره‌سازی"}
                </h3>

                {show && (
                  <span className="rounded-lg bg-[#e8eef7] px-2.5 py-1 text-[10px] font-bold text-[#003CFF]">
                    {count.toLocaleString("fa-IR")} آیتم
                  </span>
                )}
              </div>

              <p
                role="status"
                aria-live="polite"
                className="mt-1 text-[11px] leading-5 text-[#5b6e94]"
              >
                {message ||
                  "فقط تغییرات واقعی برای ذخیره‌سازی ارسال می‌شوند."}
              </p>

              {errorList.length > 0 && (
                <details className="group mt-2">
                  <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 text-[11px] font-semibold text-[#c74755]">
                    <AlertCircle className="h-3.5 w-3.5" />
                    مشاهده خطاها
                    <span>
                      ({errorList.length.toLocaleString("fa-IR")})
                    </span>
                    <ChevronDown className="h-3.5 w-3.5 transition-transform group-open:rotate-180" />
                  </summary>

                  <div className="mt-2 max-h-28 max-w-2xl space-y-1 overflow-y-auto rounded-xl border border-[#f0d5d8] bg-[#fff7f7] p-3">
                    {errorList.map((error, index) => (
                      <p
                        key={index}
                        className="break-words text-[11px] leading-5 text-[#a23d4b]"
                      >
                        {typeof error === "string"
                          ? error
                          : error?.message ||
                            error?.error ||
                            JSON.stringify(error)}
                      </p>
                    ))}
                  </div>
                </details>
              )}
            </div>
          </div>

          {/* Actions */}
          {show && (
            <div className="flex shrink-0 items-center gap-2 self-end lg:self-auto">
              <button
                type="button"
                disabled={saving}
                onClick={onDiscard}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-[#ebe9f3] bg-white px-4 text-xs font-semibold text-[#526582] transition-colors hover:bg-[#f8f9fb] hover:text-[#141414] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <RotateCcw className="h-4 w-4" />
                لغو تغییرات
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={onSave}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#141414] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#003CFF] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? (
                  <LoaderCircle className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}

                {saving
                  ? "در حال ذخیره..."
                  : "ذخیره تغییرات"}
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
