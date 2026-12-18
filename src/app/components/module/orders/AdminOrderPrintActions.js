"use client";

const STORE_INFO = {
  name: "دیجی باربر",
  phone: " 09399999576",
  address: " آدرس تهران شهران بالاتر از فلکه دوم بلوار نیمایوشیج خیابان الوند پلاک 18 واحد 9",
  logo: "/pic/header/logo.png",
};

function formatPrice(price) {
  return new Intl.NumberFormat("fa-IR").format(Number(price || 0));
}

function formatDate(date) {
  if (!date) return "-";

  return new Intl.DateTimeFormat("fa-IR", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(date));
}

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function getLogoUrl() {
  if (typeof window === "undefined") return STORE_INFO.logo;

  try {
    return new URL(STORE_INFO.logo, window.location.origin).href;
  } catch {
    return STORE_INFO.logo;
  }
}

function getCustomer(order) {
  return {
    name:
      order?.shippingAddress?.receiverName ||
      order?.customer?.name ||
      order?.user?.name ||
      "-",
    phone:
      order?.shippingAddress?.receiverPhone ||
      order?.customer?.phone ||
      order?.user?.phone ||
      "-",
    email: order?.customer?.email || order?.user?.email || "-",
  };
}

function getAddressText(address) {
  if (!address) return "-";

  return [
    address.province,
    address.city,
    address.address,
    address.postalAddress,
    address.postalCode ? `کد پستی: ${address.postalCode}` : "",
    address.houseNumber ? `پلاک: ${address.houseNumber}` : "",
    address.unit ? `واحد: ${address.unit}` : "",
  ]
    .filter(Boolean)
    .join(" - ");
}

function getItemTitle(item) {
  return (
    item?.title ||
    item?.productTitle ||
    item?.product?.title ||
    item?.productSnapshot?.title ||
    "-"
  );
}

function getItemPrice(item) {
  return (
    item?.finalPrice ??
    item?.price ??
    item?.unitPrice ??
    item?.productSnapshot?.price ??
    0
  );
}

function getItemQuantity(item) {
  return Number(item?.quantity || item?.qty || 1);
}

function getTotalPayable(order) {
  return (
    order?.pricing?.totalPayable ??
    order?.pricing?.totalPrice ??
    order?.totalAmount ??
    0
  );
}

function getOrderNumber(order) {
  return order?.orderNumber || order?._id?.slice(-6) || "-";
}

function getPaymentStatus(order) {
  return order?.payment?.status || order?.paymentStatus || "-";
}

function openPrintWindow({ html }) {
  const printWindow = window.open("", "_blank", "width=1000,height=800");

  if (!printWindow) {
    alert("لطفاً Popup مرورگر را برای چاپ فعال کنید.");
    return;
  }

  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();

  printWindow.onload = () => {
    setTimeout(() => {
      printWindow.focus();
      printWindow.print();
    }, 300);
  };
}

function buildDocumentHead({ title, pageStyle = "" }) {
  return `
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <title>${escapeHtml(title)}</title>
      <style>
        * {
          box-sizing: border-box;
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
        }

        body {
          margin: 0;
          direction: rtl;
          color: #111827;
          font-family:font-yekan-bakh, Tahoma, Arial, sans-serif;
          background:
            radial-gradient(circle at top right, rgba(249, 115, 22, 0.08), transparent 32%),
            linear-gradient(180deg, #fff7ed 0%, #ffffff 240px);
        }

        .text-muted {
          color: #6b7280;
        }

        .pill {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          border-radius: 999px;
          background: #fff7ed;
          color: #ea580c;
          border: 1px solid #fed7aa;
          padding: 5px 10px;
          font-size: 11px;
          font-weight: 800;
          white-space: nowrap;
        }

        .logo-box {
          width: 64px;
          height: 64px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 20px;
          background: #ffffff;
          border: 1px solid #f1f5f9;
          box-shadow: 0 10px 30px rgba(15, 23, 42, 0.08);
          overflow: hidden;
        }

        .logo-box img {
          max-width: 52px;
          max-height: 52px;
          object-fit: contain;
        }

        .mini-label {
          margin-bottom: 5px;
          color: #6b7280;
          font-size: 11px;
          font-weight: 700;
        }

        .mini-value {
          color: #111827;
          font-size: 13px;
          font-weight: 900;
          line-height: 1.9;
        }

        @media print {
          body {
            background: #ffffff;
          }
        }

        ${pageStyle}
      </style>
    </head>
  `;
}

