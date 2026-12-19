import "server-only";

import connectToDB from "@/configs/db";
import Order from "@/models/Order";
import User from "@/models/User";
import Product from "@/models/Product";
import Invoice from "@/models/Invoice";
import Payment from "@/models/Payment";
import {
  findContactByTag,
  findInvoiceByReference,
  getInvoice,
  saveContact,
  saveInvoice,
  saveInvoicePayment,
} from "@/lib/hesabfa/index.js";
import { siteToHesabfaPrice } from "@/lib/hesabfa/mappers/money.mapper";

const LOCK_MS = 2 * 60 * 1000;

function text(value) {
  return value == null ? "" : String(value).trim();
}

function num(value) {
  const n = Number(value || 0);
  return Number.isFinite(n) ? n : 0;
}

function nonNegative(value) {
  return Math.max(0, num(value));
}

function extractId(result) {
  const value = result?.Id ?? result?.ID ?? result?.id ?? result?.InvoiceId ?? result?.ContactId;
  return value == null ? "" : String(value);
}

function extractNumber(result) {
  const value = result?.Number ?? result?.number ?? result?.InvoiceNumber ?? result?.Code ?? result?.code;
  return value == null ? "" : String(value);
}

function toPersianDate(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-u-ca-persian", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (type) => parts.find((p) => p.type === type)?.value || "";
  return `${get("year")}/${get("month")}/${get("day")}`;
}

function contactTag(userId) {
  return `SITE-USER-${String(userId)}`;
}

function buildContactPayload(user, order) {
  const address = order.shippingAddress || {};
  return {
    Code: text(user?.hesabfa?.contactCode) || null,
    Name: text(address.recipientName) || text(user?.name) || `مشتری سایت ${text(user?.phone)}`,
    ContactType: 1,
    NationalCode: text(user?.idCard) || null,
    Address: text(address.address) || null,
    City: text(address.city) || null,
    State: text(address.province) || null,
    PostalCode: text(address.postalCode) || null,
    Mobile: text(address.recipientPhone) || text(user?.phone) || null,
    Email: text(user?.email) || null,
    Active: true,
    Tag: contactTag(user._id),
    Note: `مشتری فروشگاه اینترنتی - ${text(order.orderNumber)}`,
  };
}

async function persistContactIdentity(user, result, order) {
  const contactCode = extractNumber(result);
  if (!contactCode) {
    throw Object.assign(new Error("Hesabfa did not return a contact code"), {
      code: "HESABFA_CONTACT_CODE_MISSING",
    });
  }

  user.hesabfa = user.hesabfa || {};
  user.hesabfa.contactId = Number(extractId(result)) || user.hesabfa.contactId || null;
  user.hesabfa.contactCode = contactCode;
  user.hesabfa.contactTitle = text(result?.Name) || text(order.shippingAddress?.recipientName) || text(user.name);
  user.hesabfa.lastSyncAt = new Date();
  user.hesabfa.syncStatus = "synced";
  user.hesabfa.syncError = "";
  await user.save({ validateBeforeSave: false });
  return contactCode;
}

async function ensureContact(user, order) {
  if (text(user?.hesabfa?.contactCode)) return text(user.hesabfa.contactCode);

  // Idempotency guard for the crash window between Hesabfa contact creation
  // and persisting the returned contact code in MongoDB.
  try {
    const existing = await findContactByTag(contactTag(user._id));
    if (existing) return persistContactIdentity(user, existing, order);
  } catch (error) {
    console.warn("[HESABFA_CONTACT_LOOKUP_WARNING]", error?.message || error);
  }

  const result = await saveContact(buildContactPayload(user, order));
  try {
    return await persistContactIdentity(user, result, order);
  } catch (error) {
    const recovered = await findContactByTag(contactTag(user._id));
    if (recovered) return persistContactIdentity(user, recovered, order);
    throw error;
  }
}

