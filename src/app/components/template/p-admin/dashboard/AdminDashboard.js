"use client";
import { useState } from "react";
import styles from "./Dashboard.module.css";
import DashboardFilters from "./analytics/DashboardFilters";
import MetricCards from "./analytics/MetricCards";
import TrendChart from "./analytics/TrendChart";
import BreakdownCard from "./analytics/BreakdownCard";
import Rankings from "./analytics/Rankings";
import LatestOrders from "./analytics/LatestOrders";
import ActionPanel from "./analytics/ActionPanel";
import SiteOverview, { RevenueOverview } from "./analytics/SiteOverview";
import {
  UserPanel,
  TicketPanel,
  ContentPanel,
  ActivityPanel,
  QuickActions,
} from "./analytics/CommunityPanels";
import ManagementTodo from "./analytics/ManagementTodo";
import { date } from "./analytics/Display";
export default function AdminDashboard({ data }) {
  const [tab, setTab] = useState("overview");
  const o = data.overview;
  return (
    <main dir="rtl" className={styles.dashboard}>
      <div className="dash-shell">
        <DashboardFilters period={data.period} />
        <MetricCards
          summary={data.summary}
          previous={data.previous}
          buyers={data.buyers}
        />
        <nav className="dash-nav" aria-label="بخش‌های داشبورد">
          {[
            ["overview", "نمای کلی"],
            ["sales", "تحلیل فروش"],
            ["community", "مشتریان و پشتیبانی"],
            ["management", "مدیریت فروشگاه"],
          ].map(([id, title]) => (
            <button
              type="button"
              key={id}
              aria-pressed={tab === id}
              aria-controls="dashboard-content"
              onClick={() => setTab(id)}
            >
              {title}
            </button>
          ))}
        </nav>
        <div className="dash-content" id="dashboard-content">
          {tab === "overview" && (
            <>
              <div className="grid gap-5 xl:grid-cols-[1.25fr_1fr]">
                <TrendChart series={data.series} grain={data.period.grain} />
                <TrendChart
                  series={data.series}
                  grain={data.period.grain}
                  metric="orders"
                />
              </div>
              <div className="grid gap-5 xl:grid-cols-[1.6fr_1fr]">
                <LatestOrders orders={data.orders} />
                <ActionPanel
                  queueCount={data.queueCount}
                  lowStockCount={data.lowStockCount}
                  inventory={data.inventory}
                />
              </div>
              <div className="grid gap-5 md:grid-cols-2">
                <BreakdownCard
                  title="چرخه سفارش‌ها"
                  subtitle="وضعیت فعلی سفارش‌های ثبت‌شده در بازه"
                  items={data.statuses}
                />
                <BreakdownCard
                  title="وضعیت پرداخت‌ها"
                  subtitle="تعداد سفارش در هر وضعیت؛ نه تعداد تلاش‌های پرداخت"
                  items={data.payments}
                />
              </div>
            </>
          )}
          {tab === "sales" && (
            <>
              <div className="grid gap-5 xl:grid-cols-2">
                <RevenueOverview revenue={o.revenue} totals={o.totals} />
                <TrendChart
                  series={o.revenue.monthly}
                  grain="month"
                  title="فروش ۱۲ ماه شمسی اخیر"
                  subtitle="مستقل از فیلتر · ماه جاری تا اکنون"
                />
              </div>
              <div className="grid gap-5 xl:grid-cols-2">
                <Rankings items={data.topProducts} />
                <Rankings items={data.topBuyers} buyers />
              </div>
              <div className="grid gap-5 md:grid-cols-2">
                <BreakdownCard
                  title="سهم درگاه‌ها از فروش"
                  subtitle="مبلغ سفارش‌های معتبر در بازه"
                  items={data.gateways}
                  metric="sales"
                />
                <BreakdownCard
                  title="روش‌های پرداخت"
                  subtitle="تعداد سفارش در بازه؛ همه وضعیت‌ها"
                  items={data.methods}
                />
              </div>
            </>
          )}
          {tab === "community" && (
            <>
              <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
                <TrendChart
                  series={o.registrations.series}
                  grain={data.period.grain}
                  metric="orders"
                  unit="ثبت‌نام"
                  title="روند ورود کاربران جدید"
                  subtitle="حساب‌های ساخته‌شده در بازه انتخابی"
                />
                <UserPanel
                  users={o.recentUsers}
                  registrations={o.registrations}
                  partnerPending={o.partnerPending}
                />
              </div>
              <div className="grid gap-5 md:grid-cols-2">
                <TicketPanel support={o.support} />
                <BreakdownCard
                  title="وضعیت تیکت‌های بازه"
                  subtitle="وضعیت فعلی درخواست‌های ایجادشده در بازه"
                  items={o.support.statuses.map((item) => ({
                    ...item,
                    _id:
                      {
                        pending: "در انتظار پاسخ",
                        answered: "پاسخ‌داده‌شده",
                        closed: "بسته‌شده",
                      }[item._id] || item._id,
                  }))}
                />
              </div>
            </>
          )}
          {tab === "management" && (
            <>
              <SiteOverview overview={o} />
              <div className="grid gap-5 xl:grid-cols-3">
                <QuickActions />
                <ContentPanel
                  articles={o.latestArticles}
                  total={o.totals.articles}
                />
                <ActivityPanel items={o.activity} />
              </div>
              <ManagementTodo />
            </>
          )}
        </div>
        <p className="dash-note">
          {data.period.preset === "custom" ? (
            <>
              گزارش از {date(data.period.start)} تا{" "}
              {date(data.period.displayEnd)} است. روز پایان کامل محاسبه
              می‌شود؛ اگر پایان بازه امروز باشد، اطلاعات تا زمان دریافت
              گزارش محاسبه می‌شوند.
            </>
          ) : (
            <>
              گزارش از {date(data.period.start)} تا اکنون است. امروز به
              تفکیک ساعت، هفته از شنبه، و ماه و سال بر اساس تقویم شمسی
              محاسبه می‌شوند. دوره جاری هنوز کامل نشده است.
            </>
          )}{" "}
          مبنای زمانی گزارش، تهران است.
        </p>
        <details className="dash-definitions">
          <summary className="cursor-pointer">مبنای محاسبه گزارش‌ها</summary>
          <p>
            مقایسه از {date(data.period.previousStart)} تا{" "}
            {date(
              data.period.previousDisplayEnd || data.period.previousEnd
            )}
            {data.period.preset === "custom"
              ? "، با بازه بلافاصله قبل و دقیقاً به اندازه مدت زمانی بازه انتخابی انجام می‌شود."
              : "، با زمان سپری‌شده مشابه دوره قبل انجام می‌شود."}

            {data.period.comparisonCapped
              ? " دوره قبلی کوتاه‌تر بوده و مقایسه تا پایان همان دوره محدود شده است."
              : ""}{" "}

            وقتی مقدار قبلی صفر باشد درصد رشد نمایش داده نمی‌شود.
          </p>
        </details>
      </div>
    </main>
  );
}
