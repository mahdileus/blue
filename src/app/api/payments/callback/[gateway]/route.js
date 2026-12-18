import { NextResponse } from "next/server";

import connectDB from "@/configs/db";
import OrderModel from "@/models/Order";
import ProductModel from "@/models/Product";
import CartModel from "@/models/Cart";
import { syncPaidOrderToHesabfa } from "@/lib/hesabfa/sync/order-invoice-sync";

import {
  notifyUserPaymentSucceeded,
  notifyAdminsNewPaidOrder,
} from "../../../../../../services/notification.events";

const ZIBAL_VERIFY_URL =
  process.env.ZIBAL_VERIFY_URL || "https://gateway.zibal.ir/v1/verify";
const SEP_VERIFY_URL =
  process.env.SEP_VERIFY_URL ||
  "https://sep.shaparak.ir/verifyTxnRandomSessionkey/ipg/VerifyTransaction";

function appUrl() {
  return (process.env.NEXT_PUBLIC_APP_URL || process.env.NEXT_PUBLIC_SITE_URL || "").replace(/\/$/, "");
}

function resultRedirect(status, gateway, orderId, message = "") {
  const base = appUrl();
  if (!base) throw new Error("NEXT_PUBLIC_APP_URL تنظیم نشده است.");
  const url = new URL("/checkout/result", base);
  url.searchParams.set("status", status);
  url.searchParams.set("gateway", gateway);
  if (orderId) url.searchParams.set("orderId", String(orderId));
  if (message) url.searchParams.set("message", message);
  return NextResponse.redirect(url, 303);
}

function toRials(tomanAmount) {
  const amount = Number(tomanAmount);
  if (!Number.isSafeInteger(amount) || amount <= 0) return 0;
  const rials = amount * 10;
  return Number.isSafeInteger(rials) ? rials : 0;
}

async function decreaseStockForOrder(order) {
  for (const item of order.items || []) {
    if (item.variant?.variantId) {
      const product = await ProductModel.findOne({
        _id: item.product,
        "variants._id": item.variant.variantId,
      });
      if (!product) throw new Error("PRODUCT_VARIANT_NOT_FOUND");

      const variant = product.variants.id(item.variant.variantId);
      if (!variant) throw new Error("PRODUCT_VARIANT_NOT_FOUND");
      if (variant.stock < item.quantity) throw new Error("INSUFFICIENT_VARIANT_STOCK");

      variant.stock -= item.quantity;
      product.totalStock = Math.max(0, (product.totalStock || 0) - item.quantity);
      product.totalSold = (product.totalSold || 0) + item.quantity;
      if (product.totalStock <= 0) product.status = "out_of_stock";
      await product.save();
    } else {
      const product = await ProductModel.findById(item.product);
      if (!product) throw new Error("PRODUCT_NOT_FOUND");

      const currentStock = product.totalStock ?? product.stock ?? 0;
      if (currentStock < item.quantity) throw new Error("INSUFFICIENT_PRODUCT_STOCK");

      if (typeof product.totalStock === "number") {
        product.totalStock = Math.max(0, product.totalStock - item.quantity);
      }
      if (typeof product.stock === "number") {
        product.stock = Math.max(0, product.stock - item.quantity);
      }
      product.totalSold = (product.totalSold || 0) + item.quantity;
      const finalStock = product.totalStock ?? product.stock ?? 0;
      if (finalStock <= 0) product.status = "out_of_stock";
      await product.save();
    }
  }
}

async function clearUserCart(userId) {
  if (userId) await CartModel.updateOne({ user: userId }, { $set: { items: [] } });
}

async function verifyZibal(trackId) {
  const merchant = process.env.ZIBAL_MERCHANT;
  if (!merchant) throw new Error("ZIBAL_MERCHANT تنظیم نشده است.");

  const response = await fetch(ZIBAL_VERIFY_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ merchant, trackId }),
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  const raw = await response.text();
  let data;
  try { data = raw ? JSON.parse(raw) : {}; } catch { throw new Error("پاسخ تأیید زیبال نامعتبر است."); }

  return {
    ok: response.ok && [100, 201].includes(Number(data?.result)),
    amount: Number(data?.amount),
    refId: data?.refNumber ? String(data.refNumber) : "",
    cardPan: data?.cardNumber ? String(data.cardNumber) : "",
    raw: data,
  };
}

