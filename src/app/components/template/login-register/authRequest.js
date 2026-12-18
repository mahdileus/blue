export function toEnglishDigits(value) {
  return String(value ?? "")
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)));
}

export class AuthRequestError extends Error {
  constructor(message, status = 0, data = {}, retryAfter = 0) {
    super(message);
    this.name = "AuthRequestError";
    this.status = status;
    this.data = data;
    this.retryAfter = retryAfter;
  }
}

function seconds(value) {
  const number = Number(value);

  return Number.isFinite(number) && number > 0
    ? Math.ceil(number)
    : 0;
}

export function retrySeconds(data, fallback = 60) {
  return (
    seconds(data?.data?.retryAfter) ||
    seconds(data?.retryAfter) ||
    fallback
  );
}

const messages = {
  400: "اطلاعات واردشده معتبر نیست.",
  401: "اطلاعات ورود یا مجوز درخواست معتبر نیست.",
  403: "اجازه انجام این درخواست را ندارید.",
  404: "اطلاعات موردنظر یافت نشد.",
  409: "درخواست معتبر نیست یا وضعیت آن تغییر کرده است.",
  410: "کد یا مجوز منقضی شده است.",
  419: "ایمیل، شماره موبایل یا رمز عبور صحیح نیست.",
  422: "اطلاعات واردشده قابل پذیرش نیست.",
  429: "درخواست‌های شما بیش از حد مجاز است؛ کمی بعد تلاش کنید.",
  500: "خطایی در سرور رخ داد؛ دوباره تلاش کنید.",
  502: "سرویس پاسخ مناسبی نداد؛ کمی بعد تلاش کنید.",
  503: "سرویس موقتاً در دسترس نیست؛ کمی بعد تلاش کنید.",
};

export async function authRequest(
  url,
  body,
  { signal, timeoutMs = 25000 } = {}
) {
  const controller = new AbortController();
  let timedOut = false;

  const abort = () => controller.abort();

  if (signal?.aborted) {
    const error = new Error("Aborted");
    error.name = "AbortError";
    throw error;
  }

  signal?.addEventListener("abort", abort, { once: true });

  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  try {
    const response = await fetch(url, {
      method: "POST",
      credentials: "same-origin",
      cache: "no-store",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    const raw = await response.text();
    let data = null;

    try {
      data = JSON.parse(raw);
    } catch {
      data = null;
    }

    const valid =
      data && typeof data === "object" && !Array.isArray(data);

    const message =
      valid && typeof data.message === "string"
        ? data.message.trim().slice(0, 500)
        : "";

    const header = response.headers.get("Retry-After");

    const headerSeconds =
      seconds(header) ||
      (header && Number.isFinite(Date.parse(header))
        ? Math.max(0, Math.ceil((Date.parse(header) - Date.now()) / 1000))
        : 0);

    if (!response.ok || (valid && data.success === false)) {
      throw new AuthRequestError(
        message || messages[response.status] || "انجام درخواست ممکن نشد.",
        response.status,
        valid ? data : {},
        headerSeconds || (valid ? retrySeconds(data, 0) : 0)
      );
    }

    if (!valid) {
      throw new AuthRequestError(
        "پاسخ سرور معتبر نیست؛ دوباره تلاش کنید.",
        response.status
      );
    }

    signal?.throwIfAborted();

    return data;
  } catch (error) {
    if (signal?.aborted) {
      const abortedError = new Error("Aborted");
      abortedError.name = "AbortError";
      throw abortedError;
    }

    if (timedOut) {
      throw new AuthRequestError(
        "پاسخ سرور طول کشید؛ نتیجه درخواست مشخص نیست. کمی بعد دوباره بررسی کنید."
      );
    }

    if (error instanceof AuthRequestError) throw error;

    throw new AuthRequestError(
      "ارتباط با سرور برقرار نشد؛ اتصال اینترنت را بررسی کنید."
    );
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
  }
}