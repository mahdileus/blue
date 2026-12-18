import { NextResponse } from "next/server";
import mongoose from "mongoose";

import connectToDB from "@/configs/db";
import { authUser } from "@/utils/auth-server";

import OrderModel from "@/models/Order";
import ProductModel from "@/models/Product";

export async function PATCH(req, context) {
  try {
    await connectToDB();

    const user = await authUser();

    if (!user) {
      return NextResponse.json(
        { message: "ابتدا وارد حساب کاربری خود شوید" },
        { status: 401 }
      );
    }

    const { orderId } = await context.params;

    if (!orderId) {
      return NextResponse.json(
        { message: "شناسه سفارش الزامی است" },
        { status: 400 }
      );
    }

    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      return NextResponse.json(
        { message: "شناسه سفارش نامعتبر است" },
        { status: 400 }
      );
    }

    let body = {};
    try {
      body = await req.json();
    } catch {
      body = {};
    }

    const reason =
      typeof body.reason === "string" ? body.reason.trim() : "";

    if (reason.length > 500) {
      return NextResponse.json(
        { message: "دلیل لغو سفارش نمی‌تواند بیشتر از ۵۰۰ کاراکتر باشد" },
        { status: 400 }
      );
    }

    const order = await OrderModel.findOne({
      _id: orderId,
      user: user._id,
    });

    if (!order) {
      return NextResponse.json(
        { message: "سفارش مورد نظر یافت نشد" },
        { status: 404 }
      );
    }

    if (order.orderStatus === "cancelled") {
      return NextResponse.json(
        { message: "این سفارش قبلاً لغو شده است" },
        { status: 400 }
      );
    }

    if (["shipped", "delivered", "returned"].includes(order.orderStatus)) {
      return NextResponse.json(
        { message: "امکان لغو این سفارش در وضعیت فعلی وجود ندارد" },
        { status: 400 }
      );
    }

    if (!["pending", "processing"].includes(order.orderStatus)) {
      return NextResponse.json(
        { message: "این سفارش قابل لغو نیست" },
        { status: 400 }
      );
    }

    if (order.payment?.status === "paid") {
      return NextResponse.json(
        {
          message:
            "امکان لغو مستقیم سفارش پرداخت‌شده وجود ندارد، لطفاً با پشتیبانی تماس بگیرید",
        },
        { status: 400 }
      );
    }

    const shouldRestoreInventory =
      order.payment?.method === "cod" &&
      order.payment?.status !== "paid" &&
      Array.isArray(order.items) &&
      order.items.length > 0;

    if (shouldRestoreInventory) {
      for (const item of order.items) {
        if (!item?.product || !item?.quantity) continue;

        const quantity = Number(item.quantity) || 0;
        if (quantity <= 0) continue;

        const product = await ProductModel.findById(item.product);

        if (!product) {
          return NextResponse.json(
            {
              message: "یکی از محصولات سفارش یافت نشد و عملیات لغو انجام نشد",
            },
            { status: 404 }
          );
        }

        if (
          item.variant?.variantId &&
          Array.isArray(product.variants) &&
          product.variants.length > 0
        ) {
          const variant = product.variants.find(
            (variantItem) =>
              variantItem._id?.toString() ===
              item.variant.variantId?.toString()
          );

          if (!variant) {
            return NextResponse.json(
              {
                message:
                  "تنوع یکی از محصولات سفارش یافت نشد و عملیات لغو انجام نشد",
              },
              { status: 404 }
            );
          }

          variant.stock = (Number(variant.stock) || 0) + quantity;
        } else {
          product.stock = (Number(product.stock) || 0) + quantity;
        }

        product.totalStock = (Number(product.totalStock) || 0) + quantity;
        product.totalSold = Math.max(
          0,
          (Number(product.totalSold) || 0) - quantity
        );

        await product.save({ validateBeforeSave: false });
      }
    }

    order.orderStatus = "cancelled";
    order.cancelledAt = new Date();
    order.cancelReason = reason || "لغو توسط کاربر";

    if (order.payment?.status === "pending") {
      order.payment.status = "cancelled";
    }

    await order.save();

    return NextResponse.json(
      {
        message: "سفارش با موفقیت لغو شد",
        order: {
          _id: order._id,
          orderNumber: order.orderNumber,
          orderStatus: order.orderStatus,
          paymentStatus: order.payment?.status || "unpaid",
          cancelledAt: order.cancelledAt,
          cancelReason: order.cancelReason,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("PATCH /api/orders/[orderId]/cancel error:", error);

    return NextResponse.json(
      { message: "خطای سرور، لطفاً دوباره تلاش کنید" },
      { status: 500 }
    );
  }
}
