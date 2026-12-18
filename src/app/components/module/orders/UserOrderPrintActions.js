"use client";

import { useState } from "react";
import { FiPrinter } from "react-icons/fi";

import {
  orderButtonClass,
  getAddress,
  getItem,
  getFinancialRows,
  formatDate,
  formatNumber,
  money,
  normalizeStatus,
  paymentMethodLabel,
} from "./orderDetailsUtils";

const STORE_INFO = {
  name: "دیجی باربر",
  phone: " 09399999576",
  address:
    " آدرس تهران شهران بالاتر از فلکه دوم بلوار نیمایوشیج خیابان الوند پلاک 18 واحد 9v",
  logo: "/pic/header/logo.png",
};

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function paymentStatusText(value) {
  const labels = {
    unpaid: "پرداخت نشده",
    pending: "در انتظار پرداخت",
    paid: "پرداخت شده",
    failed: "پرداخت ناموفق",
    cancelled: "لغو پرداخت",
    refunded: "عودت وجه",
  };

  return labels[normalizeStatus(value)] || "نامشخص";
}

function buildInvoice(order) {
  const address = getAddress(order.shippingAddress || {});
  const shipping = order.shippingMethod || {};
  const items = Array.isArray(order.items) ? order.items : [];

  const orderNumber =
    order.orderNumber || String(order._id || "").slice(-6);

  const logo = new URL(STORE_INFO.logo, window.location.origin).href;

  const addressText = [
    address.province,
    address.city,
    address.text,
    address.plaque !== "" ? `پلاک ${address.plaque}` : "",
    address.unit !== "" ? `واحد ${address.unit}` : "",
  ].filter(Boolean).join("، ");

  const rows = items.map((rawItem, index) => {
    const item = getItem(rawItem);

    return `
      <tr>
        <td>${escapeHtml(formatNumber(index + 1))}</td>
        <td>
          ${escapeHtml(item.title)}
          ${item.variant ? `<div class="muted">${escapeHtml(item.variant)}</div>` : ""}
          ${item.sku ? `<div class="muted">کد کالا: ${escapeHtml(item.sku)}</div>` : ""}
        </td>
        <td>${escapeHtml(formatNumber(item.quantity))}</td>
        <td>${escapeHtml(money(item.unitPrice))}</td>
        <td>${escapeHtml(money(item.total))}</td>
      </tr>
    `;
  }).join("");

  const financialRows = getFinancialRows(
    order.pricing || {},
    shipping
  ).map((row) => `
    <div class="summary-row ${row.strong ? "total" : ""}">
      <span>${escapeHtml(row.label)}</span>
      <strong>${escapeHtml(money(row.value))}</strong>
    </div>
  `).join("");

  return `<!doctype html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="utf-8">
  <title>فاکتور سفارش ${escapeHtml(orderNumber)}</title>
  <style>
    * { box-sizing: border-box; }
    @page { size: A4; margin: 12mm; }
    body {
      margin: 0; padding: 24px; background: white;
      color: #30242a; font: 12px/1.9 Tahoma, Arial, sans-serif;
    }
    main { max-width: 900px; margin: auto; }
    h1 { margin: 0; font-size: 20px; }
    h2 { margin: 0 0 10px; font-size: 13px; }
    p { margin: 5px 0; overflow-wrap: anywhere; }
    .head {
      display: flex; justify-content: space-between; gap: 24px;
      border-bottom: 2px solid #983e68; padding-bottom: 18px;
    }
    .logo { width: 110px; height: 45px; object-fit: contain; }
    .muted { color: #72636b; font-size: 11px; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin: 18px 0; }
    .box { border: 1px solid #eadfe5; padding: 14px; border-radius: 4px; }
    .full { grid-column: 1 / -1; }
    table { width: 100%; border-collapse: collapse; table-layout: fixed; }
    th, td {
      border: 1px solid #eadfe5; padding: 10px 8px;
      text-align: right; vertical-align: top; overflow-wrap: anywhere;
    }
    th { background: #fcf9fb; font-size: 11px; }
    th:first-child { width: 7%; }
    th:nth-child(2) { width: 39%; }
    th:nth-child(3) { width: 10%; }
    thead { display: table-header-group; }
    tr { break-inside: avoid; }
    .summary { max-width: 360px; margin: 20px 0 0; }
    .summary-row { display: flex; justify-content: space-between; gap: 16px; padding: 7px 0; }
    .total { border-top: 1px solid #eadfe5; margin-top: 8px; padding-top: 12px; color: #983e68; }
    .note { white-space: pre-wrap; }
    footer { border-top: 1px solid #eadfe5; margin-top: 24px; padding-top: 12px; }
    .screen-only { margin-bottom: 18px; }
    button { cursor: pointer; padding: 8px 14px; }
    @media print {
      body { padding: 0; }
      .screen-only { display: none; }
      .summary, .head { break-inside: avoid; }
    }
  </style>
</head>
<body>
<main>
  <div class="screen-only">
    <button id="print-button" type="button">چاپ / ذخیره PDF</button>
    <span class="muted">برای PDF، گزینه Save as PDF را در پنجره چاپ انتخاب کنید.</span>
  </div>

  <header class="head">
    <div>
      <img class="logo" src="${escapeHtml(logo)}" alt="${escapeHtml(STORE_INFO.name)}">
      <p><strong>${escapeHtml(STORE_INFO.name)}</strong></p>
      <p class="muted">تلفن: ${escapeHtml(STORE_INFO.phone)}</p>
      <p class="muted">${escapeHtml(STORE_INFO.address)}</p>
    </div>
    <div>
      <h1>فاکتور سفارش</h1>
      <p>شماره: <bdi>${escapeHtml(orderNumber)}</bdi></p>
      <p class="muted">تاریخ ثبت: ${escapeHtml(formatDate(order.createdAt))}</p>
    </div>
  </header>

  <section class="grid">
    <div class="box">
      <h2>اطلاعات گیرنده</h2>
      <p>نام: ${escapeHtml(address.name || order.customer?.name || order.user?.name || "ثبت نشده")}</p>
      <p>تلفن: <bdi>${escapeHtml(address.phone || order.customer?.phone || order.user?.phone || "ثبت نشده")}</bdi></p>
      <p>کد پستی: <bdi>${escapeHtml(address.postalCode || "ثبت نشده")}</bdi></p>
    </div>

    <div class="box">
      <h2>اطلاعات پرداخت و ارسال</h2>
      <p>روش پرداخت: ${escapeHtml(paymentMethodLabel(order.payment?.method || order.paymentMethod))}</p>
      <p>وضعیت پرداخت: ${escapeHtml(paymentStatusText(order.payment?.status || order.paymentStatus))}</p>
      <p>روش ارسال: ${escapeHtml(shipping.methodName || shipping.name || shipping.title || "ثبت نشده")}</p>
      <p>کد رهگیری: <bdi>${escapeHtml(shipping.trackingNumber || "ثبت نشده")}</bdi></p>
    </div>

    <div class="box full">
      <h2>نشانی تحویل</h2>
      <p>${escapeHtml(addressText || "ثبت نشده")}</p>
    </div>
  </section>

  <table>
    <thead>
      <tr><th>ردیف</th><th>کالا</th><th>تعداد</th><th>قیمت واحد</th><th>جمع</th></tr>
    </thead>
    <tbody>
      ${rows || '<tr><td colspan="5">کالایی ثبت نشده است.</td></tr>'}
    </tbody>
  </table>

  <section class="box summary">${financialRows}</section>

  ${order.customerNote ? `
    <section class="box" style="margin-top:18px">
      <h2>توضیحات سفارش</h2>
      <p class="note">${escapeHtml(order.customerNote)}</p>
    </section>
  ` : ""}

  <footer class="muted">
    این نسخه برای مشاهده و پیگیری اطلاعات سفارش تهیه شده است.
  </footer>
</main>
</body>
</html>`;
}

