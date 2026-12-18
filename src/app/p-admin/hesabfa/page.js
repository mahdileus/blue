"use client";



import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw, PlugZap, DatabaseZap, Package, Link2, ReceiptText, Wallet, Play, AlertCircle, CheckCircle2, Activity } from "lucide-react";



const TYPE_LABELS = {

  catalog: "کاتالوگ",

  inventory: "قیمت و موجودی",

  invoice: "سفارش و فاکتور",

  price: "قیمت",

  stock: "موجودی",

  full: "کامل",

};



const STATUS_LABELS = {

  pending: "در انتظار",

  preparing: "آماده‌سازی",

  ready: "آماده اجرا",

  running: "در حال اجرا",

  paused: "متوقف موقت",

  completed_with_errors: "تکمیل با خطا",

  completed: "تکمیل",

  failed: "ناموفق",

  cancelled: "لغو شده",

};



function statusClass(status) {

  if (status === "completed") return "border border-[#b3d7c2] bg-[#d5ecdf] text-[#166044]";

  if (status === "completed_with_errors") return "border border-[#e8cfb8] bg-[#fbf1e7] text-[#9a5a27]";

  if (["running", "preparing", "ready", "pending"].includes(status)) return "border border-[#becbe1] bg-[#dde4f0] text-[#2b4685]";

  if (status === "paused") return "border border-[#d6c5e9] bg-[#eee5f7] text-[#75459c]";

  return "border border-[#e7b7bd] bg-[#f3dada] text-[#a52332]";

}



function formatDate(value) {

  if (!value) return "—";

  try {

    return new Date(value).toLocaleString("fa-IR");

  } catch {

    return "—";

  }

}