async function verifySep(refNum) {
  const terminalId = process.env.SEP_TERMINAL_ID;
  if (!terminalId) throw new Error("SEP_TERMINAL_ID تنظیم نشده است.");
  const terminalNumber = Number(terminalId);
  if (!Number.isSafeInteger(terminalNumber) || terminalNumber <= 0) {
    throw new Error("SEP_TERMINAL_ID باید یک شماره ترمینال عددی معتبر باشد.");
  }

  const response = await fetch(SEP_VERIFY_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ RefNum: refNum, TerminalNumber: terminalNumber }),
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  const raw = await response.text();
  let data;
  try { data = raw ? JSON.parse(raw) : {}; } catch { throw new Error("پاسخ تأیید سپ نامعتبر است."); }
  console.log("SEP verify:", JSON.stringify(data));

  const detail = data?.TransactionDetail || {};
  return {
    ok: response.ok && data?.Success === true && Number(data?.ResultCode) === 0,
    amount: Number(detail?.OrginalAmount),
    terminalNumber: Number(detail?.TerminalNumber),
    refNum: String(detail?.RefNum || ""),
    refId: detail?.RRN ? String(detail.RRN) : String(detail?.RefNum || refNum),
    cardPan: detail?.MaskedPan ? String(detail.MaskedPan) : "",
    raw: data,
  };
}

async function syncPaidOrderAccounting(orderId) {
  try {
    await syncPaidOrderToHesabfa({ orderId });
  } catch (error) {
    console.error("Hesabfa paid order sync error:", error);
  }
}

async function finalizePaidOrder(order) {
  if (order.payment?.status === "paid") return { paid: true, duplicate: true };

  const staleBefore = new Date(Date.now() - 2 * 60 * 1000);
  const claimed = await OrderModel.findOneAndUpdate(
    {
      _id: order._id,
      "payment.status": { $ne: "paid" },
      $or: [
        { "payment.finalizingAt": null },
        { "payment.finalizingAt": { $exists: false } },
        { "payment.finalizingAt": { $lt: staleBefore } },
      ],
    },
    { $set: { "payment.finalizingAt": new Date() } },
    { new: true }
  ).populate("user", "_id name phone");

  if (!claimed) {
    const latest = await OrderModel.findById(order._id).select("payment.status").lean();
    return { paid: latest?.payment?.status === "paid", processing: latest?.payment?.status !== "paid" };
  }

  try {
    await decreaseStockForOrder(claimed);
    await clearUserCart(claimed.user?._id || claimed.user);

    claimed.payment.status = "paid";
    claimed.payment.paidAt = new Date();
    claimed.payment.finalizingAt = null;
    claimed.orderStatus = "processing";
    await claimed.save();

    try {
      await notifyUserPaymentSucceeded(claimed);
      await notifyAdminsNewPaidOrder(claimed);
    } catch (notificationError) {
      console.error("payment success notifications error:", notificationError);
    }
    await syncPaidOrderAccounting(claimed._id);
    return { paid: true, duplicate: false };
  } catch (error) {
    await OrderModel.updateOne(
      { _id: claimed._id },
      { $set: { "payment.finalizingAt": null } }
    );
    throw error;
  }
}

async function handleZibal(searchParams) {
  const trackId = searchParams.get("trackId");
  const success = searchParams.get("success");
  if (!trackId) return resultRedirect("failed", "zibal", "", "شناسه تراکنش زیبال دریافت نشد.");

  const order = await OrderModel.findOne({
    "payment.gateway": "zibal",
    "payment.trackId": String(trackId),
  }).populate("user", "_id name phone");

  if (!order) return resultRedirect("failed", "zibal", "", "سفارش مرتبط با تراکنش پیدا نشد.");
  if (order.payment.status === "paid") return resultRedirect("success", "zibal", order._id);
  if (String(success) !== "1") {
    order.payment.status = "failed";
    order.payment.message = "پرداخت در زیبال تکمیل نشد.";
    await order.save();
    return resultRedirect("failed", "zibal", order._id);
  }

  const verify = await verifyZibal(String(trackId));
  const expectedAmount = toRials(order.payment?.amount ?? order.pricing?.totalPrice);
  if (!verify.ok || !expectedAmount || verify.amount !== expectedAmount) {
    order.payment.status = "failed";
    order.payment.message = verify.ok ? "مبلغ تأییدشده با مبلغ سفارش مطابقت ندارد." : "تأیید پرداخت زیبال ناموفق بود.";
    await order.save();
    return resultRedirect("failed", "zibal", order._id, order.payment.message);
  }

  order.payment.refId = verify.refId;
  order.payment.cardPan = verify.cardPan;
  await order.save();
  const finalized = await finalizePaidOrder(order);
  return resultRedirect(finalized.paid ? "success" : "pending", "zibal", order._id);
}