function allocateAmount(totalAmount, weights) {
  const total = Math.round(nonNegative(totalAmount));
  if (!total || !weights.length) return weights.map(() => 0);

  const safeWeights = weights.map((value) => nonNegative(value));
  const weightTotal = safeWeights.reduce((sum, value) => sum + value, 0);
  if (weightTotal <= 0) {
    const result = weights.map(() => 0);
    result[result.length - 1] = total;
    return result;
  }

  const result = safeWeights.map((weight) => Math.floor((total * weight) / weightTotal));
  let remainder = total - result.reduce((sum, value) => sum + value, 0);

  const order = safeWeights
    .map((weight, index) => ({ weight, index }))
    .sort((a, b) => b.weight - a.weight);

  let cursor = 0;
  while (remainder > 0 && order.length) {
    result[order[cursor % order.length].index] += 1;
    remainder -= 1;
    cursor += 1;
  }

  return result;
}

async function buildProductCodeIndex(order) {
  const productIds = [...new Set((order.items || []).map((item) => String(item.product || "")).filter(Boolean))];
  if (!productIds.length) return new Map();

  const products = await Product.find({ _id: { $in: productIds } })
    .select("hesabfa.itemId hesabfa.code variants._id variants.hesabfa.itemId variants.hesabfa.code")
    .lean();

  return new Map(products.map((product) => [String(product._id), product]));
}

function resolveItemHesabfaCode(item, productIndex) {
  const snapshotVariantCode = text(item?.variant?.hesabfa?.code);
  const snapshotProductCode = text(item?.productSnapshot?.hesabfa?.code);

  if (item?.variant?.variantId && snapshotVariantCode) return snapshotVariantCode;
  if (!item?.variant?.variantId && snapshotProductCode) return snapshotProductCode;

  const product = productIndex.get(String(item?.product || ""));
  if (!product) return "";

  if (item?.variant?.variantId) {
    const variant = (product.variants || []).find(
      (candidate) => String(candidate?._id) === String(item.variant.variantId)
    );
    return text(variant?.hesabfa?.code);
  }

  return text(product?.hesabfa?.code);
}

async function buildInvoicePayload(order, contactCode) {
  const items = order.items || [];
  if (!items.length) {
    throw Object.assign(new Error("Order has no invoice items"), { code: "ORDER_ITEMS_EMPTY" });
  }

  const productIndex = await buildProductCodeIndex(order);
  const itemFinalTotals = items.map((item) => nonNegative(item.totalPrice || nonNegative(item.finalUnitPrice) * nonNegative(item.quantity)));
  const couponDiscount = nonNegative(order.pricing?.couponDiscount);
  const finalItemsTotal = itemFinalTotals.reduce((sum, value) => sum + value, 0);
  if (couponDiscount > finalItemsTotal) {
    throw Object.assign(new Error("Coupon discount exceeds order items total"), {
      code: "HESABFA_COUPON_DISCOUNT_INVALID",
    });
  }
  const couponAllocations = allocateAmount(couponDiscount, itemFinalTotals);
  const taxAllocations = allocateAmount(order.pricing?.tax, itemFinalTotals);

  const invoiceItems = items.map((item, index) => {
    const code = resolveItemHesabfaCode(item, productIndex);
    if (!code) {
      throw Object.assign(new Error(`Hesabfa code is missing for order item ${index + 1}`), {
        code: "HESABFA_ITEM_CODE_MISSING",
      });
    }

    const quantity = nonNegative(item.quantity);
    const baseUnitPrice = nonNegative(item.unitPrice || item.finalUnitPrice);
    const finalUnitPrice = nonNegative(item.finalUnitPrice || item.unitPrice);
    const itemDiscount = Math.max(0, Math.round((baseUnitPrice - finalUnitPrice) * quantity));
    const totalDiscount = itemDiscount + couponAllocations[index];

    return {
      RowNumber: index + 1,
      Description:
        text(item?.productSnapshot?.title) +
        (text(item?.variant?.name) ? ` - ${text(item.variant.name)}` : ""),
      ItemCode: code,
      Quantity: quantity,
      UnitPrice: siteToHesabfaPrice(baseUnitPrice),
      Discount: siteToHesabfaPrice(totalDiscount),
      Tax: siteToHesabfaPrice(taxAllocations[index]),
    };
  });

  const payload = {
    Number: null,
    Reference: `SITE-ORDER-${text(order.orderNumber) || String(order._id)}`,
    Date: toPersianDate(order.payment?.paidAt || new Date()),
    DueDate: toPersianDate(order.payment?.paidAt || new Date()),
    ContactCode: contactCode,
    ContactTitle: text(order.shippingAddress?.recipientName),
    Note: `سفارش سایت ${text(order.orderNumber)}`,
    Sent: false,
    InvoiceType: 0,
    Status: 1,
    Freight: siteToHesabfaPrice(nonNegative(order.pricing?.shippingCost)),
    WarehouseReceiptStatus: 0,
    InvoiceItems: invoiceItems,
  };

  const calculated = invoiceItems.reduce(
    (sum, item) => sum + item.UnitPrice * item.Quantity - item.Discount + item.Tax,
    payload.Freight
  );
  const expected = siteToHesabfaPrice(nonNegative(order.pricing?.totalPrice));

  if (Math.abs(calculated - expected) > 1) {
    const error = Object.assign(
      new Error(`Hesabfa invoice total mismatch. expected=${expected} calculated=${calculated}`),
      { code: "HESABFA_INVOICE_TOTAL_MISMATCH" }
    );
    error.details = { expected, calculated, orderId: String(order._id) };
    throw error;
  }

  return payload;
}