async function api(url, options = {}) {

  const response = await fetch(url, {

    cache: "no-store",

    ...options,

    headers: {

      "Content-Type": "application/json",

      ...(options.headers || {}),

    },

  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok && data?.success !== true && data?.ok !== true) {

    throw new Error(data?.message || data?.code || "خطا در اجرای عملیات");

  }

  return data;

}



export default function HesabfaAdminPage() {

  const [overview, setOverview] = useState(null);

  const [jobs, setJobs] = useState([]);

  const [loading, setLoading] = useState(true);

  const [action, setAction] = useState("");

  const [message, setMessage] = useState(null);



  const load = useCallback(async (silent = false) => {

    if (!silent) setLoading(true);

    try {

      const [overviewResponse, jobsResponse] = await Promise.all([

        api("/api/admin/hesabfa/overview"),

        api("/api/admin/hesabfa/jobs?limit=12&page=1"),

      ]);

      setOverview(overviewResponse.data || null);

      setJobs(jobsResponse?.data?.jobs || []);

    } catch (error) {

      setMessage({ type: "error", text: error.message });

    } finally {

      if (!silent) setLoading(false);

    }

  }, []);



  useEffect(() => {

    load();

    const timer = setInterval(() => load(true), 15000);

    return () => clearInterval(timer);

  }, [load]);



  const connectedPercent = useMemo(() => {

    const total = Number(overview?.dbProductsCount || 0);

    const connected = Number(overview?.connectedProductsCount || 0);

    return total > 0 ? Math.min(100, Math.round((connected / total) * 100)) : 0;

  }, [overview]);



  const runAction = async (key, callback, successText) => {

    setAction(key);

    setMessage(null);

    try {

      const result = await callback();

      setMessage({ type: "success", text: successText(result) });

    } catch (error) {

      setMessage({ type: "error", text: error.message || "عملیات ناموفق بود" });

    } finally {

      setAction("");

      await load(true);

    }

  };



  const checkConnection = () =>

    runAction(

      "health",

      () => api("/api/admin/hesabfa/health", { method: "POST", body: "{}" }),

      (result) => `اتصال حسابفا برقرار است${result?.latencyMs ? ` — ${result.latencyMs}ms` : ""}`

    );



  const syncCategories = () =>

    runAction(

      "categories",

      () => api("/api/admin/hesabfa/sync/categories", { method: "POST", body: JSON.stringify({ dryRun: false }) }),

      (result) => `دسته‌بندی‌ها انجام شد؛ جدید ${result?.report?.create || 0}، بروزرسانی ${result?.report?.update || 0}`

    );



  const syncCatalog = () =>

    runAction(

      "catalog",

      () => api("/api/admin/hesabfa/sync/products", { method: "POST", body: JSON.stringify({ dryRun: false, batchSize: 50, maxBatches: 100 }) }),

      (result) => {

        const job = result?.result?.job || result?.created?.job;

        return `همگام‌سازی کاتالوگ ${job?.status === "completed" ? "کامل شد" : "اجرا شد"}`;

      }

    );



  const syncInventory = () =>

    runAction(

      "inventory",

      async () => {

        const started = await api("/api/admin/hesabfa/inventory/jobs/start", {

          method: "POST",

          body: JSON.stringify({ dryRun: false }),

        });

        const jobId = started?.job?._id || started?.job?.id;

        if (!jobId) throw new Error("شناسه Job موجودی دریافت نشد");

        return api(`/api/admin/hesabfa/inventory/jobs/${jobId}/run`, { method: "POST", body: "{}" });

      },

      (result) => `قیمت و موجودی همگام شد؛ بروزرسانی ${result?.report?.stats?.updated || 0} محصول`

    );



  const recoverOrders = () =>

    runAction(

      "orders",

      () => api("/api/admin/hesabfa/orders/recover", { method: "POST", body: JSON.stringify({ limit: 50 }) }),

      (result) => `بازیابی سفارش‌ها انجام شد؛ موفق ${result?.report?.succeeded || 0}، خطا ${result?.report?.failed || 0}`

    );



  const retryOrder = (orderId, orderNumber) =>

    runAction(

      `order-${orderId}`,

      () => api(`/api/admin/hesabfa/orders/${orderId}/sync`, { method: "POST", body: JSON.stringify({ force: true }) }),

      (result) => `سفارش ${orderNumber || ""} با فاکتور ${result?.invoiceNumber || ""} همگام شد`

    );



  const controlJob = (job, jobAction) =>

    runAction(

      `job-${job._id}-${jobAction}`,

      async () => {

        const result = await api(`/api/admin/hesabfa/jobs/${job._id}/control`, {

          method: "POST",

          body: JSON.stringify({ action: jobAction }),

        });

        if (jobAction === "resume" && result?.success) {

          if (job.type === "catalog") {

            await api(`/api/admin/hesabfa/catalog/jobs/${job._id}/run`, { method: "POST", body: JSON.stringify({ maxBatches: 100 }) });

          } else if (job.type === "inventory") {

            await api(`/api/admin/hesabfa/inventory/jobs/${job._id}/run`, { method: "POST", body: "{}" });

          }

        }

        return result;

      },

      () => "وضعیت Job بروزرسانی شد"

    );



  const retryCatalog = (jobId) =>

    runAction(

      `retry-${jobId}`,

      () => api(`/api/admin/hesabfa/catalog/jobs/${jobId}/retry`, { method: "POST", body: "{}" }),

      () => "آیتم‌های خطادار کاتالوگ دوباره پردازش شدند"

    );



  const cards = [

    ["محصولات سایت", overview?.dbProductsCount || 0, "کل Productهای MongoDB"],

    ["متصل به حسابفا", overview?.connectedProductsCount || 0, `${connectedPercent}% از محصولات سایت`],

    ["سفارش پرداخت‌شده در انتظار", overview?.unsyncedPaidOrders || 0, "نیازمند فاکتور/Recovery"],

    ["فاکتورهای Sync‌شده", overview?.invoiceSyncedOrders || 0, `پرداخت حسابفا در انتظار: ${overview?.pendingPaymentSyncOrders || 0}`],

  ];



  return (

    <div className="min-w-0 space-y-5 p-4 text-[#102657] md:p-6" dir="rtl">

      <div className="space-y-5">

        <div className="flex flex-wrap items-center justify-between gap-4">

          <div>

            <div className="flex items-center gap-3"><div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#dce4ef] bg-[#eef2f8] text-[#2b4685]"><DatabaseZap className="h-5 w-5" /></div><div><h1 className="text-lg font-bold text-[#102657] md:text-xl">مرکز همگام‌سازی حسابفا</h1>

            <p className="mt-1 text-[11px] text-[#71809a]">کاتالوگ، قیمت و موجودی، فاکتور سفارش‌ها و وضعیت Jobها</p></div></div>

          </div>

          <div className="flex flex-wrap gap-2">

            <button onClick={checkConnection} disabled={Boolean(action)} className="inline-flex items-center gap-2 rounded-lg border border-[#d5deed] bg-white px-4 py-2.5 text-xs font-semibold text-[#40577e] transition hover:bg-[#eef2f8] disabled:opacity-50">

              <PlugZap className="h-4 w-4" />{action === "health" ? "در حال تست..." : "تست اتصال"}

            </button>

            <button onClick={() => load()} disabled={loading} className="inline-flex items-center gap-2 rounded-lg bg-[#2b4685] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#102657] disabled:opacity-50">

              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />{loading ? "در حال دریافت..." : "بروزرسانی"}

            </button>

          </div>

        </div>



        {message && (

          <div className={`rounded-xl border p-3 text-xs font-semibold ${message.type === "success" ? "border-[#b3d7c2] bg-[#edf5f0] text-[#166044]" : "border-[#e7b7bd] bg-[#fbf0f1] text-[#a52332]"}`}>

            {message.text}

          </div>

        )}



        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">

          {cards.map(([label, value, description]) => (

            <div key={label} className="rounded-2xl border border-[#dce4ef] bg-white p-5">

              <div className="text-xs font-semibold text-[#71809a]">{label}</div>

              <div className="mt-2 text-2xl font-bold tabular-nums text-[#102657]">{Number(value).toLocaleString("fa-IR")}</div>

              <div className="mt-2 text-[11px] text-[#8490a7]">{description}</div>

            </div>

          ))}

        </div>



        <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">

          <div className="space-y-4 xl:col-span-1">

            <div className="rounded-2xl border border-[#dce4ef] bg-white p-5">

              <h2 className="font-bold text-[#102657]">عملیات</h2>

              <div className="mt-4 space-y-2">

                <ActionButton disabled={Boolean(action)} loading={action === "inventory"} onClick={syncInventory} title="همگام‌سازی قیمت و موجودی" description="عملیات سبک و مناسب اجرای دوره‌ای" />

                <ActionButton disabled={Boolean(action)} loading={action === "orders"} onClick={recoverOrders} title="بازیابی سفارش‌های پرداخت‌شده" description="فاکتورهای جا مانده و پرداخت‌های ناموفق حسابفا" />

                <ActionButton disabled={Boolean(action)} loading={action === "catalog"} onClick={syncCatalog} title="همگام‌سازی کامل کاتالوگ" description="برای ورود/تغییر ساختار کالاها؛ عملیات سنگین" />

                <ActionButton disabled={Boolean(action)} loading={action === "categories"} onClick={syncCategories} title="همگام‌سازی دسته‌بندی‌ها" description="درخت دسته‌بندی حسابفا به سایت" />

              </div>

            </div>



            <div className="rounded-2xl border border-[#dce4ef] bg-white p-5">

              <h2 className="font-bold text-[#102657]">تنظیمات محیط</h2>

              <div className="mt-4 space-y-2 text-xs">

                <ConfigRow label="API حسابفا" ok={overview?.config?.credentialsConfigured} />

                <ConfigRow label="سال مالی" ok={overview?.config?.yearConfigured} optional />

                <ConfigRow label="حساب بانکی پرداخت آنلاین" ok={overview?.config?.bankConfigured} optional />

                <ConfigRow label="Cron Secret" ok={overview?.config?.cronSecretConfigured} />

              </div>

              {!overview?.config?.bankConfigured && (

                <p className="mt-3 rounded-lg border border-[#e8cfb8] bg-[#fbf1e7] p-3 text-xs leading-6 text-[#9a5a27]">

                  فاکتور سفارش‌ها Sync می‌شود، اما ثبت دریافت بانکی در حسابفا تا تعیین HESABFA_ONLINE_BANK_CODE انجام نمی‌شود.

                </p>

              )}

            </div>

          </div>



          <div className="xl:col-span-2">

            <div className="rounded-2xl border border-[#dce4ef] bg-white p-5">

              <div className="flex items-center justify-between">

                <h2 className="font-bold text-[#102657]">تاریخچه Jobها</h2>

                <span className="text-[11px] text-[#8490a7]">بروزرسانی خودکار هر ۱۵ ثانیه</span>

              </div>

              <div className="mt-4 overflow-x-auto rounded-xl border border-[#e5eaf2]">

                <table className="w-full min-w-[760px] border-collapse text-right text-xs">

                  <thead className="bg-[#f7f9fc] text-xs text-[#71809a]">

                    <tr>

                      <th className="p-3">نوع</th>

                      <th className="p-3">وضعیت</th>

                      <th className="p-3">پیشرفت</th>

                      <th className="p-3">آمار</th>

                      <th className="p-3">زمان</th>

                      <th className="p-3">کنترل</th>

                    </tr>

                  </thead>

                  <tbody className="divide-y divide-[#edf1f6]">

                    {jobs.length === 0 && (

                      <tr><td colSpan={6} className="p-8 text-center text-[#8490a7]">Jobی ثبت نشده است.</td></tr>

                    )}

                    {jobs.map((job) => (

                      <tr key={job._id} className="align-top hover:bg-[#f7f9fc]">

                        <td className="p-3 font-bold">{TYPE_LABELS[job.type] || job.type}</td>

                        <td className="p-3"><span className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${statusClass(job.status)}`}>{STATUS_LABELS[job.status] || job.status}</span></td>

                        <td className="p-3">

                          <div className="h-2 w-28 overflow-hidden rounded-full bg-[#eef2f8]"><div className="h-full bg-[#2b4685]" style={{ width: `${Math.min(100, Number(job.progress?.percentage || 0))}%` }} /></div>

                          <div className="mt-1 text-[11px] text-[#8490a7]">{job.progress?.percentage || 0}%</div>

                        </td>

                        <td className="p-3 text-xs leading-6 text-[#526582]">

                          پردازش {job.stats?.processed || 0} / {job.stats?.total || 0}<br />

                          تغییر {job.stats?.updated || 0} — خطا {job.stats?.failed || 0}

                        </td>

                        <td className="p-3 text-xs text-[#71809a]">{formatDate(job.createdAt)}</td>

                        <td className="p-3">

                          <div className="flex flex-wrap gap-1">

                            {["catalog", "inventory"].includes(job.type) && job.status === "running" && <SmallButton onClick={() => controlJob(job, "pause")} disabled={Boolean(action)}>توقف</SmallButton>}

                            {["catalog", "inventory"].includes(job.type) && job.status === "paused" && <SmallButton onClick={() => controlJob(job, "resume")} disabled={Boolean(action)}>ادامه</SmallButton>}

                            {["catalog", "inventory"].includes(job.type) && ["pending", "preparing", "ready", "running", "paused"].includes(job.status) && <SmallButton onClick={() => controlJob(job, "cancel")} disabled={Boolean(action)}>لغو</SmallButton>}

                            {job.type === "catalog" && job.stats?.failed > 0 && <SmallButton onClick={() => retryCatalog(job._id)} disabled={Boolean(action)}>Retry</SmallButton>}

                          </div>

                          {job.lastError && <div className="mt-2 max-w-52 text-[10px] text-[#a52332]">{job.lastError}</div>}

                        </td>

                      </tr>

                    ))}

                  </tbody>

                </table>

              </div>

            </div>

          </div>

        </div>



        <div className="rounded-2xl border border-[#dce4ef] bg-white p-5">

          <div className="flex items-center justify-between">

            <div>

              <h2 className="font-bold text-[#102657]">خطاهای اخیر سفارش → حسابفا</h2>

              <p className="mt-1 text-[11px] text-[#71809a]">Retry این بخش فاکتور تکراری ایجاد نمی‌کند؛ Reference سفارش قبل از ساخت مجدد بررسی می‌شود.</p>

            </div>

          </div>

          <div className="mt-4 overflow-x-auto rounded-xl border border-[#e5eaf2]">

            <table className="w-full min-w-[700px] border-collapse text-right text-xs">

              <thead className="bg-[#f7f9fc] text-xs text-[#71809a]"><tr><th className="p-3">سفارش</th><th className="p-3">مبلغ</th><th className="p-3">فاکتور</th><th className="p-3">پرداخت حسابفا</th><th className="p-3">آخرین خطا</th><th className="p-3"></th></tr></thead>

              <tbody className="divide-y divide-[#edf1f6]">

                {(overview?.failedOrders || []).length === 0 && <tr><td colSpan={6} className="p-8 text-center text-[#8490a7]">خطای فعالی وجود ندارد.</td></tr>}

                {(overview?.failedOrders || []).map((order) => (

                  <tr key={order._id}>

                    <td className="p-3 font-bold">{order.orderNumber || String(order._id).slice(-8)}</td>

                    <td className="p-3">{Number(order.pricing?.totalPrice || 0).toLocaleString("fa-IR")}</td>

                    <td className="p-3">{order.hesabfa?.syncStatus || "pending"}</td>

                    <td className="p-3">{order.hesabfa?.paymentSyncStatus || "pending"}</td>

                    <td className="p-3 max-w-sm text-xs text-[#a52332]">{order.hesabfa?.lastError?.message || "—"}</td>

                    <td className="p-3"><SmallButton disabled={Boolean(action)} onClick={() => retryOrder(order._id, order.orderNumber)}>{action === `order-${order._id}` ? "..." : "Retry"}</SmallButton></td>

                  </tr>

                ))}

              </tbody>

            </table>

          </div>

        </div>

      </div>

    </div>

  );

}



function ActionButton({ title, description, onClick, loading, disabled }) {

  return (

    <button type="button" onClick={onClick} disabled={disabled} className="w-full rounded-xl border border-[#dce4ef] bg-[#f7f9fc] p-3.5 text-right transition hover:border-[#b8c7e0] hover:bg-[#eef2f8] disabled:cursor-not-allowed disabled:opacity-50">

      <div className="flex items-center justify-between gap-4">

        <div><div className="text-xs font-semibold text-[#102657]">{title}</div><div className="mt-1 text-[11px] text-[#71809a]">{description}</div></div>

        <span className="text-xs font-semibold text-[#71809a]">{loading ? "در حال اجرا..." : "اجرا ←"}</span>

      </div>

    </button>

  );

}



function ConfigRow({ label, ok, optional = false }) {

  return (

    <div className="flex items-center justify-between rounded-lg border border-[#edf1f6] bg-[#f7f9fc] px-3 py-2.5">

      <span>{label}</span>

      <span className={`text-xs font-bold ${ok ? "text-[#166044]" : optional ? "text-[#9a5a27]" : "text-[#a52332]"}`}>{ok ? "تنظیم شده" : optional ? "اختیاری / تنظیم نشده" : "تنظیم نشده"}</span>

    </div>

  );

}



function SmallButton({ children, ...props }) {

  return <button type="button" {...props} className="rounded-lg border border-[#d5deed] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#40577e] hover:bg-[#eef2f8] disabled:opacity-40">{children}</button>;

}
