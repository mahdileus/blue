"use client";

import { useEffect, useId, useState, useTransition } from "react";
import {
  useRouter,
  usePathname,
  useSearchParams,
} from "next/navigation";
import { date } from "./Display";

export default function DashboardFilters({ period }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const formId = useId();

  const [pending, startTransition] = useTransition();
  const [showCustom, setShowCustom] = useState(
    period.preset === "custom"
  );

  const [from, setFrom] = useState(period.from || "");
  const [to, setTo] = useState(period.to || "");

  useEffect(() => {
    setFrom(period.from || "");
    setTo(period.to || "");
    setShowCustom(period.preset === "custom");
  }, [period.from, period.to, period.preset]);

  function navigate(next) {
    startTransition(() => {
      router.replace(`${pathname}?${next.toString()}`, {
        scroll: false,
      });
    });
  }

  function change(key, value) {
    const next = new URLSearchParams(params.toString());

    next.delete("days");
    next.set(key, value);

    if (key === "period") {
      next.delete("grain");
      next.delete("from");
      next.delete("to");
      setShowCustom(false);
    }

    navigate(next);
  }

  function applyCustom(event) {
    event.preventDefault();

    if (pending || !from.trim() || !to.trim()) return;

    const next = new URLSearchParams(params.toString());

    next.delete("days");
    next.delete("grain");

    next.set("period", "custom");
    next.set("from", from.trim());
    next.set("to", to.trim());

    navigate(next);
  }

  const grains =
    period.preset === "day"
      ? [["hour", "ساعتی"]]
      : period.preset === "week"
        ? [["day", "روزانه"]]
        : period.preset === "month"
          ? [
              ["day", "روزانه"],
              ["week", "هفتگی"],
            ]
          : [
              ["day", "روزانه"],
              ["week", "هفتگی"],
              ["month", "ماهانه"],
            ];

  const inputClass =
    "h-10 w-full rounded-lg border border-[#d8e0ee] bg-white " +
    "px-3 text-sm text-[#4263ce] outline-none " +
    "focus-visible:ring-2 focus-visible:ring-[#003cff] " +
    "focus-visible:ring-offset-2 disabled:opacity-50";

  return (
    <header className="dash-header" aria-busy={pending}>
      <div className="dash-heading">
        <div>
          <p className="dash-eyebrow"> دیجی باربر / مرکز مدیریت</p>
          <h1>نبض فروشگاه</h1>
          <p className="dash-caption">
            تصویر روشن فروش، مشتریان و کارهای امروز
          </p>
        </div>

        <button
          type="button"
          className="dash-refresh"
          disabled={pending}
          onClick={() => startTransition(() => router.refresh())}
        >
          <span aria-hidden="true">↻</span>
          {pending ? "در حال دریافت…" : "به‌روزرسانی"}
        </button>
      </div>

      <div className="dash-filterbar">
        <div
          className="dash-segments"
          role="group"
          aria-label="بازه گزارش"
          style={{ flexWrap: "wrap" }}
        >
          {[
            ["day", "امروز"],
            ["week", "این هفته"],
            ["month", "این ماه"],
            ["year", "امسال"],
          ].map(([value, title]) => (
            <button
              key={value}
              type="button"
              disabled={pending}
              aria-pressed={period.preset === value}
              onClick={() => change("period", value)}
            >
              {title}
            </button>
          ))}

          <button
            type="button"
            disabled={pending}
            aria-pressed={period.preset === "custom"}
            aria-expanded={showCustom}
            aria-controls={`${formId}-custom`}
            onClick={() => setShowCustom((value) => !value)}
          >
            بازه دلخواه
          </button>
        </div>

        <label className="dash-grain">
          نمایش
          <select
            value={period.grain}
            disabled={pending}
            onChange={(event) => change("grain", event.target.value)}
          >
            {grains.map(([value, title]) => (
              <option key={value} value={value}>
                {title}
              </option>
            ))}
          </select>
        </label>

        <p className="dash-range">
          {date(period.start)} تا{" "}
          {date(period.displayEnd || period.end)}
          <span> · تهران</span>
        </p>
      </div>

      {showCustom && (
        <form
          id={`${formId}-custom`}
          onSubmit={applyCustom}
          className="mt-3 rounded-xl border border-[#ebe9f3] bg-[#f8f9fb] p-4"
        >
          <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
            <label className="flex min-w-0 flex-col gap-2 text-xs text-[#647793]">
              از تاریخ
              <input
                required
                type="text"
                dir="ltr"
                autoComplete="off"
                disabled={pending}
                value={from}
                onChange={(event) => setFrom(event.target.value)}
                placeholder="۱۴۰۵/۰۷/۰۱"
                aria-describedby={`${formId}-hint`}
                className={inputClass}
              />
            </label>

            <label className="flex min-w-0 flex-col gap-2 text-xs text-[#647793]">
              تا تاریخ
              <input
                required
                type="text"
                dir="ltr"
                autoComplete="off"
                disabled={pending}
                value={to}
                onChange={(event) => setTo(event.target.value)}
                placeholder="۱۴۰۵/۰۷/۰۶"
                aria-describedby={`${formId}-hint`}
                className={inputClass}
              />
            </label>

            <button
              type="submit"
              disabled={pending || !from.trim() || !to.trim()}
              className="h-10 rounded-lg border border-[#003CFF] bg-[#003CFF] px-5 text-xs font-semibold text-white transition-colors enabled:hover:bg-[#141414] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#003cff] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {pending ? "در حال دریافت…" : "اعمال بازه"}
            </button>
          </div>

          <p
            id={`${formId}-hint`}
            className="mt-3 text-[11px] leading-6 text-[#5b6e94]"
          >
            تاریخ شمسی را به شکل سال/ماه/روز وارد کنید؛ مثل
            ۱۴۰۵/۰۷/۰۱. ارقام فارسی و انگلیسی پذیرفته می‌شوند.
            روز پایان کامل محاسبه می‌شود؛ امروز تا همین لحظه.
          </p>
        </form>
      )}

      {period.validationError && (
        <p
          role="alert"
          className="mt-3 rounded-lg border border-[#e7c6cb] bg-[#fbf0f1] p-3 text-xs leading-6 text-[#a52332]"
        >
          {period.validationError}
        </p>
      )}

      <span role="status" className="sr-only">
        {pending ? "در حال دریافت گزارش جدید" : ""}
      </span>
    </header>
  );
}