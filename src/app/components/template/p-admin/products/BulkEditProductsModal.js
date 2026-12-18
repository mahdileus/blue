
"use client";

import { useEffect, useId, useState } from "react";
import { useRouter } from "next/navigation";
import swal from "sweetalert";

import {
  X,
  Layers3,
  ChevronDown,
  Info,
  Check,
  LoaderCircle,
  AlertTriangle,
} from "lucide-react";

const ACTIONS = [
  {
    value: "set-price",
    label: "تنظیم قیمت ثابت",
    description:
      "قیمت تمام محصولات انتخاب‌شده با مقدار واردشده جایگزین می‌شود.",
    unit: "مبلغ",
    placeholder: "مثلاً 100000",
  },
  {
    value: "increase-price-percent",
    label: "افزایش درصدی قیمت",
    description:
      "قیمت تمام محصولات انتخاب‌شده به میزان درصد واردشده افزایش پیدا می‌کند.",
    unit: "درصد",
    placeholder: "مثلاً 10",
  },
  {
    value: "decrease-price-percent",
    label: "کاهش درصدی قیمت",
    description:
      "قیمت تمام محصولات انتخاب‌شده به میزان درصد واردشده کاهش پیدا می‌کند.",
    unit: "درصد",
    placeholder: "مثلاً 10",
  },
  {
    value: "set-stock",
    label: "تنظیم موجودی",
    description:
      "موجودی تمام محصولات انتخاب‌شده دقیقاً روی مقدار واردشده تنظیم می‌شود.",
    unit: "تعداد",
    placeholder: "مثلاً 50",
  },
  {
    value: "increase-stock",
    label: "افزایش موجودی",
    description:
      "مقدار واردشده به موجودی تمام محصولات انتخاب‌شده اضافه می‌شود.",
    unit: "تعداد",
    placeholder: "مثلاً 20",
  },
  {
    value: "decrease-stock",
    label: "کاهش موجودی",
    description:
      "مقدار واردشده از موجودی تمام محصولات انتخاب‌شده کم می‌شود.",
    unit: "تعداد",
    placeholder: "مثلاً 5",
  },
  {
    value: "set-status",
    label: "تغییر وضعیت",
    description:
      "وضعیت انتشار تمام محصولات انتخاب‌شده تغییر می‌کند.",
    unit: "",
    placeholder: "",
  },
];

const INPUT_CLASS =
  "h-11 w-full rounded-xl border border-[#ebe9f3] " +
  "bg-[#f8f9fb] px-3.5 text-sm text-[#141414] " +
  "outline-none transition-colors " +
  "placeholder:text-[#a0aabd] " +
  "focus:border-[#003cff] focus:ring-2 focus:ring-[#003cff]/10 " +
  "disabled:cursor-not-allowed disabled:opacity-60";

