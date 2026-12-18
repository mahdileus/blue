import { NextResponse } from "next/server";
import mongoose from "mongoose";

import connectToDB from "@/configs/db";
import { authUser } from "@/utils/auth-server";

import OrderModel from "@/models/Order";
import ProductModel from "@/models/Product";
import CartModel from "@/models/Cart";
import { syncPaidOrderToHesabfa } from "@/lib/hesabfa/sync/order-invoice-sync";

/**
 * این helper فعلاً حالت mock / generic دارد.
 * بعداً باید به gateway واقعی پروژه متصل شود.
 */
async function verifyOnlinePayment({
  authority,
  amount,
  gateway,
}) {
  // نمونه ساختار خروجی استاندارد
  // این بخش را بعداً با API واقعی درگاه جایگزین می‌کنیم

  if (!authority) {
    return {
      success: false,
      message: "کد authority ارسال نشده است",
    };
  }

  // مثال mock:
  // اگر authority با TEST-OK شروع شود، پرداخت موفق فرض می‌شود
  if (authority.startsWith("TEST-OK")) {
    return {
      success: true,
      refId: `REF-${Date.now()}`,
      authority,
      amount,
      gateway: gateway || "test-gateway",
      raw: {
        verified: true,
      },
    };
  }

  return {
    success: false,
    message: "پرداخت توسط درگاه تأیید نشد",
    authority,
    raw: {
      verified: false,
    },
  };
}

async function finalizeOnlineOrder({ order, userId, session }) {
  if (!Array.isArray(order.items) || order.items.length === 0) {
    throw new Error("ORDER_ITEMS_EMPTY");
  }

  for (const item of order.items) {
    if (!item?.product || !item?.quantity) {
      throw new Error("INVALID_ORDER_ITEM");
    }

    const quantity = Number(item.quantity) || 0;
    if (quantity <= 0) {
      throw new Error("INVALID_ORDER_ITEM_QUANTITY");
    }

    const product = await ProductModel.findById(item.product).session(session);

    if (!product) {
      throw new Error("PRODUCT_NOT_FOUND");
    }

    if (
      item.variant?.variantId &&
      Array.isArray(product.variants) &&
      product.variants.length > 0
    ) {
      const variant = product.variants.find(
        (variantItem) =>
          variantItem._id?.toString() === item.variant.variantId?.toString()
      );

      if (!variant) {
        throw new Error("VARIANT_NOT_FOUND");
      }

      const currentVariantStock = Number(variant.stock) || 0;

      if (currentVariantStock < quantity) {
        throw new Error("INSUFFICIENT_VARIANT_STOCK");
      }

      variant.stock = currentVariantStock - quantity;
    } else {
      const currentProductStock = Number(product.stock) || 0;

      if (currentProductStock < quantity) {
        throw new Error("INSUFFICIENT_PRODUCT_STOCK");
      }

      product.stock = currentProductStock - quantity;
    }

    product.totalStock = Math.max(
      0,
      (Number(product.totalStock) || 0) - quantity
    );

    product.totalSold = (Number(product.totalSold) || 0) + quantity;

    await product.save({ session, validateBeforeSave: false });
  }

  await CartModel.findOneAndUpdate(
    { user: userId },
    { $set: { items: [] } },
    { session }
  );
}