async function updateLocalPaymentRecord(order, status, payload = null, errorMessage = "") {
  const update = {
    "hesabfa.invoiceNumber": text(order.hesabfa?.invoiceNumber),
    "hesabfa.syncStatus": status,
    "hesabfa.lastPayload": payload,
    "hesabfa.syncError": errorMessage,
  };
  if (status === "success") update["hesabfa.syncedAt"] = new Date();

  await Payment.findOneAndUpdate(
    { order: order._id, status: "paid" },
    { $set: update },
    { sort: { createdAt: -1 } }
  );
}

async function syncPaymentIfConfigured(order, invoiceNumber) {
  const bankCode = text(process.env.HESABFA_ONLINE_BANK_CODE);
  if (!bankCode) {
    return { synced: false, skipped: true, reason: "HESABFA_ONLINE_BANK_CODE_NOT_CONFIGURED" };
  }

  if (order.hesabfa?.paymentSyncStatus === "success") {
    return { synced: true, idempotent: true, reason: "PAYMENT_ALREADY_SYNCED" };
  }

  const targetAmount = siteToHesabfaPrice(nonNegative(order.payment?.amount || order.pricing?.totalPrice));

  // Hesabfa's invoice/get response exposes Paid and Payable. This closes the
  // ambiguity window where savepayment succeeded but MongoDB was not updated.
  try {
    const remoteInvoice = await getInvoice({ number: invoiceNumber, type: 0 });
    const paid = nonNegative(remoteInvoice?.Paid);
    const payable = nonNegative(remoteInvoice?.Payable);
    if (paid >= targetAmount || (targetAmount > 0 && payable === 0)) {
      return { synced: true, idempotent: true, reason: "REMOTE_INVOICE_ALREADY_PAID" };
    }
  } catch (error) {
    console.warn("[HESABFA_PAYMENT_PRECHECK_WARNING]", error?.message || error);
  }

  const paymentPayload = {
    type: 0,
    number: invoiceNumber,
    bankCode,
    date: toPersianDate(order.payment?.paidAt || new Date()),
    amount: targetAmount,
    transactionNumber: text(order.payment?.refId || order.payment?.authority || `SITE-${order.orderNumber}`),
    description: `پرداخت آنلاین سفارش ${text(order.orderNumber)}`,
    transactionFee: 0,
  };

  order.hesabfa.lastPaymentPayload = paymentPayload;
  order.hesabfa.paymentLastAttemptAt = new Date();
  order.hesabfa.paymentSyncAttempts = nonNegative(order.hesabfa.paymentSyncAttempts) + 1;
  await order.save({ validateBeforeSave: false });
  await updateLocalPaymentRecord(order, "pending", paymentPayload, "");

  const result = await saveInvoicePayment(paymentPayload);
  return { synced: true, result, payload: paymentPayload };
}

