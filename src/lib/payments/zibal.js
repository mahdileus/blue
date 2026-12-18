const REQUEST_URL = process.env.ZIBAL_REQUEST_URL || "https://gateway.zibal.ir/v1/request";
const VERIFY_URL = process.env.ZIBAL_VERIFY_URL || "https://gateway.zibal.ir/v1/verify";
const START_PAY_URL = process.env.ZIBAL_START_PAY_URL || "https://gateway.zibal.ir/start/";
const MERCHANT = process.env.ZIBAL_MERCHANT;
const APP_URL = process.env.NEXT_PUBLIC_APP_URL || process.env.NEXT_PUBLIC_SITE_URL;

export async function createZibalPayment({ amount, orderId, description, mobile }) {
  if (!MERCHANT) throw new Error("ZIBAL_MERCHANT تنظیم نشده است.");
  if (!APP_URL) throw new Error("NEXT_PUBLIC_APP_URL تنظیم نشده است.");

  const response = await fetch(REQUEST_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      merchant: MERCHANT,
      amount,
      callbackUrl: `${APP_URL.replace(/\/$/, "")}/api/payments/callback/zibal`,
      description: description || `پرداخت سفارش ${orderId}`,
      mobile: mobile || undefined,
      orderId: String(orderId),
    }),
    cache: "no-store",
  });
  const data = await response.json();

  if (!response.ok || Number(data?.result) !== 100 || !data?.trackId) {
    return { success: false, message: data?.message || "ایجاد پرداخت زیبال ناموفق بود.", raw: data };
  }

  const trackId = String(data.trackId);
  return {
    success: true,
    trackId,
    paymentUrl: `${START_PAY_URL.replace(/\/$/, "")}/${encodeURIComponent(trackId)}`,
    raw: data,
  };
}

export async function verifyZibalPayment({ trackId }) {
  if (!MERCHANT) throw new Error("ZIBAL_MERCHANT تنظیم نشده است.");
  const response = await fetch(VERIFY_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ merchant: MERCHANT, trackId }),
    cache: "no-store",
  });
  const data = await response.json();
  if (!response.ok || ![100, 201].includes(Number(data?.result))) {
    return { success: false, message: data?.message || "تأیید پرداخت زیبال ناموفق بود.", raw: data };
  }
  return {
    success: true,
    amount: Number(data?.amount),
    refId: data?.refNumber ? String(data.refNumber) : null,
    cardPan: data?.cardNumber || null,
    alreadyVerified: Number(data?.result) === 201,
    raw: data,
  };
}