export async function POST(req) {
  let session = null;

  try {
    await connectToDB();

    const user = await authUser();

    if (!user) {
      return NextResponse.json(
        { message: "ابتدا وارد حساب کاربری خود شوید" },
        { status: 401 }
      );
    }

    let body = {};
    try {
      body = await req.json();
    } catch {
      body = {};
    }

    const orderId =
      typeof body.orderId === "string" ? body.orderId.trim() : "";
    const authority =
      typeof body.authority === "string" ? body.authority.trim() : "";

    if (!orderId) {
      return NextResponse.json(
        { message: "شناسه سفارش الزامی است" },
        { status: 400 }
      );
    }

    if (!authority) {
      return NextResponse.json(
        { message: "authority الزامی است" },
        { status: 400 }
      );
    }

    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      return NextResponse.json(
        { message: "شناسه سفارش نامعتبر است" },
        { status: 400 }
      );
    }

    session = await mongoose.startSession();
    session.startTransaction();

    const order = await OrderModel.findOne({
      _id: orderId,
      user: user._id,
    }).session(session);

    if (!order) {
      await session.abortTransaction();
      session.endSession();

      return NextResponse.json(
        { message: "سفارش مورد نظر یافت نشد" },
        { status: 404 }
      );
    }

    if (order.payment?.method !== "online") {
      await session.abortTransaction();
      session.endSession();

      return NextResponse.json(
        { message: "این سفارش آنلاین نیست" },
        { status: 400 }
      );
    }

    if (order.orderStatus === "cancelled") {
      await session.abortTransaction();
      session.endSession();

      return NextResponse.json(
        { message: "این سفارش لغو شده است" },
        { status: 400 }
      );
    }

    if (order.payment?.status === "paid") {
      await session.abortTransaction();
      session.endSession();

      return NextResponse.json(
        {
          message: "این سفارش قبلاً با موفقیت پرداخت و نهایی شده است",
          order: {
            _id: order._id,
            orderNumber: order.orderNumber,
            orderStatus: order.orderStatus,
            paymentStatus: order.payment?.status || "paid",
            paidAt: order.payment?.paidAt || null,
            refId: order.payment?.refId || "",
          },
        },
        { status: 200 }
      );
    }

    if (!["pending"].includes(order.orderStatus)) {
      await session.abortTransaction();
      session.endSession();

      return NextResponse.json(
        {
          message:
            "فقط سفارش‌های در انتظار پرداخت/بررسی قابلیت verify آنلاین دارند",
        },
        { status: 400 }
      );
    }

    const expectedAmount =
      Number(order.payment?.amount) || Number(order.pricing?.totalPrice) || 0;

    const verifyResult = await verifyOnlinePayment({
      authority,
      amount: expectedAmount,
      gateway: order.payment?.gateway || "",
    });

    if (!verifyResult.success) {
      order.payment.authority = authority;

      if (
        order.payment?.status === "unpaid" ||
        order.payment?.status === "pending"
      ) {
        order.payment.status = "failed";
      }

      await order.save({ session });

      await session.commitTransaction();
      session.endSession();

      return NextResponse.json(
        {
          message: verifyResult.message || "پرداخت تأیید نشد",
          paymentStatus: order.payment?.status || "failed",
        },
        { status: 400 }
      );
    }

    if (Number(verifyResult.amount) !== expectedAmount) {
      order.payment.authority = authority;
      order.payment.status = "failed";

      await order.save({ session });

      await session.commitTransaction();
      session.endSession();

      return NextResponse.json(
        {
          message: "مبلغ پرداخت با مبلغ سفارش مطابقت ندارد",
        },
        { status: 400 }
      );
    }

    try {
      await finalizeOnlineOrder({
        order,
        userId: user._id,
        session,
      });
    } catch (error) {
      await session.abortTransaction();
      session.endSession();

      if (error.message === "ORDER_ITEMS_EMPTY") {
        return NextResponse.json(
          { message: "سفارش فاقد آیتم معتبر است" },
          { status: 400 }
        );
      }

      if (
        error.message === "INVALID_ORDER_ITEM" ||
        error.message === "INVALID_ORDER_ITEM_QUANTITY"
      ) {
        return NextResponse.json(
          { message: "اطلاعات یکی از آیتم‌های سفارش نامعتبر است" },
          { status: 400 }
        );
      }

      if (error.message === "PRODUCT_NOT_FOUND") {
        return NextResponse.json(
          { message: "یکی از محصولات سفارش یافت نشد" },
          { status: 404 }
        );
      }

      if (error.message === "VARIANT_NOT_FOUND") {
        return NextResponse.json(
          { message: "تنوع یکی از محصولات سفارش یافت نشد" },
          { status: 404 }
        );
      }

      if (error.message === "INSUFFICIENT_VARIANT_STOCK") {
        return NextResponse.json(
          {
            message:
              "موجودی یکی از تنوع‌های سفارش در زمان پرداخت کافی نیست",
          },
          { status: 409 }
        );
      }

      if (error.message === "INSUFFICIENT_PRODUCT_STOCK") {
        return NextResponse.json(
          {
            message: "موجودی یکی از محصولات سفارش در زمان پرداخت کافی نیست",
          },
          { status: 409 }
        );
      }

      throw error;
    }

    order.payment.authority = verifyResult.authority || authority;
    order.payment.refId = verifyResult.refId || "";
    order.payment.amount = expectedAmount;
    order.payment.status = "paid";
    order.payment.paidAt = new Date();

    if (!order.payment.gateway && verifyResult.gateway) {
      order.payment.gateway = verifyResult.gateway;
    }

    order.orderStatus = "processing";

    await order.save({ session });

    await session.commitTransaction();
    session.endSession();
    session = null;

    try {
      await syncPaidOrderToHesabfa({ orderId: order._id });
    } catch (hesabfaError) {
      // Local payment is already final. Hesabfa failure is persisted for admin retry.
      console.error("Hesabfa paid order sync error:", hesabfaError);
    }

    return NextResponse.json(
      {
        message: "پرداخت با موفقیت تأیید و سفارش نهایی شد",
        order: {
          _id: order._id,
          orderNumber: order.orderNumber,
          orderStatus: order.orderStatus,
          payment: {
            method: order.payment?.method || "online",
            gateway: order.payment?.gateway || "",
            status: order.payment?.status || "paid",
            amount: order.payment?.amount || 0,
            authority: order.payment?.authority || "",
            refId: order.payment?.refId || "",
            paidAt: order.payment?.paidAt || null,
          },
        },
      },
      { status: 200 }
    );
  } catch (error) {
    if (session) {
      try {
        await session.abortTransaction();
        session.endSession();
      } catch {}
    }

    console.error("POST /api/orders/online/verify error:", error);

    return NextResponse.json(
      { message: "خطای سرور، لطفاً دوباره تلاش کنید" },
      { status: 500 }
    );
  }
}