function buildStoreIdentityHtml({ compact = false } = {}) {
  const logoUrl = getLogoUrl();

  return `
    <div class="store-identity ${compact ? "compact" : ""}">
      <div class="logo-box">
        <img src="${escapeHtml(logoUrl)}" alt="${escapeHtml(STORE_INFO.name)}" />
      </div>

      <div>
        <div class="store-name">${escapeHtml(STORE_INFO.name)}</div>
        <div class="store-meta">تلفن: ${escapeHtml(STORE_INFO.phone)}</div>
        <div class="store-meta">${escapeHtml(STORE_INFO.address)}</div>
      </div>
    </div>
  `;
}

function buildInvoiceItemsRows(items) {
  if (!items.length) {
    return `<tr><td colspan="5" class="empty-row">آیتمی برای این سفارش ثبت نشده است.</td></tr>`;
  }

  return items
    .map((item, index) => {
      const title = getItemTitle(item);
      const quantity = getItemQuantity(item);
      const price = getItemPrice(item);
      const rowTotal = price * quantity;

      return `
        <tr>
          <td class="cell-index">${index + 1}</td>
          <td class="cell-title">${escapeHtml(title)}</td>
          <td>${quantity}</td>
          <td>${formatPrice(price)} تومان</td>
          <td class="cell-total">${formatPrice(rowTotal)} تومان</td>
        </tr>
      `;
    })
    .join("");
}