export default function BulkEditProductsModal({
  isOpen,
  onClose,
  selectedIds = [],
  onSuccess,
}) {
  const router = useRouter();
  const titleId = useId();
  const descriptionId = useId();

  const [action, setAction] = useState("set-price");
  const [value, setValue] = useState("");
  const [statusValue, setStatusValue] = useState("published");
  const [loading, setLoading] = useState(false);

  const selectedAction =
    ACTIONS.find((item) => item.value === action) || ACTIONS[0];

  const isStatusAction = action === "set-status";

  const isPercentAction = [
    "increase-price-percent",
    "decrease-price-percent",
  ].includes(action);

  const isStockAction = [
    "set-stock",
    "increase-stock",
    "decrease-stock",
  ].includes(action);

  const isSensitiveAction = [
    "decrease-price-percent",
    "decrease-stock",
    "set-price",
  ].includes(action);

  useEffect(() => {
    if (!isOpen) {
      setAction("set-price");
      setValue("");
      setStatusValue("published");
      setLoading(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleEscape = (event) => {
      if (event.key === "Escape" && !loading) {
        onClose?.();
      }
    };

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen, loading, onClose]);

  const handleActionChange = (nextAction) => {
    setAction(nextAction);
    setValue("");
  };

  const handleClose = () => {
    if (loading) return;
    onClose?.();
  };

  async function handleSubmit(event) {
    event.preventDefault();

    if (loading) return;

    if (!selectedIds.length) {
      await swal({
        title: "محصولی انتخاب نشده",
        text: "لطفاً حداقل یک محصول انتخاب کنید.",
        icon: "warning",
        button: "متوجه شدم",
      });
      return;
    }

    let numericValue = null;

    if (!isStatusAction) {
      numericValue = Number(value);

      if (
        value.trim() === "" ||
        !Number.isFinite(numericValue) ||
        numericValue < 0
      ) {
        await swal({
          title: "مقدار نامعتبر",
          text: "لطفاً یک عدد معتبر و غیرمنفی وارد کنید.",
          icon: "error",
          button: "باشه",
        });
        return;
      }

      if (isStockAction && !Number.isInteger(numericValue)) {
        await swal({
          title: "موجودی نامعتبر",
          text: "برای موجودی، عدد صحیح وارد کنید.",
          icon: "warning",
          button: "باشه",
        });
        return;
      }

      if (
        action === "decrease-price-percent" &&
        numericValue > 100
      ) {
        await swal({
          title: "درصد نامعتبر",
          text: "درصد کاهش قیمت نمی‌تواند بیشتر از ۱۰۰ باشد.",
          icon: "warning",
          button: "باشه",
        });
        return;
      }
    }

    if (isSensitiveAction) {
      const confirmed = await swal({
        title: "تأیید تغییرات",
        text: `عملیات «${selectedAction.label}» روی ${selectedIds.length.toLocaleString("fa-IR")} محصول انجام شود؟`,
        icon: "warning",
        buttons: ["انصراف", "بله، اعمال شود"],
        dangerMode: true,
      });

      if (!confirmed) return;
    }

    try {
      setLoading(true);

      const payload = {
        ids: selectedIds,
        action,
        value: isStatusAction ? statusValue : numericValue,
      };

      const response = await fetch(
        "/api/admin/products/bulk-update",
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data?.message || "عملیات ویرایش گروهی ناموفق بود."
        );
      }

      await swal({
        title: "عملیات موفق",
        text: "تغییرات محصولات با موفقیت ثبت شد.",
        icon: "success",
        button: "تأیید",
      });

      onSuccess?.();
      router.refresh();
    } catch (error) {
      console.error("Bulk update error:", error);

      await swal({
        title: "خطا در ویرایش گروهی",
        text: error?.message || "لطفاً دوباره تلاش کنید.",
        icon: "error",
        button: "باشه",
      });
    } finally {
      setLoading(false);
    }
  }

  if (!isOpen) return null;

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-[999] flex items-center justify-center overflow-y-auto bg-[#141414]/40 p-3 backdrop-blur-[2px] sm:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          handleClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        className="my-auto flex max-h-[calc(100dvh-24px)] w-full max-w-[500px] flex-col overflow-hidden rounded-2xl border border-[#ebe9f3] bg-white shadow-[0_20px_65px_rgba(16,38,87,0.16)] sm:max-h-[calc(100dvh-40px)]"
      >
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[#eceff5] px-4 py-4 sm:px-6 sm:py-5">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#ebe9f3] bg-[#eceff5] text-[#003CFF]">
              <Layers3 className="h-5 w-5" />
            </div>

            <div className="min-w-0">
              <h2
                id={titleId}
                className="text-base font-bold text-[#141414] sm:text-lg"
              >
                ویرایش گروهی محصولات
              </h2>

              <p
                id={descriptionId}
                className="mt-1 text-xs text-[#5b6e94]"
              >
                <span className="font-bold text-[#003CFF]">
                  {selectedIds.length.toLocaleString("fa-IR")}
                </span>{" "}
                محصول انتخاب شده است
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={loading}
            aria-label="بستن پنجره"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#ebe9f3] bg-white text-[#5b6e94] transition-colors hover:bg-[#f8f9fb] hover:text-[#141414] disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-4 py-5 sm:px-6">
            {/* Action */}
            <div className="space-y-2">
              <label
                htmlFor="bulk-action"
                className="block text-xs font-semibold text-[#4263ce]"
              >
                نوع عملیات
              </label>

              <div className="relative">
                <select
                  id="bulk-action"
                  value={action}
                  onChange={(event) =>
                    handleActionChange(event.target.value)
                  }
                  disabled={loading}
                  className={`${INPUT_CLASS} appearance-none pl-10`}
                >
                  {ACTIONS.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>

                <ChevronDown className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6a6663]" />
              </div>
            </div>

            {/* Value / Status */}
            {isStatusAction ? (
              <div className="space-y-2">
                <label
                  htmlFor="bulk-status"
                  className="block text-xs font-semibold text-[#4263ce]"
                >
                  وضعیت انتشار
                </label>

                <div className="relative">
                  <select
                    id="bulk-status"
                    value={statusValue}
                    onChange={(event) =>
                      setStatusValue(event.target.value)
                    }
                    disabled={loading}
                    className={`${INPUT_CLASS} appearance-none pl-10`}
                  >
                    <option value="published">
                      منتشر شده
                    </option>
                    <option value="draft">پیش‌نویس</option>
                  </select>

                  <ChevronDown className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6a6663]" />
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="bulk-value"
                    className="block text-xs font-semibold text-[#4263ce]"
                  >
                    مقدار موردنظر
                  </label>

                  <span className="text-[11px] text-[#6a6663]">
                    {selectedAction.unit}
                  </span>
                </div>

                <input
                  id="bulk-value"
                  type="number"
                  min="0"
                  max={
                    action === "decrease-price-percent"
                      ? "100"
                      : undefined
                  }
                  step={isStockAction ? "1" : "any"}
                  inputMode={
                    isStockAction ? "numeric" : "decimal"
                  }
                  value={value}
                  onChange={(event) =>
                    setValue(event.target.value)
                  }
                  placeholder={selectedAction.placeholder}
                  disabled={loading}
                  required
                  className={INPUT_CLASS}
                  dir="ltr"
                />

                {isPercentAction && (
                  <p className="text-[11px] leading-5 text-[#6a6663]">
                    مقدار را به‌صورت درصد وارد کنید؛
                    برای مثال ۱۰ یعنی ۱۰ درصد.
                  </p>
                )}
              </div>
            )}

            {/* Description */}
            <div className="flex items-start gap-3 rounded-xl border border-[#ebe9f3] bg-[#f8f9fb] p-3.5">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#003CFF]" />

              <p className="text-xs leading-6 text-[#526582]">
                {selectedAction.description}
              </p>
            </div>

            {/* Warning */}
            {isSensitiveAction && (
              <div className="flex items-start gap-2.5 rounded-xl border border-[#f3dfc5] bg-[#fffaf3] p-3">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#c68a38]" />

                <p className="text-[11px] leading-6 text-[#946a36]">
                  این عملیات اطلاعات محصولات انتخاب‌شده
                  را تغییر می‌دهد. قبل از ثبت، مقدار و
                  تعداد محصولات را بررسی کنید.
                </p>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-[#eceff5] bg-white px-4 py-4 sm:flex-row sm:justify-end sm:px-6">
            <button
              type="button"
              onClick={handleClose}
              disabled={loading}
              className="inline-flex h-10 items-center justify-center rounded-xl border border-[#ebe9f3] bg-white px-5 text-xs font-semibold text-[#526582] transition-colors hover:bg-[#f8f9fb] disabled:opacity-50"
            >
              انصراف
            </button>

            <button
              type="submit"
              disabled={loading || selectedIds.length === 0}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#141414] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#003CFF] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <>
                  <LoaderCircle className="h-4 w-4 animate-spin" />
                  در حال اعمال...
                </>
              ) : (
                <>
                  <Check className="h-4 w-4" />
                  اعمال تغییرات
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
