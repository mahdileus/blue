import { NextResponse } from "next/server";
import mongoose from "mongoose";

import connectToDB from "@/configs/db";
import { authAdmin } from "@/utils/auth-server";
import OrderModel from "@/models/Order";

export async function GET(req, context) {
  try {
    await connectToDB();

    const admin = await authAdmin();

    if (!admin) {
      return NextResponse.json(
        { message: "دسترسی غیرمجاز" },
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

    const order = await OrderModel.findById(orderId)
      .populate({
        path: "user",
        select: "_id name phone email role createdAt",
      })
      .lean();

    if (!order) {
      return NextResponse.json(
        { message: "سفارش مورد نظر یافت نشد" },
        { status: 404 }
      );
    }

    const totalItems = Array.isArray(order.items)
      ? order.items.reduce(
          (sum, item) => sum + (Number(item.quantity ?? 0) || 0),
          0
        )
      : 0;

    const uniqueItemsCount = Array.isArray(order.items)
      ? order.items.length
      : 0;

    const totalPrice = Number(order.pricing?.totalPrice ?? 0) || 0;

    const formattedOrder = {
      _id: order._id,
      orderNumber: order.orderNumber || "",

      user: order.user
        ? {
            _id: order.user._id,
            name: order.user.name || "",
            phone: order.user.phone || "",
            email: order.user.email || "",
            role: order.user.role || "USER",
            createdAt: order.user.createdAt || null,
          }
        : null,

      orderStatus: order.orderStatus || "pending",

      items: Array.isArray(order.items)
        ? order.items.map((item) => ({
            _id: item._id,

            product: item.product || null,

            productSnapshot: {
              title: item.productSnapshot?.title || "",
              slug: item.productSnapshot?.slug || "",
              thumbnail: item.productSnapshot?.thumbnail || "",
              sku: item.productSnapshot?.sku || "",
            },

            variant: item.variant
              ? {
                  variantId: item.variant.variantId || null,
                  name: item.variant.name || "",
                  sku: item.variant.sku || "",
                  image: item.variant.image || "",
                }
              : null,

            quantity: Number(item.quantity ?? 0) || 0,

            unitPrice: Number(item.unitPrice ?? 0) || 0,
            discountPercent: Number(item.discountPercent ?? 0) || 0,
            finalUnitPrice: Number(item.finalUnitPrice ?? 0) || 0,
            totalPrice: Number(item.totalPrice ?? 0) || 0,
          }))
        : [],

      pricing: {
        subtotal: Number(order.pricing?.subtotal ?? 0) || 0,
        itemsDiscount: Number(order.pricing?.itemsDiscount ?? 0) || 0,
        couponDiscount: Number(order.pricing?.couponDiscount ?? 0) || 0,
        shippingCost: Number(order.pricing?.shippingCost ?? 0) || 0,
        tax: Number(order.pricing?.tax ?? 0) || 0,
        totalPrice,
        totalPayable: totalPrice,
      },

      payment: {
        method: order.payment?.method || "",
        gateway: order.payment?.gateway || "",
        status: order.payment?.status || "unpaid",
        amount: Number(order.payment?.amount ?? 0) || 0,
        authority: order.payment?.authority || "",
        refId: order.payment?.refId || "",
        paidAt: order.payment?.paidAt || null,
      },

      shippingAddress: {
        recipientName: order.shippingAddress?.recipientName || "",
        recipientPhone: order.shippingAddress?.recipientPhone || "",
        province: order.shippingAddress?.province || "",
        city: order.shippingAddress?.city || "",
        postalCode: order.shippingAddress?.postalCode || "",
        address: order.shippingAddress?.address || "",
        plaque: order.shippingAddress?.plaque || "",
        unit: order.shippingAddress?.unit || "",
        location: order.shippingAddress?.location || null,
      },

      shippingMethod: {
        method: order.shippingMethod?.method || "",
        methodName: order.shippingMethod?.methodName || "",
        cost: Number(order.shippingMethod?.cost ?? 0) || 0,
        trackingNumber: order.shippingMethod?.trackingNumber || "",
        trackingUrl: order.shippingMethod?.trackingUrl || "",
        shippedAt: order.shippingMethod?.shippedAt || null,
        deliveredAt: order.shippingMethod?.deliveredAt || null,
      },

      notes: {
        customerNote: order.customerNote || "",
        adminNote: order.adminNote || "",
      },

      cancellation:
        order.orderStatus === "cancelled" ||
        order.cancelledAt ||
        order.cancelReason
          ? {
              cancelledAt: order.cancelledAt || null,
              cancelReason: order.cancelReason || "",
            }
          : null,

      summary: {
        totalItems,
        uniqueItemsCount,

        isPaid: order.payment?.status === "paid",
        isUnpaid: order.payment?.status === "unpaid",
        isPaymentPending: order.payment?.status === "pending",
        isPaymentFailed: order.payment?.status === "failed",

        paymentMethod: order.payment?.method || "",

        isPending: order.orderStatus === "pending",
        isProcessing: order.orderStatus === "processing",
        isShipped: order.orderStatus === "shipped",
        isDelivered: order.orderStatus === "delivered",
        isCancelled: order.orderStatus === "cancelled",
        isReturned: order.orderStatus === "returned",
      },

      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
    };

    return NextResponse.json(
      {
        order: formattedOrder,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("GET /api/admin/orders/[orderId] error:", error);

    return NextResponse.json(
      { message: "خطای سرور، لطفاً دوباره تلاش کنید" },
      { status: 500 }
    );
  }
}
