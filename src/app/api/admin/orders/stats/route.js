import { NextResponse } from "next/server";

import connectToDB from "@/configs/db";
import { authAdmin } from "@/utils/auth-server";
import OrderModel from "@/models/Order";

export async function GET() {
  try {
    await connectToDB();

    const admin = await authAdmin();

    if (!admin) {
      return NextResponse.json(
        { message: "دسترسی غیرمجاز" },
        { status: 401 }
      );
    }

    const [
      totalOrders,
      pendingOrders,
      processingOrders,
      shippedOrders,
      deliveredOrders,
      cancelledOrders,
      returnedOrders,
      paidOrders,
      codOrders,
      onlineOrders,
      paidSalesResult,
    ] = await Promise.all([
      OrderModel.countDocuments(),
      OrderModel.countDocuments({ orderStatus: "pending" }),
      OrderModel.countDocuments({ orderStatus: "processing" }),
      OrderModel.countDocuments({ orderStatus: "shipped" }),
      OrderModel.countDocuments({ orderStatus: "delivered" }),
      OrderModel.countDocuments({ orderStatus: "cancelled" }),
      OrderModel.countDocuments({ orderStatus: "returned" }),
      OrderModel.countDocuments({ "payment.status": "paid" }),
      OrderModel.countDocuments({ "payment.method": "cod" }),
      OrderModel.countDocuments({ "payment.method": "online" }),
      OrderModel.aggregate([
        {
          $match: {
            "payment.status": "paid",
          },
        },
        {
          $group: {
            _id: null,
            totalSales: {
              $sum: {
                $ifNull: ["$pricing.totalPrice", 0],
              },
            },
          },
        },
      ]),
    ]);

    const totalSales = paidSalesResult?.[0]?.totalSales || 0;

    return NextResponse.json(
      {
        stats: {
          totalOrders,
          byStatus: {
            pending: pendingOrders,
            processing: processingOrders,
            shipped: shippedOrders,
            delivered: deliveredOrders,
            cancelled: cancelledOrders,
            returned: returnedOrders,
          },
          payment: {
            paidOrders,
            totalSales,
            byMethod: {
              cod: codOrders,
              online: onlineOrders,
            },
          },
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("GET /api/admin/orders/stats error:", error);

    return NextResponse.json(
      { message: "خطای سرور، لطفاً دوباره تلاش کنید" },
      { status: 500 }
    );
  }
}
