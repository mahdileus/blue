import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { randomUUID } from "node:crypto";

import connectDB from "@/configs/db";
import OrderModel from "@/models/Order";
import { authUser } from "@/utils/auth-server";

const ZIBAL_REQUEST_URL =
  process.env.ZIBAL_REQUEST_URL || "https://gateway.zibal.ir/v1/request";
const ZIBAL_START_PAY_URL =
  process.env.ZIBAL_START_PAY_URL || "https://gateway.zibal.ir/start/";
const SEP_TOKEN_URL =
  process.env.SEP_TOKEN_URL || "https://sep.shaparak.ir/onlinepg/onlinepg";

function getAppUrl() {
  const value = process.env.NEXT_PUBLIC_APP_URL || process.env.NEXT_PUBLIC_SITE_URL;
  if (!value) throw new Error("NEXT_PUBLIC_APP_URL تنظیم نشده است.");
  return value.replace(/\/$/, "");
}

function toRials(tomanAmount) {
  const amount = Number(tomanAmount);
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    throw new Error("مبلغ سفارش معتبر نیست.");
  }
  const rials = amount * 10;
  if (!Number.isSafeInteger(rials)) throw new Error("مبلغ سفارش بیش از حد مجاز است.");
  return rials;
}

async function readJsonResponse(response, gateway) {
  const raw = await response.text();
  try {
    return raw ? JSON.parse(raw) : {};
  } catch {
    throw new Error(`پاسخ ${gateway} قابل پردازش نیست.`);
  }
}

async function initZibalPayment(order, user, amountRials) {
  const merchant = process.env.ZIBAL_MERCHANT;
  if (!merchant) throw new Error("ZIBAL_MERCHANT تنظیم نشده است.");

  const callbackUrl = `${getAppUrl()}/api/payments/callback/zibal`;
  const response = await fetch(ZIBAL_REQUEST_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      merchant,
      amount: amountRials,
      callbackUrl,
      description: `پرداخت سفارش ${order.orderNumber || order._id}`,
      mobile: user?.phone || user?.mobile || undefined,
      orderId: String(order._id),
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });

  const result = await readJsonResponse(response, "زیبال");
  if (!response.ok || Number(result?.result) !== 100 || !result?.trackId) {
    const error = new Error(result?.message || "ایجاد درخواست پرداخت زیبال ناموفق بود.");
    error.gateway = "zibal";
    error.gatewayCode = result?.result;
    error.status = 502;
    throw error;
  }

  const trackId = String(result.trackId);
  return {
    trackId,
    paymentUrl: `${ZIBAL_START_PAY_URL.replace(/\/$/, "")}/${encodeURIComponent(trackId)}`,
    raw: result,
  };
}

async function initSepPayment(order, user, amountRials) {
  const terminalId = process.env.SEP_TERMINAL_ID;
  if (!terminalId) throw new Error("SEP_TERMINAL_ID تنظیم نشده است.");

  const resNum = `${order.orderNumber || order._id}-${Date.now()}-${randomUUID().slice(0, 8)}`;
  const callbackUrl = `${getAppUrl()}/api/payments/callback/sep`;
  const response = await fetch(SEP_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      Action: "token",
      TerminalId: terminalId,
      Amount: amountRials,
      ResNum: resNum,
      RedirectUrl: callbackUrl,
      CellNumber: user?.phone || user?.mobile || undefined,
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });

  const result = await readJsonResponse(response, "سپ");
  if (!response.ok || Number(result?.status) !== 1 || !result?.token) {
    const error = new Error(
      result?.errorDesc || result?.errorMessage || "دریافت توکن پرداخت سپ ناموفق بود."
    );
    error.gateway = "sep";
    error.gatewayCode = result?.errorCode || result?.status;
    error.status = 502;
    throw error;
  }

  return {
    authority: String(result.token),
    // SEP کلاسیک باید با فرم POST و فیلد Token باز شود.
    paymentUrl: `${getAppUrl()}/payment/sep/redirect?token=${encodeURIComponent(result.token)}`,
    raw: result,
    resNum,
  };
}

export async function POST(req) {
  try {
    await connectDB();

    const user = await authUser();
    if (!user) {
      return NextResponse.json({ message: "ابتدا وارد حساب کاربری خود شوید." }, { status: 401 });
    }

    const body = await req.json();
    const { orderId, gateway } = body || {};

    if (!orderId || !mongoose.Types.ObjectId.isValid(orderId)) {
      return NextResponse.json({ message: "شناسه سفارش نامعتبر است." }, { status: 400 });
    }

    if (!["zibal", "sep"].includes(gateway)) {
      return NextResponse.json({ message: "درگاه پرداخت نامعتبر است." }, { status: 400 });
    }

    const order = await OrderModel.findOne({ _id: orderId, user: user._id });
    if (!order) {
      return NextResponse.json({ message: "سفارش یافت نشد." }, { status: 404 });
    }

    if (order.payment?.method !== "online") {
      return NextResponse.json({ message: "این سفارش برای پرداخت آنلاین نیست." }, { status: 400 });
    }

    if (["cancelled", "returned"].includes(order.orderStatus)) {
      return NextResponse.json({ message: "این سفارش قابل پرداخت نیست." }, { status: 400 });
    }

    if (order.payment?.status === "paid") {
      return NextResponse.json({ message: "این سفارش قبلاً پرداخت شده است." }, { status: 409 });
    }

    const amountRials = toRials(order.payment?.amount ?? order.pricing?.totalPrice);
    const result = gateway === "zibal"
      ? await initZibalPayment(order, user, amountRials)
      : await initSepPayment(order, user, amountRials);

    order.payment.gateway = gateway;
    order.payment.status = "pending";
    order.payment.refId = "";
    order.payment.cardPan = "";
    order.payment.message = "";
    order.payment.authority = gateway === "sep" ? result.authority : "";
    order.payment.trackId = gateway === "zibal" ? result.trackId : "";
    order.payment.resNum = gateway === "sep" ? result.resNum : "";
    await order.save();

    return NextResponse.json({
      message: "درخواست پرداخت ایجاد شد.",
      paymentUrl: result.paymentUrl,
      gateway,
    });
  } catch (error) {
    console.error("POST /api/payments/init error:", error);
    return NextResponse.json(
      {
        message: error?.message || "خطا در ایجاد درخواست پرداخت.",
        gateway: error?.gateway,
        gatewayCode: error?.gatewayCode,
      },
      { status: error?.status || 500 }
    );
  }
}
