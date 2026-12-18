"use client";
import { useEffect, useMemo, useState, useRef, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import swal from "sweetalert";
import {
  fetchAdminOrders,
  changeOrderArchive,
} from "@/lib/admin-orders/client";
import OrderFilters from "./OrderFilters";
import OrdersTable from "./OrdersTable";
import OrdersPagination from "./OrdersPagination";
import { defaults, number } from "./shared";
import styles from "./Orders.module.css";
export default function OrdersManager() {
  const router = useRouter(),
    pathname = usePathname(),
    params = useSearchParams(),
    key = params.toString();
  const filters = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(defaults).map(([k, v]) => [
          k,
          params.get(k) ??
          (k === "orderStatus" ? params.get("status") : null) ??
          v,
        ]),
      ),
    [key],
  );
  const [navigation, startTransition] = useTransition();
  const [orders, setOrders] = useState([]),
    [meta, setMeta] = useState({ total: 0, page: 1, pages: 1, limit: 20 }),
    [counts, setCounts] = useState({ active: 0, trash: 0 });
  const [loading, setLoading] = useState(true),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [selected, setSelected] = useState([]),
    [revision, setRevision] = useState(0);
  const actionLock = useRef(false),
    trash = filters.view === "trash";
  const disabled = loading || busy || navigation;
  function apply(next) {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(next)) {
      if (v !== "" && v != null) q.set(k, String(v));
    }
    startTransition(() =>
      router.replace(`${pathname}?${q}`, { scroll: false }),
    );
  }
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    setSelected([]);
    fetchAdminOrders(new URLSearchParams(filters), controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setOrders(data.orders);
        setMeta(data.pagination);
        setCounts(data.counts);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setError(err.message);
        setOrders([]);
        setMeta({
          total: 0,
          page: 1,
          pages: 1,
          limit: Number(filters.limit) || 20,
        });
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [filters, revision]);
  async function action(ids) {
    if (actionLock.current || disabled || !ids.length) return;
    actionLock.current = true;
    setBusy(true);
    try {
      const ok = await swal({
        title: trash ? "بازیابی سفارش‌ها؟" : "انتقال به زباله‌دان مدیریت؟",
        text: `${number(ids.length)} سفارش انتخاب شده است. این کار وضعیت پرداخت، موجودی و سفارش مشتری را تغییر نمی‌دهد.`,
        icon: trash ? "info" : "warning",
        buttons: ["انصراف", trash ? "بازیابی" : "انتقال به زباله‌دان"],
        dangerMode: !trash,
      });
      if (!ok) return;
      const result = await changeOrderArchive(
        ids,
        trash ? "restore" : "archive",
      );
      setSelected([]);
      setRevision((v) => v + 1);
      await swal({
        title: result.message,
        text:
          result.changed < result.requested
            ? "بعضی سفارش‌ها قبلاً تغییر کرده‌اند یا پیدا نشدند؛ فهرست به‌روز شد."
            : undefined,
        icon: "success",
        buttons: "متوجه شدم",
      });
    } catch (err) {
      setRevision((v) => v + 1);
      await swal({
        title: "عملیات انجام نشد",
        text: err.message,
        icon: "error",
        buttons: "متوجه شدم",
      });
    } finally {
      actionLock.current = false;
      setBusy(false);
    }
  }
  return (
    <section dir="rtl" className={styles.manager}>
      <header className="om-header">
        <div>
          <p className="om-eyebrow">دیجی باربر / مدیریت فروشگاه</p>
          <h1>سفارش‌ها</h1>
          <p>جست‌وجو، پیگیری پرداخت و مدیریت سفارش‌ها</p>
        </div>
        <button
          type="button"
          className="om-secondary"
          disabled={disabled}
          onClick={() => setRevision((v) => v + 1)}
        >
          ↻ به‌روزرسانی
        </button>
      </header>
      <div className="om-tabs" role="group" aria-label="فهرست سفارش‌ها">
        <button
          type="button"
          disabled={disabled}
          aria-pressed={!trash}
          onClick={() => apply({ ...filters, view: "active", page: "1" })}
        >
          سفارش‌ها <span>{number(counts?.active ?? 0)}</span>
        </button>
        <button
          type="button"
          disabled={disabled}
          aria-pressed={trash}
          onClick={() => apply({ ...filters, view: "trash", page: "1" })}
        >
          زباله‌دان مدیریت <span>{number(counts?.trash ?? 0)}</span>
                  </button>
      </div>
      {trash && (
        <p className="om-notice">
          این سفارش‌ها فقط از فهرست عادی مدیریت کنار گذاشته شده‌اند؛ سوابق مالی
          و دسترسی مشتری حفظ شده است.
        </p>
      )}
      <OrderFilters filters={filters} loading={disabled} onApply={apply} />
      {error && (
        <div className="om-error" role="alert">
          {error}
        </div>
      )}
      <div className="om-panel" aria-busy={disabled}>
        <div className="om-tablehead">
          <span>
            {loading
              ? "در حال دریافت…"
              : `${number(meta.total)} نتیجه · ${number(orders.length)} سفارش در این صفحه`}
          </span>
          <span>تاریخ‌ها به وقت تهران · مبالغ تومان</span>
        </div>
        {selected.length > 0 && (
          <div className="om-bulk">
            <strong>{number(selected.length)} سفارش انتخاب شده</strong>
            <button
              type="button"
              disabled={disabled}
              onClick={() => action(selected)}
            >
              {trash ? "بازیابی انتخاب‌شده‌ها" : "حذف نرم انتخاب‌شده‌ها"}
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={() => setSelected([])}
            >
              لغو انتخاب
            </button>
          </div>
        )}
        <OrdersTable
          orders={orders}
          loading={loading || navigation}
          selected={selected}
          onSelect={(id) =>
            setSelected((old) =>
              old.includes(id) ? old.filter((x) => x !== id) : [...old, id],
            )
          }
          onSelectAll={(all) =>
            setSelected(all ? orders.map((o) => String(o._id)) : [])
          }
          onAction={action}
          busy={busy || navigation}
          trash={trash}
        />
        <OrdersPagination
          meta={meta}
          disabled={disabled || Boolean(error)}
          onPage={(page) => apply({ ...filters, page: String(page) })}
          onLimit={(limit) => apply({ ...filters, limit, page: "1" })}
        />
      </div>
      <p className="om-footnote">
        درگاه نمایش‌داده‌شده از اطلاعات ذخیره‌شده سفارش خوانده می‌شود؛ انتخاب
        درگاه به معنی پرداخت موفق نیست. انتخاب گروهی فقط مربوط به همین صفحه است.
      </p>
    </section>
  );
}