export default function UserOrderPrintActions({ order }) {
  const [error, setError] = useState("");

  if (!order) return null;

  function handlePrint() {
    setError("");

    const html = buildInvoice(order);
    const popup = window.open("", "_blank", "width=1000,height=800");

    if (!popup) {
      setError("برای چاپ، اجازه بازشدن پنجره جدید را در مرورگر فعال کنید.");
      return;
    }

    try {
      popup.document.open();
      popup.document.write(html);
      popup.document.close();

      const print = () => {
        if (popup.closed) return;
        popup.focus();
        popup.print();
      };

      popup.document
        .getElementById("print-button")
        ?.addEventListener("click", print);

      const images = Array.from(popup.document.images);

      const imagesReady = Promise.all(
        images.map((image) => {
          if (image.complete) return Promise.resolve();

          return new Promise((resolve) => {
            image.addEventListener("load", resolve, { once: true });
            image.addEventListener("error", resolve, { once: true });
          });
        })
      );

      const fontsReady = popup.document.fonts?.ready || Promise.resolve();

      // اگر تصویر بارگذاری نشد، چاپ برای همیشه معطل نمی‌ماند.
      Promise.race([
        Promise.all([imagesReady, fontsReady]),
        new Promise((resolve) => setTimeout(resolve, 3000)),
      ]).then(() => {
        if (!popup.closed) {
          popup.requestAnimationFrame(print);
        }
      });
    } catch {
      setError("آماده‌سازی فاکتور برای چاپ انجام نشد.");
      popup.close();
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={handlePrint}
        className={orderButtonClass}
      >
        <FiPrinter aria-hidden="true" className="h-4 w-4" />
        چاپ / ذخیره PDF
      </button>

      {error && (
        <p role="alert" className="mt-2 max-w-sm text-xs leading-7 text-rose-700">
          {error}
        </p>
      )}
    </div>
  );
}