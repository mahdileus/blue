import "server-only";
import { getDashboardOverview } from "./dashboardOverview";
import connectToDB from "@/configs/db";
import Order from "@/models/Order";
import Product from "@/models/Product";
import { getPeriod, buildSeries, TIMEZONE } from "./dashboardPeriods";

const saleMatch = {
  "payment.status": "paid",
  orderStatus: { $nin: ["cancelled", "returned"] },
};
const saleExpression = {
  $and: [
    { $eq: ["$payment.status", "paid"] },
    { $not: [{ $in: ["$orderStatus", ["cancelled", "returned"]] }] },
  ],
};
const summaryGroup = {
  _id: null,
  orders: { $sum: 1 },
  paid: { $sum: { $cond: [saleExpression, 1, 0] } },
  sales: { $sum: { $cond: [saleExpression, "$pricing.totalPrice", 0] } },
};
export async function getDashboardData(params) {
  await connectToDB();
  const period = getPeriod(params);
  const [currentRows, previousRows, inventoryRows, queueCount, overview] =
    await Promise.all([
      Order.aggregate([
        { $match: { createdAt: { $gte: period.start, $lt: period.end } } },
        {
          $facet: {
            summary: [{ $group: summaryGroup }],
            daily: [
              {
                $group: {
                  ...summaryGroup,
                  _id: {
                    $dateToString: {
                      date: "$createdAt",
                      format:
                        period.grain === "hour" ? "%Y-%m-%dT%H:00" : "%Y-%m-%d",
                      timezone: TIMEZONE,
                    },
                  },
                },
              },
              { $sort: { _id: 1 } },
            ],
            statuses: [
              { $group: { _id: "$orderStatus", count: { $sum: 1 } } },
              { $sort: { count: -1 } },
            ],
            payments: [
              { $group: { _id: "$payment.status", count: { $sum: 1 } } },
              { $sort: { count: -1 } },
            ],
            methods: [
              { $group: { _id: "$payment.method", count: { $sum: 1 } } },
              { $sort: { count: -1 } },
            ],
            gateways: [
              { $match: saleMatch },
              {
                $group: {
                  _id: "$payment.gateway",
                  count: { $sum: 1 },
                  sales: { $sum: "$pricing.totalPrice" },
                },
              },
              { $sort: { sales: -1 } },
            ],
            topProducts: [
              { $match: saleMatch },
              { $unwind: "$items" },
              {
                $group: {
                  _id: "$items.product",
                  title: { $last: "$items.productSnapshot.title" },
                  quantity: { $sum: "$items.quantity" },
                  sales: { $sum: "$items.totalPrice" },
                },
              },
              { $sort: { quantity: -1, _id: 1 } },
              { $limit: 7 },
            ],
            buyers: [
              { $match: saleMatch },
              {
                $group: {
                  _id: "$user",
                  orders: { $sum: 1 },
                  sales: { $sum: "$pricing.totalPrice" },
                },
              },
              {
                $group: {
                  _id: null,
                  count: { $sum: 1 },
                  repeat: { $sum: { $cond: [{ $gt: ["$orders", 1] }, 1, 0] } },
                },
              },
            ],
            topBuyers: [
              { $match: saleMatch },
              { $sort: { createdAt: 1 } },
              {
                $group: {
                  _id: "$user",
                  name: { $last: "$shippingAddress.recipientName" },
                  orders: { $sum: 1 },
                  sales: { $sum: "$pricing.totalPrice" },
                },
              },
              { $sort: { sales: -1, _id: 1 } },
              { $limit: 5 },
            ],
            recent: [
              { $sort: { createdAt: -1, _id: -1 } },
              { $limit: 6 },
              {
                $project: {
                  orderNumber: 1,
                  orderStatus: 1,
                  createdAt: 1,
                  "pricing.totalPrice": 1,
                  "payment.status": 1,
                  "shippingAddress.recipientName": 1,
                },
              },
            ],
          },
        },
      ]),
      Order.aggregate([
        {
          $match: {
            createdAt: { $gte: period.previousStart, $lt: period.previousEnd },
          },
        },
        { $group: summaryGroup },
      ]),
      Product.aggregate([
        { $match: { publishStatus: "published" } },
        {
          $project: {
            title: 1,
            slug: 1,
            rows: {
              $cond: [
                { $gt: [{ $size: { $ifNull: ["$variants", []] } }, 0] },
                "$variants",
                [{ name: "", stock: { $ifNull: ["$stock", 0] } }],
              ],
            },
          },
        },
        { $unwind: "$rows" },
        { $match: { "rows.stock": { $lte: 5 } } },
        {
          $facet: {
            count: [{ $count: "value" }],
            items: [
              { $sort: { "rows.stock": 1, _id: 1 } },
              { $limit: 6 },
              {
                $project: {
                  title: 1,
                  slug: 1,
                  name: "$rows.name",
                  stock: "$rows.stock",
                },
              },
            ],
          },
        },
      ]),
      Order.countDocuments({
        "payment.status": "paid",
        orderStatus: { $in: ["pending", "processing"] },
      }),
      getDashboardOverview(period),
    ]);
  const current = currentRows[0] || {};
  return JSON.parse(
    JSON.stringify({
      period: {
        preset: period.preset,
        grain: period.grain,

        start: period.start,
        end: period.end,
        displayEnd: period.displayEnd,

        previousStart: period.previousStart,
        previousEnd: period.previousEnd,
        previousDisplayEnd: period.previousDisplayEnd,

        comparisonCapped: period.comparisonCapped,

        from: period.from,
        to: period.to,
        validationError: period.validationError,
      },
      summary: current.summary?.[0] || { orders: 0, paid: 0, sales: 0 },
      previous: previousRows[0] || { orders: 0, paid: 0, sales: 0 },
      series: buildSeries(current.daily || [], period),
      statuses: current.statuses || [],
      payments: current.payments || [],
      gateways: current.gateways || [],
      methods: current.methods || [],
      topProducts: current.topProducts || [],
      topBuyers: current.topBuyers || [],
      buyers: current.buyers?.[0] || { count: 0, repeat: 0 },
      orders: current.recent || [],
      inventory: inventoryRows[0]?.items || [],
      lowStockCount: inventoryRows[0]?.count?.[0]?.value || 0,
      queueCount,
      overview,
    }),
  );
}
