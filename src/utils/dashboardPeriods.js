export const TIMEZONE = "Asia/Tehran";
const DAY = 86400000;
export function localDay(date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (key) => parts.find((p) => p.type === key).value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}
export function dayNumber(key) {
  return Date.parse(`${key}T00:00:00Z`) / DAY;
}
export function dayKey(number) {
  return new Date(number * DAY).toISOString().slice(0, 10);
}
export function midnight(key) {
  // Resolve timezone offset at the requested date, including historical offsets.
  const target = Date.parse(`${key}T00:00:00Z`);
  let instant = target;
  for (let i = 0; i < 3; i++) {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: TIMEZONE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    }).formatToParts(new Date(instant));
    const get = (k) => Number(parts.find((p) => p.type === k).value);
    const wall = Date.UTC(
      get("year"),
      get("month") - 1,
      get("day"),
      get("hour"),
      get("minute"),
      get("second"),
    );
    instant += target - wall;
  }
  return new Date(instant);
}
export function persianParts(key) {
  const parts = new Intl.DateTimeFormat("en-US-u-ca-persian", {
    year: "numeric",
    month: "numeric",
    day: "numeric",
    timeZone: "UTC",
  }).formatToParts(new Date(`${key}T12:00:00Z`));
  const get = (k) => Number(parts.find((p) => p.type === k).value);
  return { year: get("year"), month: get("month"), day: get("day") };
}
export function monthStartKey(key) {
  return dayKey(dayNumber(key) - persianParts(key).day + 1);
}
export function yearStartKey(key) {
  const p = persianParts(key);
  const preceding =
    p.month <= 7 ? (p.month - 1) * 31 : 186 + (p.month - 7) * 30;
  return dayKey(dayNumber(key) - preceding - p.day + 1);
}
export function getPeriod(params = {}, now = new Date()) {
  const preset = ["day", "week", "month", "year", "custom"].includes(
    params.period
  )
    ? params.period
    : "month";

  const today = localDay(now);
  const n = dayNumber(today);

  function finish(period, startKey, endKey) {
    const displayEnd = new Date(
      Math.max(period.start.getTime(), period.end.getTime() - 1)
    );

    const previousDisplayEnd = new Date(
      Math.max(
        period.previousStart.getTime(),
        period.previousEnd.getTime() - 1
      )
    );

    return {
      ...period,
      from: persianDateInput(startKey),
      to: persianDateInput(endKey),
      displayEnd,
      previousDisplayEnd,
      validationError: "",
    };
  }

  function invalidCustom(message) {
    // برای URL نامعتبر، گزارش ماه جاری همراه با پیام واضح نمایش داده می‌شود.
    return {
      ...getPeriod({ period: "month" }, now),
      validationError: `${message} گزارش ماه جاری نمایش داده شده است.`,
    };
  }

  if (preset === "custom") {
    const startKey = parsePersianDateInput(params.from);
    const endKey = parsePersianDateInput(params.to);

    if (!startKey || !endKey) {
      return invalidCustom(
        "تاریخ شروع و پایان باید تاریخ شمسی معتبر، مانند ۱۴۰۵/۰۷/۰۱ باشند."
      );
    }

    if (startKey > endKey) {
      return invalidCustom("تاریخ شروع نباید بعد از تاریخ پایان باشد.");
    }

    if (endKey > today) {
      return invalidCustom("انتخاب تاریخ آینده مجاز نیست.");
    }

    const days = dayNumber(endKey) - dayNumber(startKey) + 1;

    // جلوگیری از ساخت گزارش بسیار سنگین با URL دست‌کاری‌شده.
    if (days > 3660) {
      return invalidCustom("حداکثر طول بازه دلخواه ۳۶۶۰ روز است.");
    }

    const start = midnight(startKey);
    const nextDayStart = midnight(dayKey(dayNumber(endKey) + 1));

    const end = new Date(
      Math.min(nextDayStart.getTime(), now.getTime())
    );

    const duration = end.getTime() - start.getTime();

    // بازه قبلی دقیقاً هم‌طول و بلافاصله قبل از بازه انتخابی است.
    const previousEnd = new Date(start.getTime());
    const previousStart = new Date(start.getTime() - duration);

    const allowed = ["day", "week", "month"];
    const defaultGrain =
      days > 180 ? "month" : days > 45 ? "week" : "day";

    return finish(
      {
        preset: "custom",
        grain: allowed.includes(params.grain)
          ? params.grain
          : defaultGrain,
        start,
        end,
        previousStart,
        previousEnd,
        comparisonCapped: false,
      },
      startKey,
      endKey
    );
  }

  let key;
  let previousKey;

  if (preset === "day") {
    key = today;
    previousKey = dayKey(n - 1);
  }

  if (preset === "week") {
    key = dayKey(n - ((new Date(n * DAY).getUTCDay() + 1) % 7));
    previousKey = dayKey(dayNumber(key) - 7);
  }

  if (preset === "month") {
    key = monthStartKey(today);
    previousKey = monthStartKey(dayKey(dayNumber(key) - 1));
  }

  if (preset === "year") {
    key = yearStartKey(today);
    previousKey = yearStartKey(dayKey(dayNumber(key) - 1));
  }

  const start = midnight(key);
  const previousStart = midnight(previousKey);
  const elapsed = now.getTime() - start.getTime();

  const previousEnd = new Date(
    Math.min(
      start.getTime(),
      previousStart.getTime() + elapsed
    )
  );

  const allowed =
    preset === "day"
      ? ["hour"]
      : preset === "week"
        ? ["day"]
        : preset === "month"
          ? ["day", "week"]
          : ["day", "week", "month"];

  const grain = allowed.includes(params.grain)
    ? params.grain
    : preset === "day"
      ? "hour"
      : preset === "year"
        ? "month"
        : "day";

  return finish(
    {
      preset,
      grain,
      start,
      end: now,
      previousStart,
      previousEnd,
      comparisonCapped:
        previousStart.getTime() + elapsed > start.getTime(),
    },
    key,
    today
  );
}
function bucketKey(key, grain) {
  const number = dayNumber(key);
  if (grain === "week")
    return dayKey(number - ((new Date(number * DAY).getUTCDay() + 1) % 7));
  if (grain === "month") {
    const day = Number(
      new Intl.DateTimeFormat("en-US-u-ca-persian", {
        day: "numeric",
        timeZone: "UTC",
      }).format(new Date(number * DAY)),
    );
    return dayKey(number - day + 1);
  }
  return key;
}
export function buildSeries(rows, period) {
    if (period.end <= period.start) return [];
  if (period.grain === "hour") {
    const rowsByKey = new Map(rows.map((row) => [row._id, row]));
    const end = new Date(period.end.getTime() - 1);
    const hour = Number(
      new Intl.DateTimeFormat("en-US", {
        hour: "2-digit",
        hourCycle: "h23",
        timeZone: TIMEZONE,
      }).format(end),
    );
    if (period.end <= period.start) return [];
    return Array.from({ length: hour + 1 }, (_, h) => {
      const key = `${localDay(period.start)}T${String(h).padStart(2, "0")}:00`;
      const row = rowsByKey.get(key) || {};
      return {
        key,
        orders: row.orders || 0,
        sales: row.sales || 0,
        paid: row.paid || 0,
      };
    });
  }
  const observed = new Map(rows.map((r) => [r._id, r]));
  const buckets = new Map();
  for (
    let d = dayNumber(localDay(period.start));
    d <= dayNumber(localDay(new Date(period.end.getTime() - 1)));
    d++
  ) {
    const key = dayKey(d),
      bucket = bucketKey(key, period.grain);
    if (!buckets.has(bucket))
      buckets.set(bucket, { key: bucket, orders: 0, sales: 0, paid: 0 });
    const target = buckets.get(bucket),
      row = observed.get(key);
    if (row)
      for (const field of ["orders", "sales", "paid"])
        target[field] += row[field] || 0;
  }
  return [...buckets.values()];
}
export function growth(current, previous) {
  if (!previous) return current ? null : 0;
  return Math.round(((current - previous) / previous) * 100);
}
export function persianDateInput(key) {
  const { year, month, day } = persianParts(key);

  return [
    year,
    String(month).padStart(2, "0"),
    String(day).padStart(2, "0"),
  ].join("/");
}

