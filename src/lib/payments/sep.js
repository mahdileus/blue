import { randomUUID } from "node:crypto";

const TOKEN_URL = process.env.SEP_TOKEN_URL || "https://sep.shaparak.ir/onlinepg/onlinepg";
const VERIFY_URL = process.env.SEP_VERIFY_URL || "https://sep.shaparak.ir/verifyTxnRandomSessionkey/ipg/VerifyTransaction";
const APP_URL = process.env.NEXT_PUBLIC_APP_URL || process.env.NEXT_PUBLIC_SITE_URL;

export async function createSepPayment({ amount, orderId, orderNumber, mobile }) {
  const terminalId = process.env.SEP_TERMINAL_ID;
  if (!terminalId) throw new Error("SEP_TERMINAL_ID تنظیم نشده است.");
  if (!APP_URL) throw new Error("NEXT_PUBLIC_APP_URL تنظیم نشده است.");

  const resNum = `${orderNumber || orderId}-${Date.now()}-${randomUUID().slice(0, 8)}`;
  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      Action: "token",
      TerminalId: terminalId,
      Amount: amount,
      ResNum: resNum,
      RedirectUrl: `${APP_URL.replace(/\/$/, "")}/api/payments/callback/sep`,
      CellNumber: mobile || undefined,
    }),
    cache: "no-store",
  });
  const data = await response.json();
  if (!response.ok || Number(data?.status) !== 1 || !data?.token) {
    return { success: false, message: data?.errorDesc || "دریافت توکن سپ ناموفق بود.", raw: data };
  }
  return {
    success: true,
    token: String(data.token),
    resNum,
    paymentUrl: `${APP_URL.replace(/\/$/, "")}/payment/sep/redirect?token=${encodeURIComponent(data.token)}`,
    raw: data,
  };
}

export async function verifySepPayment({ refNum }) {
  const terminalId = Number(process.env.SEP_TERMINAL_ID);
  if (!Number.isSafeInteger(terminalId) || terminalId <= 0) {
    throw new Error("SEP_TERMINAL_ID معتبر نیست.");
  }
  const response = await fetch(VERIFY_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ RefNum: refNum, TerminalNumber: terminalId }),
    cache: "no-store",
  });
  const data = await response.json();
  const detail = data?.TransactionDetail || {};
  if (!response.ok || data?.Success !== true || Number(data?.ResultCode) !== 0) {
    return { success: false, message: data?.ResultDescription || "تأیید پرداخت سپ ناموفق بود.", raw: data };
  }
  return {
    success: true,
    amount: Number(detail?.OrginalAmount),
    refId: detail?.RRN ? String(detail.RRN) : String(detail?.RefNum || refNum),
    cardPan: detail?.MaskedPan || null,
    terminalNumber: Number(detail?.TerminalNumber),
    raw: data,
  };
}