function buildInvoiceHtml(order) {
  const customer = getCustomer(order);
  const items = Array.isArray(order?.items) ? order.items : [];
  const orderNumber = getOrderNumber(order);
  const addressText = getAddressText(order?.shippingAddress);
  const totalPayable = getTotalPayable(order);

  return `
    <!doctype html>
    <html lang="fa" dir="rtl">
      ${buildDocumentHead({
        title: `فاکتور سفارش ${orderNumber}`,
        pageStyle: `
          @page {
            size: A4;
            margin: 12mm;
          }

          body {
            padding: 22px;
          }

          .invoice {
            width: 100%;
            max-width: 920px;
            min-height: calc(100vh - 44px);
            margin: 0 auto;
            border: 1px solid #e5e7eb;
            border-radius: 28px;
            background: rgba(255, 255, 255, 0.96);
            box-shadow: 0 24px 70px rgba(15, 23, 42, 0.10);
            overflow: hidden;
          }

          .invoice-hero {
            position: relative;
            display: grid;
            grid-template-columns: 1.4fr 0.9fr;
            gap: 20px;
            padding: 26px;
            background:
              linear-gradient(135deg, rgba(255, 247, 237, 0.95), rgba(255, 255, 255, 0.98)),
              linear-gradient(90deg, rgba(249, 115, 22, 0.12), transparent);
            border-bottom: 1px solid #f1f5f9;
          }

          .invoice-hero::after {
            content: "";
            position: absolute;
            left: 24px;
            top: 24px;
            width: 110px;
            height: 110px;
            border-radius: 999px;
            background: rgba(249, 115, 22, 0.08);
            filter: blur(2px);
          }

          .store-identity {
            position: relative;
            z-index: 1;
            display: flex;
            align-items: center;
            gap: 14px;
          }

          .store-name {
            margin-bottom: 6px;
            color: #111827;
            font-size: 20px;
            font-weight: 950;
          }

          .store-meta {
            max-width: 430px;
            color: #6b7280;
            font-size: 12px;
            font-weight: 600;
            line-height: 1.9;
          }

          .invoice-title-card {
            position: relative;
            z-index: 1;
            display: flex;
            flex-direction: column;
            align-items: flex-end;
            justify-content: center;
            gap: 8px;
            text-align: left;
          }

          .invoice-title {
            margin: 0;
            color: #111827;
            font-size: 28px;
            font-weight: 950;
            letter-spacing: -0.5px;
          }

          .invoice-code {
            color: #ea580c;
            font-size: 18px;
            font-weight: 950;
          }

          .content {
            padding: 22px 26px 26px;
          }

          .info-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 14px;
            margin-bottom: 18px;
          }

          .card {
            border: 1px solid #e5e7eb;
            border-radius: 22px;
            background: #ffffff;
            padding: 16px;
          }

          .card-title {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 10px;
            margin-bottom: 14px;
            color: #111827;
            font-size: 14px;
            font-weight: 950;
          }

          .detail-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 12px;
          }

          .address-card {
            grid-column: 1 / -1;
          }

          .table-wrap {
            border: 1px solid #e5e7eb;
            border-radius: 22px;
            overflow: hidden;
            background: #ffffff;
          }

          table {
            width: 100%;
            border-collapse: collapse;
          }

          th {
            background: #f8fafc;
            color: #475569;
            font-size: 12px;
            font-weight: 950;
            text-align: right;
            padding: 13px 12px;
            border-bottom: 1px solid #e5e7eb;
          }

          td {
            color: #111827;
            font-size: 12px;
            font-weight: 700;
            text-align: right;
            padding: 14px 12px;
            border-bottom: 1px solid #f1f5f9;
            vertical-align: top;
          }

          tr:last-child td {
            border-bottom: 0;
          }

          .cell-index {
            width: 52px;
            color: #64748b;
          }

          .cell-title {
            font-weight: 900;
          }

          .cell-total {
            color: #ea580c;
            font-weight: 950;
          }

          .empty-row {
            padding: 26px;
            text-align: center;
            color: #64748b;
          }

          .bottom-grid {
            display: grid;
            grid-template-columns: 1fr 330px;
            gap: 16px;
            align-items: start;
            margin-top: 18px;
          }

          .note-card {
            min-height: 142px;
            border: 1px dashed #cbd5e1;
            border-radius: 22px;
            background: #f8fafc;
            padding: 16px;
            color: #64748b;
            font-size: 12px;
            line-height: 2;
          }

          .summary-box {
            border-radius: 24px;
            background: #111827;
            color: #ffffff;
            padding: 16px;
            box-shadow: 0 18px 40px rgba(17, 24, 39, 0.16);
          }

          .summary-row {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 14px;
            padding: 8px 0;
            color: #d1d5db;
            font-size: 13px;
            font-weight: 700;
          }

          .summary-row strong {
            color: #ffffff;
            font-weight: 950;
          }

          .summary-total {
            margin-top: 10px;
            padding: 14px;
            border-radius: 18px;
            background: #f97316;
            color: #ffffff;
          }

          .summary-total span,
          .summary-total strong {
            color: #ffffff;
            font-size: 15px;
          }

          .footer {
            margin-top: 20px;
            padding-top: 16px;
            border-top: 1px solid #e5e7eb;
            color: #94a3b8;
            font-size: 11px;
            font-weight: 700;
            text-align: center;
          }

          @media print {
            body {
              padding: 0;
            }

            .invoice {
              max-width: none;
              min-height: auto;
              border-radius: 0;
              border: 0;
              box-shadow: none;
            }

            .invoice-hero {
              border-radius: 0;
            }
          }
        `,
      })}

      <body>
        <main class="invoice">
          <section class="invoice-hero">
            ${buildStoreIdentityHtml()}

            <div class="invoice-title-card">
              <span class="pill">نسخه قابل چاپ</span>
              <h1 class="invoice-title">فاکتور فروش</h1>
              <div class="invoice-code">#${escapeHtml(orderNumber)}</div>
              <div class="text-muted">تاریخ ثبت: ${formatDate(order?.createdAt)}</div>
            </div>
          </section>

          <section class="content">
            <div class="info-grid">
              <div class="card">
                <div class="card-title">
                  <span>مشخصات خریدار</span>
                  <span class="pill">Customer</span>
                </div>

                <div class="detail-grid">
                  <div>
                    <div class="mini-label">نام مشتری</div>
                    <div class="mini-value">${escapeHtml(customer.name)}</div>
                  </div>

                  <div>
                    <div class="mini-label">موبایل</div>
                    <div class="mini-value">${escapeHtml(customer.phone)}</div>
                  </div>

                  <div>
                    <div class="mini-label">ایمیل</div>
                    <div class="mini-value">${escapeHtml(customer.email)}</div>
                  </div>

                  <div>
                    <div class="mini-label">وضعیت پرداخت</div>
                    <div class="mini-value">${escapeHtml(getPaymentStatus(order))}</div>
                  </div>
                </div>
              </div>

              <div class="card">
                <div class="card-title">
                  <span>مشخصات سفارش</span>
                  <span class="pill">Order</span>
                </div>

                <div class="detail-grid">
                  <div>
                    <div class="mini-label">شماره سفارش</div>
                    <div class="mini-value">#${escapeHtml(orderNumber)}</div>
                  </div>

                  <div>
                    <div class="mini-label">تاریخ بروزرسانی</div>
                    <div class="mini-value">${formatDate(order?.updatedAt)}</div>
                  </div>

                  <div>
                    <div class="mini-label">روش ارسال</div>
                    <div class="mini-value">${escapeHtml(
                      order?.shippingMethod?.methodName || "-"
                    )}</div>
                  </div>

                  <div>
                    <div class="mini-label">کد رهگیری</div>
                    <div class="mini-value">${escapeHtml(
                      order?.shippingMethod?.trackingNumber || "-"
                    )}</div>
                  </div>
                </div>
              </div>

              <div class="card address-card">
                <div class="card-title">
                  <span>آدرس ارسال</span>
                  <span class="pill">Shipping Address</span>
                </div>
                <div class="mini-value">${escapeHtml(addressText)}</div>
              </div>
            </div>

            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>ردیف</th>
                    <th>نام کالا</th>
                    <th>تعداد</th>
                    <th>قیمت واحد</th>
                    <th>جمع</th>
                  </tr>
                </thead>

                <tbody>
                  ${buildInvoiceItemsRows(items)}
                </tbody>
              </table>
            </div>

            <section class="bottom-grid">
              <div class="note-card">
                <strong>توضیح:</strong>
                این فاکتور به صورت سیستمی صادر شده است و بدون مهر و امضا معتبر می‌باشد.
                لطفاً هنگام دریافت مرسوله، سلامت بسته‌بندی را بررسی کنید.
              </div>

              <div class="summary-box">
                <div class="summary-row">
                  <span>جمع کل سفارش</span>
                  <strong>${formatPrice(order?.pricing?.totalPrice || 0)} تومان</strong>
                </div>

                <div class="summary-row">
                  <span>هزینه ارسال</span>
                  <strong>${formatPrice(order?.pricing?.shippingCost || 0)} تومان</strong>
                </div>

                <div class="summary-row">
                  <span>تخفیف</span>
                  <strong>${formatPrice(order?.pricing?.discountAmount || 0)} تومان</strong>
                </div>

                <div class="summary-row summary-total">
                  <span>مبلغ قابل پرداخت</span>
                  <strong>${formatPrice(totalPayable)} تومان</strong>
                </div>
              </div>
            </section>

            <div class="footer">
              ${escapeHtml(STORE_INFO.name)} - ${escapeHtml(STORE_INFO.phone)} - ${escapeHtml(
                STORE_INFO.address
              )}
            </div>
          </section>
        </main>
      </body>
    </html>
  `;
}

