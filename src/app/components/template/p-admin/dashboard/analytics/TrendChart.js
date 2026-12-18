"use client";
import { useState } from "react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Tooltip,
  Filler,
} from "chart.js";
import { Line, Bar } from "react-chartjs-2";
import { Card, number, money, date } from "./Display";
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Tooltip,
  Filler,
);
export default function TrendChart({
  series,
  metric = "sales",
  grain,
  title,
  unit = "سفارش",
  subtitle,
}) {
  const [chartType, setChartType] = useState("line");
  const sales = metric === "sales",
    orders = metric === "orders" && unit === "سفارش";
  const values = series.map((row) => row[metric] || 0),
    total = values.reduce((a, b) => a + b, 0);
  const format = (value) => (sales ? money(value) : `${number(value)} ${unit}`);
  const label = (key) =>
    grain === "hour"
      ? key.slice(11)
      : new Intl.DateTimeFormat("fa-IR", {
          timeZone: "UTC",
          ...(grain === "month"
            ? { year: "numeric", month: "short" }
            : { month: "short", day: "numeric" }),
        }).format(new Date(`${key}T12:00:00Z`));
  const colors = ["#2b4685", "#f97316"];
  const datasets = [
    {
      label: sales ? "فروش معتبر" : orders ? "کل سفارش‌ها" : "ثبت‌نام",
      data: values,
    },
    ...(orders
      ? [
          {
            label: "سفارش پرداخت‌شده معتبر",
            data: series.map((r) => r.paid || 0),
          },
        ]
      : []),
  ].map((item, i) => ({
    ...item,
    borderColor: colors[i],
    backgroundColor: (context) => {
      if (chartType === "bar") return colors[i];
      const { ctx, chartArea } = context.chart;
      if (!chartArea) return "transparent";
      const gradient = ctx.createLinearGradient(
        0,
        chartArea.top,
        0,
        chartArea.bottom,
      );
      gradient.addColorStop(
        0,
        i ? "rgba(249,115,22,.16)" : "rgba(43,70,133,.19)",
      );
      gradient.addColorStop(1, "rgba(255,255,255,0)");
      return gradient;
    },
    borderWidth: 2.5,
    pointRadius: values.length === 1 ? 4 : 0,
    pointHitRadius: 18,
    pointHoverRadius: 5,
    pointHoverBackgroundColor: "#fff",
    pointHoverBorderWidth: 3,
    tension: 0.25,
    fill: true,
    borderRadius: 5,
    maxBarThickness: 20,
  }));
  const options = {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    interaction: { intersect: false, mode: "index" },
    plugins: {
      legend: { display: false },
      tooltip: {
        rtl: true,
        textDirection: "rtl",
        backgroundColor: "#102657",
        padding: 14,
        cornerRadius: 12,
        titleFont: { family: "yekan-bakh", size: 12 },
        bodyFont: { family: "yekan-bakh", size: 12 },
        callbacks: {
          label: (c) => `${c.dataset.label}: ${format(c.parsed.y)}`,
        },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        border: { display: false },
        ticks: {
          color: "#72809a",
          font: { family: "yekan-bakh", size: 11 },
          maxTicksLimit: grain === "hour" ? 8 : 7,
          maxRotation: 0,
        },
      },
      y: {
        beginAtZero: true,
        border: { display: false },
        grid: { color: "rgba(15,41,93,.055)" },
        ticks: {
          precision: 0,
          maxTicksLimit: 5,
          color: "#72809a",
          font: { family: "yekan-bakh", size: 10 },
          callback: (v) =>
            new Intl.NumberFormat("fa-IR", {
              notation: "compact",
              maximumFractionDigits: 1,
            }).format(v),
        },
      },
    },
  };
  const Component = chartType === "line" ? Line : Bar;
  return (
    <Card
      title={title || (sales ? "روند فروش" : "روند سفارش‌ها")}
      subtitle={
        subtitle ||
        (sales
          ? "مبلغ سفارش‌های پرداخت‌شده و معتبر"
          : "کل سفارش‌ها در کنار سفارش‌های پرداخت‌شده معتبر")
      }
      className="dash-chart"
    >
      <div className="dash-chart-toolbar">
        <div>
          <strong>{sales ? number(total) : number(total)}</strong>
          <span>{sales ? "تومان" : unit}</span>
        </div>
        <div className="dash-chart-switch" role="group" aria-label="نوع نمودار">
          <button
            type="button"
            aria-pressed={chartType === "line"}
            onClick={() => setChartType("line")}
          >
            خطی
          </button>
          <button
            type="button"
            aria-pressed={chartType === "bar"}
            onClick={() => setChartType("bar")}
          >
            ستونی
          </button>
        </div>
      </div>
      <div className="dash-chart-legend">
        {datasets.map((item, i) => (
          <span key={item.label}>
            <i style={{ background: colors[i] }} />
            {item.label}
          </span>
        ))}
      </div>
      <div className="dash-canvas" dir="ltr">
        <Component
          data={{ labels: series.map((r) => label(r.key)), datasets }}
          options={options}
          role="img"
          aria-label={title || (sales ? "نمودار فروش" : "نمودار سفارش‌ها")}
        />
      </div>
      {!values.some(Boolean) && (
        <p className="dash-empty-note">
          در این بازه داده‌ای برای نمایش ثبت نشده است.
        </p>
      )}
      <details className="dash-data-table">
        <summary>
          مشاهده اعداد گزارش <span aria-hidden="true">↙</span>
        </summary>
        <div className="max-h-56 overflow-auto">
          <table className="w-full text-right">
            <thead>
              <tr>
                <th>دوره</th>
                <th>{sales ? "مبلغ (تومان)" : unit}</th>
                {orders && <th>پرداخت‌شده معتبر</th>}
              </tr>
            </thead>
            <tbody>
              {series.map((r) => (
                <tr key={r.key}>
                  <td>
                    {grain === "hour"
                      ? label(r.key)
                      : date(`${r.key}T12:00:00Z`)}
                  </td>
                  <td>{number(r[metric])}</td>
                  {orders && <td>{number(r.paid)}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </Card>
  );
}