async function handleSep(fields) {
  const resNum = String(fields.ResNum || fields.resNum || "").trim();
  const refNum = String(fields.RefNum || fields.refNum || "").trim();
  const state = String(fields.State || fields.state || "").trim().toUpperCase();
  const callbackTerminal = String(fields.TerminalId || fields.TerminalNumber || "").trim();
  if (!resNum) return resultRedirect("failed", "sep", "", "شماره سفارش از درگاه سپ دریافت نشد.");

  const order = await OrderModel.findOne({
    "payment.resNum": resNum,
    "payment.gateway": "sep",
  }).populate("user", "_id name phone");

  if (!order) return resultRedirect("failed", "sep", "", "سفارش مرتبط با تراکنش سپ پیدا نشد.");
  if (order.payment.status === "paid") return resultRedirect("success", "sep", order._id);

  const configuredTerminal = String(process.env.SEP_TERMINAL_ID || "").trim();
  console.log("SEP callback fields:", { callbackTerminal, configuredTerminal });
  console.log("SEP callback raw:", { State: fields.State, Status: fields.Status, RefNum: fields.RefNum, ResNum: fields.ResNum, TraceNo: fields.TraceNo });

  if (state !== "OK" || !refNum) {
    order.payment.status = "failed";
    order.payment.message = "پرداخت در سپ تکمیل نشد.";
    await order.save();
    return resultRedirect("failed", "sep", order._id);
  }

  const reusedReference = await OrderModel.exists({
    _id: { $ne: order._id },
    "payment.refId": refNum,
  });
  if (reusedReference) {
    order.payment.status = "failed";
    order.payment.message = "شناسه مرجع این تراکنش قبلاً برای سفارش دیگری ثبت شده است.";
    await order.save();
    return resultRedirect("failed", "sep", order._id, order.payment.message);
  }

  const verify = await verifySep(refNum);
  const expectedAmount = toRials(order.payment?.amount ?? order.pricing?.totalPrice);
  const terminalMatches = verify.terminalNumber === Number(configuredTerminal);
  const refMatches = !verify.refNum || verify.refNum === refNum;

  if (!verify.ok || !expectedAmount || verify.amount !== expectedAmount || !terminalMatches || !refMatches) {
    order.payment.status = "failed";
    order.payment.message = verify.ok ? "اطلاعات تأییدشده سپ با سفارش مطابقت ندارد." : "تأیید پرداخت سپ ناموفق بود.";
    await order.save();
    return resultRedirect("failed", "sep", order._id, order.payment.message);
  }

  order.payment.refId = verify.refId;
  order.payment.cardPan = verify.cardPan;
  await order.save();
  const finalized = await finalizePaidOrder(order);
  return resultRedirect(finalized.paid ? "success" : "pending", "sep", order._id);
}

async function dispatchCallback(gateway, fields) {
  await connectDB();
  if (gateway === "zibal") return handleZibal(new URLSearchParams(fields));
  if (gateway === "sep") return handleSep(fields);
  return resultRedirect("failed", gateway || "unknown", "", "درگاه پرداخت پشتیبانی نمی‌شود.");
}

export async function GET(req, { params }) {
  try {
    const { gateway } = await params;
    const searchParams = new URL(req.url).searchParams;
    return await dispatchCallback(gateway, Object.fromEntries(searchParams.entries()));
  } catch (error) {
    console.error("GET payment callback error:", error);
    return resultRedirect("failed", "unknown", "", "خطا در بررسی نتیجه پرداخت.");
  }
}

export async function POST(req, { params }) {
  try {
    const { gateway } = await params;
    const formData = await req.formData();
    const fields = Object.fromEntries(formData.entries());
    return await dispatchCallback(gateway, fields);
  } catch (error) {
    console.error("POST payment callback error:", error);
    return resultRedirect("failed", "sep", "", "خطا در بررسی نتیجه پرداخت.");
  }
}
