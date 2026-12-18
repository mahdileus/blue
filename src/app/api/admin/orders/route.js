import { NextResponse } from "next/server";

import connectToDB from "@/configs/db";
import OrderModel from "@/models/Order";
import { authAdmin } from "@/utils/auth-server";

const ALLOWED_ORDER_STATUSES = [
  "pending",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "returned",
];

const ALLOWED_PAYMENT_STATUSES = [
  "unpaid",
  "pending",
  "paid",
  "failed",
  "refunded",
  "cancelled",
];

const ALLOWED_PAYMENT_METHODS = ["cod", "online"];

export async function GET(req) {
  try {
    await connectToDB();

    const admin = await authAdmin(req);

    if (!admin) {
      return NextResponse.json(
        { message: "دسترسی غیرمجاز" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(req.url);

    const page = Math.max(1, Number(searchParams.get("page")) || 1);
    const limit = Math.min(
      50,
      Math.max(1, Number(searchParams.get("limit")) || 10)
    );

    const orderStatus = searchParams.get("orderStatus")?.trim() || "";
    const paymentStatus = searchParams.get("paymentStatus")?.trim() || "";
    const paymentMethod = searchParams.get("paymentMethod")?.trim() || "";
    const orderNumber = searchParams.get("orderNumber")?.trim() || "";

    if (orderStatus && !ALLOWED_ORDER_STATUSES.includes(orderStatus)) {
      return NextResponse.json(
        { message: "مقدار orderStatus نامعتبر است" },
        { status: 400 }
      );
    }

    if (paymentStatus && !ALLOWED_PAYMENT_STATUSES.includes(paymentStatus)) {
      return NextResponse.json(
        { message: "مقدار paymentStatus نامعتبر است" },
        { status: 400 }
      );
    }

    if (paymentMethod && !ALLOWED_PAYMENT_METHODS.includes(paymentMethod)) {
      return NextResponse.json(
        { message: "مقدار paymentMethod نامعتبر است" },
        { status: 400 }
      );
    }

    const query = {};

    if (orderStatus) query.orderStatus = orderStatus;
    if (paymentStatus) query["payment.status"] = paymentStatus;
    if (paymentMethod) query["payment.method"] = paymentMethod;

    if (orderNumber) {
      query.orderNumber = { $regex: orderNumber, $options: "i" };
    }

    const skip = (page - 1) * limit;

    const [orders, totalOrders] = await Promise.all([
      OrderModel.find(query)
        .select(`
          _id
          orderNumber
          user
          items
          pricing
          orderStatus
          payment
          shippingAddress
          shippingMethod
          createdAt
          updatedAt
        `)
        .populate({
          path: "user",
          select: "_id name phone email",
        })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      OrderModel.countDocuments(query),
    ]);

    const formattedOrders = Array.isArray(orders)
      ? orders.map((order) => {
          const items = Array.isArray(order.items) ? order.items : [];

          return {
            _id: order._id,
            orderNumber: order.orderNumber || "",

            user: order.user
              ? {
                  _id: order.user._id,
                  name: order.user.name || "",
                  phone: order.user.phone || "",
                  email: order.user.email || "",
                }
              : null,

            orderStatus: order.orderStatus || "pending",

            payment: {
              method: order.payment?.method || "",
              status: order.payment?.status || "unpaid",
              amount: order.payment?.amount || 0,
              gateway: order.payment?.gateway || "",
              refId: order.payment?.refId || "",
              paidAt: order.payment?.paidAt || null,
            },

            pricing: {
              subtotal: order.pricing?.subtotal || 0,
              itemsDiscount: order.pricing?.itemsDiscount || 0,
              couponDiscount: order.pricing?.couponDiscount || 0,
              shippingCost: order.pricing?.shippingCost || 0,
              tax: order.pricing?.tax || 0,
              totalPrice: order.pricing?.totalPrice || 0,
              totalPayable:
                order.pricing?.totalPayable ?? order.pricing?.totalPrice ?? 0,
            },

            shippingAddress: {
              recipientName: order.shippingAddress?.recipientName || "",
              recipientPhone: order.shippingAddress?.recipientPhone || "",
              province: order.shippingAddress?.province || "",
              city: order.shippingAddress?.city || "",
            },

            shippingMethod: {
              methodName: order.shippingMethod?.methodName || "",
              trackingNumber: order.shippingMethod?.trackingNumber || "",
              trackingUrl: order.shippingMethod?.trackingUrl || "",
              shippedAt: order.shippingMethod?.shippedAt || null,
              deliveredAt: order.shippingMethod?.deliveredAt || null,
            },

            totalItems: items.reduce(
              (sum, item) => sum + (Number(item.quantity) || 0),
              0
            ),

            uniqueItemsCount: items.length,

            partnerItemsCount: items.filter(
              (item) => item.priceType === "PARTNER"
            ).length,

            hasPartnerPricing: items.some(
              (item) => item.priceType === "PARTNER"
            ),

            itemsPreview: items.slice(0, 3).map((item) => ({
              title: item.productSnapshot?.title || "",
              thumbnail: item.productSnapshot?.thumbnail || "",
              quantity: item.quantity || 0,
              unitPrice: item.unitPrice || 0,
              finalUnitPrice: item.finalUnitPrice || 0,
              priceType: item.priceType || "NORMAL",
            })),

            createdAt: order.createdAt,
            updatedAt: order.updatedAt,
          };
        })
      : [];

    const totalPages = Math.max(1, Math.ceil(totalOrders / limit));

    return NextResponse.json(
      {
        orders: formattedOrders,
        pagination: {
          page,
          limit,
          totalOrders,
          totalPages,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("GET /api/admin/orders error:", error);

    return NextResponse.json(
      { message: "خطای سرور، لطفاً دوباره تلاش کنید" },
      { status: 500 }
    );
  }
}