export function parsePersianDateInput(value) {
  const normalized = String(value || "")
    .trim()
    .replace(/[۰-۹]/g, (digit) =>
      String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit))
    )
    .replace(/[٠-٩]/g, (digit) =>
      String("٠١٢٣٤٥٦٧٨٩".indexOf(digit))
    );

  const match = /^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/.exec(normalized);

  if (!match) return null;

  const [year, month, day] = match.slice(1).map(Number);

  if (
    year < 1200 ||
    year > 1600 ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    return null;
  }

  // تبدیل با همان تقویم Intl که در گزارش فعلی استفاده شده است.
  const target = year * 10000 + month * 100 + day;

  let low = Math.floor(Date.UTC(year + 620, 0, 1) / DAY);
  let high = Math.floor(Date.UTC(year + 623, 0, 1) / DAY);

  while (low <= high) {
    const middle = Math.floor((low + high) / 2);
    const key = dayKey(middle);
    const parts = persianParts(key);

    const current =
      parts.year * 10000 + parts.month * 100 + parts.day;

    if (current === target) return key;

    if (current < target) {
      low = middle + 1;
    } else {
      high = middle - 1;
    }
  }

  // تاریخ‌هایی مثل ۳۱ مهر یا ۳۰ اسفندِ سال غیرکبیسه رد می‌شوند.
  return null;
}