async function persistPaymentSyncResult(order, paymentSync) {
  order.hesabfa.paymentSyncStatus = paymentSync.synced ? "success" : "pending";
  if (paymentSync.synced) order.hesabfa.paymentSyncedAt = new Date();
  if (paymentSync.synced) order.hesabfa.lastError = undefined;
  await order.save({ validateBeforeSave: false });

  await Invoice.updateOne(
    { order: order._id },
    {
      $set: {
        "hesabfa.paymentSyncStatus": paymentSync.synced ? "success" : "pending",
        ...(paymentSync.synced ? { "hesabfa.paymentSyncedAt": new Date() } : {}),
      },
    }
  );
  await updateLocalPaymentRecord(order, paymentSync.synced ? "success" : "pending", order.hesabfa.lastPaymentPayload || null, "");
}

async function retryExistingInvoicePayment(orderId) {
  const now = new Date();
  const lockUntil = new Date(Date.now() + LOCK_MS);

  const order = await Order.findOneAndUpdate(
    {
      _id: orderId,
      "payment.status": "paid",
      "hesabfa.syncStatus": "success",
      "hesabfa.invoiceNumber": { $nin: [null, ""] },
      $or: [
        { "hesabfa.lockExpiresAt": { $lte: now } },
        { "hesabfa.lockExpiresAt": null },
        { "hesabfa.lockExpiresAt": { $exists: false } },
      ],
    },
    { $set: { "hesabfa.lockExpiresAt": lockUntil } },
    { new: true }
  );

  if (!order) {
    const current = await Order.findById(orderId).select("hesabfa").lean();
    if (current?.hesabfa?.paymentSyncStatus === "success") {
      return { success: true, idempotent: true, invoiceNumber: current.hesabfa.invoiceNumber, paymentSync: { synced: true, idempotent: true } };
    }
    return { success: false, code: "ORDER_HESABFA_PAYMENT_SYNC_LOCKED" };
  }

  try {
    const paymentSync = await syncPaymentIfConfigured(order, order.hesabfa.invoiceNumber);
    await persistPaymentSyncResult(order, paymentSync);
    order.hesabfa.lockExpiresAt = null;
    await order.save({ validateBeforeSave: false });
    return {
      success: true,
      idempotent: true,
      invoiceId: text(order.hesabfa.invoiceId),
      invoiceNumber: text(order.hesabfa.invoiceNumber),
      paymentSync,
    };
  } catch (error) {
    order.hesabfa.paymentSyncStatus = "failed";
    order.hesabfa.lockExpiresAt = null;
    order.hesabfa.lastError = {
      message: error?.message || "Hesabfa payment sync failed",
      code: String(error?.code || "HESABFA_PAYMENT_SYNC_FAILED"),
      at: new Date(),
    };
    await order.save({ validateBeforeSave: false });
    await Invoice.updateOne(
      { order: order._id },
      { $set: { "hesabfa.paymentSyncStatus": "failed", "hesabfa.syncError": error?.message || "Hesabfa payment sync failed" } }
    );
    await updateLocalPaymentRecord(order, "failed", order.hesabfa.lastPaymentPayload || null, error?.message || "Hesabfa payment sync failed");
    return {
      success: true,
      invoiceId: text(order.hesabfa.invoiceId),
      invoiceNumber: text(order.hesabfa.invoiceNumber),
      paymentSync: { synced: false, reason: error?.message || "PAYMENT_SYNC_FAILED" },
    };
  }
}

