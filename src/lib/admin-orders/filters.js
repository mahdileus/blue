export const ORDER_STATUSES = [
  "pending",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "returned",
];
export const PAYMENT_STATUSES = [
  "unpaid",
  "pending",
  "paid",
  "failed",
  "refunded",
  "cancelled",
];
export const PAYMENT_METHODS = ["online", "cod", "manual", "wallet"];
export const GATEWAYS = {
  sep: ["saman", "sep"],
  sadad: ["sadad"],
  zibal: ["zibal"],
  zarinpal: ["zarinpal"],
  idpay: ["idpay"],
  manual: ["manual"],
  wallet: ["wallet"],
};
export const SORTS = {
  newest: { createdAt: -1, _id: -1 },
  oldest: { createdAt: 1, _id: 1 },
  amount_desc: { "pricing.totalPrice": -1, _id: -1 },
  amount_asc: { "pricing.totalPrice": 1, _id: 1 },
  updated: { updatedAt: -1, _id: -1 },
};
export function englishDigits(value = "") {
  return String(value)
    .replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d))
    .replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d));
}
export function searchPattern(value) {
  return englishDigits(value)
    .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    .replace(/[یيى]/g, "[یيى]")
    .replace(/[کك]/g, "[کك]");
}
export class FilterError extends Error {}
function fail(message) {
  throw new FilterError(message);
}
function choice(value, allowed, name, fallback = "") {
  if (!value) return fallback;
  if (!allowed.includes(value)) fail(`${name} نامعتبر است`);
  return value;
}
function integer(value, fallback, max, name) {
  if (!value) return fallback;
  const text = englishDigits(value);
  if (!/^\d+$/.test(text)) fail(`${name} نامعتبر است`);
  const n = Number(text);
  if (!Number.isSafeInteger(n) || n < 1 || n > max)
    fail(`${name} خارج از محدوده است`);
  return n;
}
export function tehranMidnight(key) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key))
    fail("تاریخ باید با قالب میلادی YYYY-MM-DD باشد");
  const target = Date.parse(`${key}T00:00:00Z`);
  if (
    !Number.isFinite(target) ||
    new Date(target).toISOString().slice(0, 10) !== key ||
    Number(key.slice(0, 4)) < 2000 ||
    Number(key.slice(0, 4)) > 2100
  )
    fail("تاریخ نامعتبر است");
  let result = target;
  for (let i = 0; i < 3; i++) {
    const p = new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Tehran",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    }).formatToParts(new Date(result));
    const g = (k) => Number(p.find((x) => x.type === k).value);
    result +=
      target -
      Date.UTC(
        g("year"),
        g("month") - 1,
        g("day"),
        g("hour"),
        g("minute"),
        g("second"),
      );
  }
  return new Date(result);
}
function amount(raw, name) {
  if (raw === "") return null;
  const text = englishDigits(raw).replace(/[,٬\s]/g, "");
  if (!/^\d+$/.test(text)) fail(`${name} باید عدد صحیح و نامنفی باشد`);
  const n = Number(text);
  if (!Number.isSafeInteger(n)) fail(`${name} بیش از حد بزرگ است`);
  return n;
}
export function parseFilters(params) {
  const read = (k) => (params.get(k) || "").trim();
  const search = read("search") || read("orderNumber");
  if (search.length > 160) fail("جست‌وجو حداکثر ۱۶۰ نویسه است");
  if (search.split(/\s+/).filter(Boolean).length > 20)
    fail("جست‌وجو حداکثر ۲۰ واژه است");
  const from = read("from"),
    to = read("to");
  const start = from ? tehranMidnight(from) : null;
  let end = null;
  if (to) {
    tehranMidnight(to);
    const next = new Date(Date.parse(`${to}T00:00:00Z`) + 86400000)
      .toISOString()
      .slice(0, 10);
    end = tehranMidnight(next);
  }
  if (start && end && start >= end)
    fail("تاریخ پایان باید برابر یا بعد از شروع باشد");
  const min = amount(read("minAmount"), "حداقل مبلغ"),
    max = amount(read("maxAmount"), "حداکثر مبلغ");
  if (min !== null && max !== null && min > max)
    fail("حداکثر مبلغ کمتر از حداقل مبلغ است");
  const limit = integer(read("limit"), 20, 100, "تعداد ردیف");
  if (![10, 20, 50, 100].includes(limit))
    fail("تعداد ردیف باید ۱۰، ۲۰، ۵۰ یا ۱۰۰ باشد");
  return {
    search,
    scope: choice(
      read("scope"),
      ["all", "order", "customer", "product", "reference", "tracking"],
      "حوزه جست‌وجو",
      read("orderNumber") && !read("search") ? "order" : "all",
    ),
    view: choice(read("view"), ["active", "trash"], "فهرست", "active"),
    orderStatus: choice(
      read("orderStatus") || read("status"),
      ORDER_STATUSES,
      "وضعیت سفارش",
    ),
    paymentStatus: choice(
      read("paymentStatus"),
      PAYMENT_STATUSES,
      "وضعیت پرداخت",
    ),
    paymentMethod: choice(read("paymentMethod"), PAYMENT_METHODS, "روش پرداخت"),
    gateway: choice(
      read("gateway"),
      [...Object.keys(GATEWAYS), "unknown"],
      "درگاه",
    ),
    priceType: choice(read("priceType"), ["NORMAL", "PARTNER"], "نوع قیمت"),
    sort: choice(read("sort"), Object.keys(SORTS), "مرتب‌سازی", "newest"),
    page: integer(read("page"), 1, 100000, "شماره صفحه"),
    limit,
    min,
    max,
    start,
    end,
  };
}
export function baseQuery(f) {
  const q = { adminDeletedAt: f.view === "trash" ? { $ne: null } : null };
  if (f.orderStatus) q.orderStatus = f.orderStatus;
  if (f.paymentStatus) q["payment.status"] = f.paymentStatus;
  if (f.paymentMethod) q["payment.method"] = f.paymentMethod;
  if (f.gateway)
    q["payment.gateway"] =
      f.gateway === "unknown"
        ? { $in: ["", null] }
        : { $in: GATEWAYS[f.gateway] };
  if (f.priceType) q["items.priceType"] = f.priceType;
  if (f.start || f.end)
    q.createdAt = {
      ...(f.start ? { $gte: f.start } : {}),
      ...(f.end ? { $lt: f.end } : {}),
    };
  if (f.min !== null || f.max !== null)
    q["pricing.totalPrice"] = {
      ...(f.min !== null ? { $gte: f.min } : {}),
      ...(f.max !== null ? { $lte: f.max } : {}),
    };
  return q;
}
export function searchQuery(f, objectId) {
  if (!f.search) return null;
  const groups = {
    order: ["orderNumber"],
    customer: [
      "account.name",
      "account.phone",
      "account.email",
      "shippingAddress.recipientName",
      "shippingAddress.recipientPhone",
    ],
    product: [
      "items.productSnapshot.title",
      "items.productSnapshot.sku",
      "items.variant.name",
      "items.variant.sku",
    ],
    reference: ["payment.refId", "payment.authority"],
    tracking: ["shippingMethod.trackingNumber"],
  };
  const fields =
    f.scope === "all" ? Object.values(groups).flat() : groups[f.scope];
  return {
    $and: f.search
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 20)
      .map((term) => {
        const alternatives = fields.map((field) => ({
          [field]: { $regex: searchPattern(term), $options: "i" },
        }));
        if (
          (f.scope === "all" || f.scope === "order") &&
          /^[a-f\d]{24}$/i.test(term)
        )
          alternatives.push({ _id: objectId(term) });
        return { $or: alternatives };
      }),
  };
}
