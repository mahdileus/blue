import { NextResponse } from "next/server";
import mongoose from "mongoose";

import connectToDB from "@/configs/db";
import { authUser } from "@/utils/auth-server";

import OrderModel from "@/models/Order";

export async function GET(req, context) {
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

    const order = await OrderModel.findOne({
      _id: orderId,
      user: user._id,
    })
      .select(
        `
        _id
        orderNumber
        user
        items
        pricing
        orderStatus
        payment
        shippingAddress
        shippingMethod
        couponSnapshot
        customerNote
        cancelledAt
        cancelReason
        createdAt
        updatedAt
        `
      )
      .lean();

    if (!order) {
      return NextResponse.json(
        { message: "سفارش مورد نظر یافت نشد" },
        { status: 404 }
      );
    }

    const formattedOrder = {
      _id: order._id,
      orderNumber: order.orderNumber || "",
      orderStatus: order.orderStatus,
      paymentStatus: order.payment?.status || "unpaid",

      items: Array.isArray(order.items)
        ? order.items.map((item) => ({
          _id: item._id,
          product: item.product,

          productSnapshot: {
            title: item.productSnapshot?.title || "",
            slug: item.productSnapshot?.slug || "",
            thumbnail: item.productSnapshot?.thumbnail || "",
            sku: item.productSnapshot?.sku || "",
          },

          variant: {
            variantId: item.variant?.variantId || null,
            name: item.variant?.name || "",
            sku: item.variant?.sku || "",
            image: item.variant?.image || "",
          },

          quantity: item.quantity || 0,
          priceType: item.priceType || "NORMAL",
          unitPrice: item.unitPrice || 0,
          discountPercent: item.discountPercent || 0,
          finalUnitPrice: item.finalUnitPrice || 0,
          totalPrice: item.totalPrice || 0,

        }))
        : [],

      pricing: {
        subtotal: order.pricing?.subtotal || 0,
        itemsDiscount: order.pricing?.itemsDiscount || 0,
        couponDiscount: order.pricing?.couponDiscount || 0,
        shippingCost: order.pricing?.shippingCost || 0,
        tax: order.pricing?.tax || 0,
        totalPrice: order.pricing?.totalPrice || 0,
      },

      payment: {
        method: order.payment?.method || "",
        gateway: order.payment?.gateway || "",
        status: order.payment?.status || "unpaid",
        amount: order.payment?.amount || 0,
        authority: order.payment?.authority || "",
        refId: order.payment?.refId || "",
        paidAt: order.payment?.paidAt || null,
      },

      shippingAddress: {
        recipientName: order.shippingAddress?.recipientName || "",
        recipientPhone: order.shippingAddress?.recipientPhone || "",
        province: order.shippingAddress?.province || "",
        city: order.shippingAddress?.city || "",
        address: order.shippingAddress?.address || "",
        postalCode: order.shippingAddress?.postalCode || "",
        plaque: order.shippingAddress?.plaque || "",
        unit: order.shippingAddress?.unit || "",
      },

      shippingMethod: {
        methodName: order.shippingMethod?.methodName || "",
        cost: order.shippingMethod?.cost || 0,
        estimatedDays: order.shippingMethod?.estimatedDays ?? null,
        trackingNumber: order.shippingMethod?.trackingNumber || "",
        trackingUrl: order.shippingMethod?.trackingUrl || "",
        shippedAt: order.shippingMethod?.shippedAt || null,
        deliveredAt: order.shippingMethod?.deliveredAt || null,
      },


      couponSnapshot: order.couponSnapshot
        ? {
          code: order.couponSnapshot.code || "",
          type: order.couponSnapshot.type || "",
          value: order.couponSnapshot.value || 0,
          discountAmount: order.couponSnapshot.discountAmount || 0,
        }
        : null,

      customerNote: order.customerNote || "",

      cancellation:
        order.orderStatus === "cancelled"
          ? {
            cancelledAt: order.cancelledAt || null,
            cancelReason: order.cancelReason || "",
          }
          : null,

      summary: {
        totalItems: Array.isArray(order.items)
          ? order.items.reduce(
            (total, item) => total + (Number(item.quantity) || 0),
            0
          )
          : 0,
        uniqueItemsCount: Array.isArray(order.items) ? order.items.length : 0,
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
    console.error("GET /api/orders/[orderId] error:", error);

    return NextResponse.json(
      { message: "خطای سرور، لطفاً دوباره تلاش کنید" },
      { status: 500 }
    );
  }
}