export async function syncPaidOrderToHesabfa({ orderId, force = false } = {}) {
  await connectToDB();
  const existing = await Order.findById(orderId).select("hesabfa payment.status").lean();
  if (!existing) return { success: false, code: "ORDER_NOT_FOUND" };
  if (existing.payment?.status !== "paid") return { success: false, code: "ORDER_NOT_PAID" };

  if (existing.hesabfa?.syncStatus === "success" && existing.hesabfa?.invoiceNumber) {
    if (existing.hesabfa?.paymentSyncStatus === "success" || !text(process.env.HESABFA_ONLINE_BANK_CODE)) {
      return {
        success: true,
        idempotent: true,
        invoiceNumber: existing.hesabfa.invoiceNumber,
        invoiceId: existing.hesabfa.invoiceId || "",
        paymentSync: existing.hesabfa?.paymentSyncStatus === "success"
          ? { synced: true, idempotent: true }
          : { synced: false, skipped: true, reason: "HESABFA_ONLINE_BANK_CODE_NOT_CONFIGURED" },
      };
    }
    return retryExistingInvoicePayment(orderId);
  }

  const now = new Date();
  const lockUntil = new Date(Date.now() + LOCK_MS);
  const lockQuery = {
    _id: orderId,
    "payment.status": "paid",
    "hesabfa.syncStatus": { $ne: "success" },
    $or: [
      { "hesabfa.syncStatus": { $ne: "running" } },
      { "hesabfa.lockExpiresAt": { $lte: now } },
      { "hesabfa.lockExpiresAt": null },
      { "hesabfa.lockExpiresAt": { $exists: false } },
    ],
  };

  const locked = await Order.findOneAndUpdate(
    lockQuery,
    {
      $set: {
        "hesabfa.syncStatus": "running",
        "hesabfa.lockExpiresAt": lockUntil,
        "hesabfa.lastAttemptAt": now,
      },
      $inc: { "hesabfa.syncAttempts": 1 },
    },
    { new: true }
  );

  if (!locked) {
    const current = await Order.findById(orderId).select("hesabfa").lean();
    if (current?.hesabfa?.syncStatus === "success" && current?.hesabfa?.invoiceNumber) {
      return syncPaidOrderToHesabfa({ orderId, force });
    }
    return { success: false, code: "ORDER_HESABFA_SYNC_LOCKED" };
  }

  try {
    const order = await Order.findById(orderId);
    const user = await User.findById(order.user);
    if (!user) throw Object.assign(new Error("Order user not found"), { code: "ORDER_USER_NOT_FOUND" });

    const contactCode = await ensureContact(user, order);
    const payload = await buildInvoicePayload(order, contactCode);
    order.hesabfa.lastInvoicePayload = payload;
    order.hesabfa.contactCode = contactCode;
    await order.save({ validateBeforeSave: false });

    let invoiceResult = await findInvoiceByReference(payload.Reference, 0);
    if (!invoiceResult) {
      const savedInvoice = await saveInvoice(payload);
      invoiceResult = savedInvoice;
      if (!extractNumber(invoiceResult)) {
        invoiceResult = await findInvoiceByReference(payload.Reference, 0);
      }
    }

    const invoiceNumber = extractNumber(invoiceResult);
    const invoiceId = extractId(invoiceResult);
    if (!invoiceNumber) {
      throw Object.assign(new Error("Hesabfa did not return an invoice number"), {
        code: "HESABFA_INVOICE_NUMBER_MISSING",
      });
    }

    order.hesabfa.invoiceId = invoiceId;
    order.hesabfa.invoiceNumber = invoiceNumber;
    order.hesabfa.reference = payload.Reference;
    order.hesabfa.syncStatus = "success";
    order.hesabfa.syncedAt = new Date();
    order.hesabfa.lockExpiresAt = null;
    order.hesabfa.lastError = undefined;
    await order.save({ validateBeforeSave: false });

    await Invoice.findOneAndUpdate(
      { order: order._id },
      {
        $setOnInsert: {
          invoiceNumber: `SITE-${text(order.orderNumber) || String(order._id)}`,
          order: order._id,
          user: order.user,
          buyerInfo: {
            fullName: order.shippingAddress?.recipientName || user.name,
            phone: order.shippingAddress?.recipientPhone || user.phone,
            email: user.email || "",
            nationalId: user.idCard || "",
          },
          items: (order.items || []).map((item) => ({
            title: item.productSnapshot?.title || "",
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            discountPercent: item.discountPercent || 0,
            finalPrice: item.totalPrice,
          })),
          pricing: {
            subtotal: order.pricing?.subtotal || 0,
            discount: (order.pricing?.itemsDiscount || 0) + (order.pricing?.couponDiscount || 0),
            shippingCost: order.pricing?.shippingCost || 0,
            tax: order.pricing?.tax || 0,
            total: order.pricing?.totalPrice || 0,
          },
          payment: {
            method: order.payment?.gateway || order.payment?.method || "",
            transactionId: order.payment?.refId || order.payment?.authority || "",
            paidAt: order.payment?.paidAt || new Date(),
          },
        },
        $set: {
          "hesabfa.invoiceId": invoiceId,
          "hesabfa.invoiceNumber": invoiceNumber,
          "hesabfa.reference": payload.Reference,
          "hesabfa.sentAt": new Date(),
          "hesabfa.syncStatus": "sent",
          "hesabfa.syncError": "",
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    let paymentSync;
    try {
      paymentSync = await syncPaymentIfConfigured(order, invoiceNumber);
      await persistPaymentSyncResult(order, paymentSync);
    } catch (paymentError) {
      order.hesabfa.paymentSyncStatus = "failed";
      order.hesabfa.lastError = {
        message: paymentError?.message || "Hesabfa payment sync failed",
        code: String(paymentError?.code || "HESABFA_PAYMENT_SYNC_FAILED"),
        at: new Date(),
      };
      await order.save({ validateBeforeSave: false });
      await Invoice.updateOne(
        { order: order._id },
        { $set: { "hesabfa.paymentSyncStatus": "failed", "hesabfa.syncError": paymentError?.message || "Hesabfa payment sync failed" } }
      );
      await updateLocalPaymentRecord(order, "failed", order.hesabfa.lastPaymentPayload || null, paymentError?.message || "Hesabfa payment sync failed");
      paymentSync = { synced: false, reason: paymentError?.message || "PAYMENT_SYNC_FAILED" };
    }

    return { success: true, invoiceId, invoiceNumber, contactCode, paymentSync };
  } catch (error) {
    await Order.updateOne(
      { _id: orderId },
      {
        $set: {
          "hesabfa.syncStatus": "failed",
          "hesabfa.lockExpiresAt": null,
          "hesabfa.lastError": {
            message: error?.message || "Hesabfa order sync failed",
            code: String(error?.code || "HESABFA_ORDER_SYNC_FAILED"),
            at: new Date(),
          },
        },
      }
    );
    throw error;
  }
}

export async function syncPendingPaidOrdersToHesabfa({ limit = 20, onProgress = null } = {}) {
  await connectToDB();
  const safeLimit = Math.max(1, Math.min(Number(limit) || 20, 100));
  const now = new Date();
  const bankConfigured = Boolean(text(process.env.HESABFA_ONLINE_BANK_CODE));

  const conditions = [
    { "hesabfa.syncStatus": { $in: ["pending", "failed", null, ""] } },
    {
      "hesabfa.syncStatus": "running",
      "hesabfa.lockExpiresAt": { $lt: now },
    },
  ];

  if (bankConfigured) {
    conditions.push({
      "hesabfa.syncStatus": "success",
      "hesabfa.invoiceNumber": { $nin: [null, ""] },
      "hesabfa.paymentSyncStatus": { $in: ["pending", "failed"] },
    });
  }

  const orders = await Order.find({
    "payment.status": "paid",
    $or: conditions,
  })
    .sort({ createdAt: 1 })
    .limit(safeLimit)
    .select("_id orderNumber")
    .lean();

  const report = {
    success: true,
    selected: orders.length,
    processed: 0,
    succeeded: 0,
    failed: 0,
    results: [],
  };

  for (const candidate of orders) {
    try {
      const result = await syncPaidOrderToHesabfa({ orderId: candidate._id });
      report.processed += 1;
      if (result.success) report.succeeded += 1;
      else report.failed += 1;
      report.results.push({ orderId: String(candidate._id), orderNumber: candidate.orderNumber, ...result });
      if (typeof onProgress === "function") await onProgress(report);
    } catch (error) {
      report.processed += 1;
      report.failed += 1;
      report.results.push({
        orderId: String(candidate._id),
        orderNumber: candidate.orderNumber,
        success: false,
        code: error?.code || "HESABFA_ORDER_SYNC_FAILED",
        message: error?.message || "Hesabfa order sync failed",
      });
      if (typeof onProgress === "function") await onProgress(report);
    }
  }

  if (typeof onProgress === "function") await onProgress(report);
  return report;
}
