"use client";
import { useEffect, useState } from "react";
import {
  orderLabels,
  paymentLabels,
  methodLabels,
  gatewayLabels,
  defaults,
} from "./shared";
import { fromJalali, toJalali, todayTehran } from "@/lib/admin-orders/dates";
function Select({ label, value, onChange, items, placeholder }) {
  return (
    <label>
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {placeholder && <option value="">{placeholder}</option>}
        {Object.entries(items).map(([key, text]) => (
          <option key={key} value={key}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}
export default function OrderFilters({ filters, onApply, loading }) {
  const [draft, setDraft] = useState(filters),
    [from, setFrom] = useState(toJalali(filters.from)),
    [to, setTo] = useState(toJalali(filters.to)),
    [error, setError] = useState(""),
    [open, setOpen] = useState(false);
  useEffect(() => {
    setDraft(filters);
    setFrom(toJalali(filters.from));
    setTo(toJalali(filters.to));
    setError("");
  }, [filters]);
  const change = (k, v) => setDraft((p) => ({ ...p, [k]: v }));
  function apply(e) {
    e.preventDefault();
    try {
      const start = fromJalali(from),
        end = fromJalali(to);
      if (start && end && start > end)
        throw Error("تاریخ شروع باید قبل از پایان باشد.");
      setError("");
      onApply({ ...draft, from: start, to: end, page: "1" });
    } catch (err) {
      setError(err.message);
    }
  }
  function preset(kind) {
    const iso = todayTehran(),
      day = new Date(`${iso}T12:00:00Z`);
    let start = iso;
    if (kind === "week") {
      day.setUTCDate(day.getUTCDate() - 6);
      start = day.toISOString().slice(0, 10);
    }
    if (kind === "month") start = fromJalali(toJalali(iso).slice(0, 8) + "01");
    setFrom(toJalali(start));
    setTo(toJalali(iso));
  }
  const count = [
    "orderStatus",
    "paymentStatus",
    "paymentMethod",
    "gateway",
    "priceType",
    "from",
    "to",
    "minAmount",
    "maxAmount",
  ].filter((k) => filters[k]).length;
  return (
    <form className="om-panel om-filters" onSubmit={apply}>
      <div className="om-searchline">
        <label className="om-search">
          <span>جست‌وجوی سفارش‌ها</span>
          <input
            value={draft.search}
            maxLength={160}
            onChange={(e) => change("search", e.target.value)}
            placeholder="شماره سفارش، نام، موبایل، کالا یا کد پیگیری…"
          />
        </label>
        <Select
          label="جست‌وجو در"
          value={draft.scope}
          onChange={(v) => change("scope", v)}
          items={{
            all: "همه اطلاعات",
            order: "شماره یا شناسه سفارش",
            customer: "حساب و گیرنده",
            product: "کالا و SKU",
            reference: "کد پیگیری پرداخت",
            tracking: "کد مرسوله",
          }}
        />
        <button className="om-primary" disabled={loading} type="submit">
          {loading ? "در حال دریافت…" : "جست‌وجو"}
        </button>
        <button
          className="om-secondary"
          type="button"
          aria-expanded={open}
          aria-controls="advanced-order-filters"
          onClick={() => setOpen(!open)}
        >
          فیلتر پیشرفته {count ? `(${count})` : ""}
        </button>
      </div>
      <p className="om-help">
        چند واژه را با فاصله وارد کنید؛ هر واژه باید در اطلاعات سفارش پیدا شود.
        اعداد فارسی و انگلیسی پشتیبانی می‌شوند.
      </p>
      {open && (
        <div id="advanced-order-filters" className="om-advanced">
          <div className="om-filtergrid">
            <Select
              label="وضعیت سفارش"
              value={draft.orderStatus}
              onChange={(v) => change("orderStatus", v)}
              items={orderLabels}
              placeholder="همه وضعیت‌ها"
            />
            <Select
              label="وضعیت پرداخت"
              value={draft.paymentStatus}
              onChange={(v) => change("paymentStatus", v)}
              items={paymentLabels}
              placeholder="همه وضعیت‌ها"
            />
            <Select
              label="درگاه ثبت‌شده"
              value={draft.gateway}
              onChange={(v) => change("gateway", v)}
              items={gatewayLabels}
              placeholder="همه درگاه‌ها"
            />
            <Select
              label="روش پرداخت"
              value={draft.paymentMethod}
              onChange={(v) => change("paymentMethod", v)}
              items={methodLabels}
              placeholder="همه روش‌ها"
            />
            <label>
              از تاریخ شمسی
              <input
                dir="ltr"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                placeholder="۱۴۰۵/۰۷/۰۱"
                maxLength={10}
              />
            </label>
            <label>
              تا تاریخ شمسی
              <input
                dir="ltr"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                placeholder="۱۴۰۵/۰۷/۳۰"
                maxLength={10}
              />
            </label>
            <label>
              حداقل مبلغ (تومان)
              <input
                inputMode="numeric"
                value={draft.minAmount}
                onChange={(e) => change("minAmount", e.target.value)}
                placeholder="بدون محدودیت"
                maxLength={20}
              />
            </label>
            <label>
              حداکثر مبلغ (تومان)
              <input
                inputMode="numeric"
                value={draft.maxAmount}
                onChange={(e) => change("maxAmount", e.target.value)}
                placeholder="بدون محدودیت"
                maxLength={20}
              />
            </label>
            <Select
              label="نوع قیمت اقلام"
              value={draft.priceType}
              onChange={(v) => change("priceType", v)}
              items={{
                NORMAL: "دارای قلم با قیمت عادی",
                PARTNER: "دارای قلم با قیمت همکار",
              }}
              placeholder="همه سفارش‌ها"
            />
            <Select
              label="مرتب‌سازی"
              value={draft.sort}
              onChange={(v) => change("sort", v)}
              items={{
                newest: "جدیدترین",
                oldest: "قدیمی‌ترین",
                amount_desc: "بیشترین مبلغ",
                amount_asc: "کمترین مبلغ",
                updated: "آخرین تغییر",
              }}
            />
          </div>
          <div className="om-presets">
            <span>انتخاب سریع تاریخ:</span>
            {[
              ["today", "امروز"],
              ["week", "۷ روز اخیر"],
              ["month", "ماه شمسی جاری"],
            ].map(([id, title]) => (
              <button type="button" key={id} onClick={() => preset(id)}>
                {title}
              </button>
            ))}
            <span>پایان روز به وقت تهران لحاظ می‌شود.</span>
          </div>
          <div className="om-formactions">
            <button className="om-primary" disabled={loading}>
              اعمال فیلترها
            </button>
            <button
              type="button"
              className="om-secondary"
              disabled={loading}
              onClick={() =>
                onApply({
                  ...defaults,
                  view: filters.view,
                  limit: filters.limit,
                })
              }
            >
              پاک‌کردن فیلترها
            </button>
          </div>
        </div>
      )}
      {(filters.search || count > 0) && (
        <div className="om-active">
          <span>
            جست‌وجو و فیلتر روی همه سفارش‌های این فهرست اعمال شده است.
          </span>
          <button
            type="button"
            disabled={loading}
            onClick={() =>
              onApply({ ...defaults, view: filters.view, limit: filters.limit })
            }
          >
            حذف همه فیلترها ×
          </button>
        </div>
      )}
      {error && (
        <p className="om-error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
