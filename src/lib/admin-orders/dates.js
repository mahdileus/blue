export function toEnglish(value) {
  return String(value ?? "")
    .replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d))
    .replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d));
}
function parts(iso) {
  const p = new Intl.DateTimeFormat("en-US-u-ca-persian", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: "UTC",
  }).formatToParts(new Date(`${iso}T12:00:00Z`));
  const get = (k) => p.find((x) => x.type === k).value;
  return `${get("year")}/${get("month")}/${get("day")}`;
}
export function toJalali(iso) {
  if (!iso) return "";
  try {
    return parts(iso);
  } catch {
    return "";
  }
}
export function fromJalali(raw) {
  if (!raw.trim()) return "";
  const value = toEnglish(raw.trim()).replace(/-/g, "/");
  const m = value.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/);
  if (!m) throw Error("تاریخ شمسی را به شکل ۱۴۰۵/۰۷/۰۱ وارد کنید.");
  const y = Number(m[1]),
    month = Number(m[2]),
    day = Number(m[3]);
  if (y < 1378 || y > 1478 || month < 1 || month > 12 || day < 1 || day > 31)
    throw Error("تاریخ شمسی معتبر نیست.");
  const target = `${y}/${String(month).padStart(2, "0")}/${String(day).padStart(2, "0")}`;
  let lo = Math.floor(Date.UTC(y + 621, 0, 1) / 86400000),
    hi = Math.floor(Date.UTC(y + 622, 11, 31) / 86400000);
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2),
      iso = new Date(mid * 86400000).toISOString().slice(0, 10),
      key = parts(iso);
    if (key === target) return iso;
    if (key < target) lo = mid + 1;
    else hi = mid - 1;
  }
  throw Error("این روز در تقویم شمسی وجود ندارد.");
}
export function todayTehran() {
  const p = new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: "Asia/Tehran",
  }).formatToParts(new Date());
  const get = (k) => p.find((x) => x.type === k).value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}