function buildShippingLabelHtml(order) {
  const customer = getCustomer(order);
  const orderNumber = getOrderNumber(order);
  const addressText = getAddressText(order?.shippingAddress);
  const shipping = order?.shippingMethod || {};
  



  return `
    <!doctype html>
    <html lang="fa" dir="rtl">
      ${buildDocumentHead({
        title: `لیبل ارسال سفارش ${orderNumber}`,
        pageStyle: `
          @page {
            size: 10cm 15cm;
            margin: 0;
          }

          body {
            width: 10cm;
            min-height: 15cm;
            background: #ffffff;
          }

          .shipping-label {
            position: relative;
            width: 10cm;
            min-height: 15cm;
            padding: 12px;
            background: #ffffff;
            overflow: hidden;
          }

          .shipping-label::before {
            content: "";
            position: absolute;
            left: -34px;
            top: -34px;
            width: 120px;
            height: 120px;
            border-radius: 999px;
            background: rgba(249, 115, 22, 0.10);
          }

          .label-inner {
            position: relative;
            z-index: 1;
            min-height: calc(15cm - 24px);
            border: 1.5px solid #111827;
            border-radius: 22px;
            overflow: hidden;
          }

          .label-top {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 10px;
            padding: 12px;
            background:
              linear-gradient(135deg, #fff7ed, #ffffff);
            border-bottom: 1px solid #e5e7eb;
          }

          .store-identity {
            display: flex;
            align-items: center;
            gap: 9px;
            min-width: 0;
          }

          .logo-box {
            width: 48px;
            height: 48px;
            border-radius: 16px;
            box-shadow: none;
          }

          .logo-box img {
            max-width: 39px;
            max-height: 39px;
          }

          .store-name {
            color: #111827;
            font-size: 13px;
            font-weight: 950;
            line-height: 1.6;
          }

          .store-meta {
            max-width: 190px;
            color: #6b7280;
            font-size: 9px;
            font-weight: 700;
            line-height: 1.6;
          }

          .label-badge {
            flex-shrink: 0;
            text-align: left;
          }

          .label-title {
            margin: 0 0 6px;
            color: #111827;
            font-size: 18px;
            font-weight: 950;
          }

          .label-code {
            display: inline-flex;
            border-radius: 999px;
            background: #111827;
            color: #ffffff;
            padding: 5px 10px;
            font-size: 11px;
            font-weight: 950;
            direction: ltr;
          }

          .label-content {
            padding: 12px;
          }

          .block {
            margin-bottom: 10px;
            border: 1px solid #e5e7eb;
            border-radius: 18px;
            background: #ffffff;
            overflow: hidden;
          }

          .block-head {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            padding: 8px 10px;
            background: #f8fafc;
            border-bottom: 1px solid #e5e7eb;
          }

          .block-title {
            color: #ea580c;
            font-size: 11px;
            font-weight: 950;
          }

          .block-tag {
            color: #94a3b8;
            font-size: 9px;
            font-weight: 900;
            letter-spacing: 0.4px;
          }

          .block-body {
            padding: 10px;
          }

          .row {
            display: flex;
            align-items: flex-start;
            justify-content: space-between;
            gap: 8px;
            margin: 0 0 7px;
            color: #374151;
            font-size: 11px;
            font-weight: 800;
            line-height: 1.7;
          }

          .row:last-child {
            margin-bottom: 0;
          }

          .row span {
            color: #111827;
            font-weight: 950;
            text-align: left;
          }

          .receiver-address {
            color: #111827;
            font-size: 14px;
            font-weight: 950;
            line-height: 2;
          }

          .sender-address {
            color: #374151;
            font-size: 10.5px;
            font-weight: 800;
            line-height: 1.9;
          }

          .tracking-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 8px;
          }

          .tracking-box {
            border-radius: 14px;
            background: #f8fafc;
            padding: 9px;
          }

          .tracking-box .mini-label {
            font-size: 9px;
          }

          .tracking-box .mini-value {
            font-size: 11px;
            line-height: 1.6;
          }

          .barcode {
            margin-top: 10px;
            border-radius: 18px;
            border: 1px dashed #9ca3af;
            background:
              repeating-linear-gradient(
                90deg,
                #111827 0,
                #111827 2px,
                transparent 2px,
                transparent 7px
              );
            height: 46px;
            opacity: 0.86;
          }

          .barcode-text {
            margin-top: 6px;
            color: #111827;
            font-size: 15px;
            font-weight: 950;
            text-align: center;
            letter-spacing: 2px;
            direction: ltr;
          }

          @media print {
            body {
              padding: 0;
            }

            .shipping-label {
              padding: 0;
            }

            .label-inner {
              min-height: 15cm;
              border-radius: 0;
              border: 0;
            }
          }
        `,
      })}

      <body>
        <main class="shipping-label">
          <div class="label-inner">
            <section class="label-top">
              ${buildStoreIdentityHtml({ compact: true })}

              <div class="label-badge">
                <h1 class="label-title">لیبل ارسال</h1>
                <div class="label-code">#${escapeHtml(orderNumber)}</div>
              </div>
            </section>

            <section class="label-content">
              <div class="block">
                <div class="block-head">
                  <div class="block-title">گیرنده</div>
                  <div class="block-tag">RECEIVER</div>
                </div>

                <div class="block-body">
                  <div class="row">
                    <strong>نام</strong>
                    <span>${escapeHtml(customer.name)}</span>
                  </div>

                  <div class="row">
                    <strong>موبایل</strong>
                    <span>${escapeHtml(customer.mobile)}</span>
                  </div>
                </div>
              </div>

              <div class="block">
                <div class="block-head">
                  <div class="block-title">آدرس گیرنده</div>
                  <div class="block-tag">DESTINATION</div>
                </div>

                <div class="block-body">
                  <div class="receiver-address">${escapeHtml(addressText)}</div>
                </div>
              </div>

              <div class="block">
                <div class="block-head">
                  <div class="block-title">فرستنده</div>
                  <div class="block-tag">SENDER</div>
                </div>

                <div class="block-body">
                  <div class="row">
                    <strong>نام فروشگاه</strong>
                    <span>${escapeHtml(STORE_INFO.name)}</span>
                  </div>

                  <div class="row">
                    <strong>تماس</strong>
                    <span>${escapeHtml(STORE_INFO.phone)}</span>
                  </div>

                  <div class="sender-address">${escapeHtml(STORE_INFO.address)}</div>
                </div>
              </div>

              <div class="tracking-grid">
                <div class="tracking-box">
                  <div class="mini-label">روش ارسال</div>
                  <div class="mini-value">${escapeHtml(shipping?.methodName || "-")}</div>
                </div>

                <div class="tracking-box">
                  <div class="mini-label">کد رهگیری</div>
                  <div class="mini-value">${escapeHtml(shipping?.trackingNumber || "-")}</div>
                </div>
              </div>

              <div class="barcode"></div>
              <div class="barcode-text">${escapeHtml(orderNumber)}</div>
            </section>
          </div>
        </main>
      </body>
    </html>
  `;
}

export default function AdminOrderPrintActions({ order }) {
  if (!order) return null;

  const handlePrintInvoice = () => {
    openPrintWindow({
      html: buildInvoiceHtml(order),
    });
  };

  const handleDownloadInvoice = () => {
    openPrintWindow({
      html: buildInvoiceHtml(order),
    });
  };

  const handlePrintLabel = () => {
    openPrintWindow({
      html: buildShippingLabelHtml(order),
    });
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={handlePrintInvoice}
        className="rounded-2xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-slate-800"
      >
        چاپ فاکتور
      </button>

      <button
        type="button"
        onClick={handleDownloadInvoice}
        className="rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
      >
        دانلود PDF فاکتور
      </button>

      <button
        type="button"
        onClick={handlePrintLabel}
        className="rounded-2xl bg-orange-500 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-orange-600"
      >
        چاپ لیبل ارسال
      </button>
    </div>
  );
}
