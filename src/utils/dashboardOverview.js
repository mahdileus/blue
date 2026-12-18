import "server-only";
import User from "@/models/User";
import Ticket from "@/models/Ticket";
import Article from "@/models/Article";
import Product from "@/models/Product";
import Order from "@/models/Order";
import {
  buildSeries,
  localDay,
  dayNumber,
  dayKey,
  midnight,
  TIMEZONE,
  growth,
} from "./dashboardPeriods";
function monthStart(day) {
  const n = dayNumber(day);
  const d = Number(
    new Intl.DateTimeFormat("en-US-u-ca-persian", {
      day: "numeric",
      timeZone: "UTC",
    }).format(new Date(`${day}T12:00:00Z`)),
  );
  return dayKey(n - d + 1);
}
export async function getDashboardOverview(period) {
  const range = { createdAt: { $gte: period.start, $lt: period.end } };
  const paid = {
    "payment.status": "paid",
    orderStatus: { $nin: ["cancelled", "returned"] },
  };
  const month = monthStart(localDay(period.end));
  const previousMonth = monthStart(dayKey(dayNumber(month) - 1));
  let firstMonth = month;
  for (let i = 0; i < 11; i++)
    firstMonth = monthStart(dayKey(dayNumber(firstMonth) - 1));
  const monthFrom = midnight(month),
    previousFrom = midnight(previousMonth);
  const comparisonEnd = new Date(
    Math.min(
      monthFrom.getTime(),
      previousFrom.getTime() + (period.end - monthFrom),
    ),
  );
  const [
    users,
    products,
    orders,
    articles,
    tickets,
    lifetimeSales,
    userRows,
    previousUsers,
    ticketRows,
    pendingCount,
    highPriority,
    pendingTickets,
    recentUsers,
    latestArticles,
    latestOrders,
    latestTickets,
    monthlyRows,
    currentMonthSales,
    previousMonthSales,
    previousComparableSales,
    partnerPending,
  ] = await Promise.all([
    User.countDocuments({}),
    Product.countDocuments({}),
    Order.countDocuments({}),
    Article.countDocuments({}),
    Ticket.countDocuments({}),
    Order.aggregate([
      { $match: paid },
      {
        $group: {
          _id: null,
          sales: { $sum: "$pricing.totalPrice" },
          count: { $sum: 1 },
        },
      },
    ]),
    User.aggregate([
      { $match: range },
      {
        $facet: {
          daily: [
            {
              $group: {
                _id: {
                  $dateToString: {
                    date: "$createdAt",
                    format:
                      period.grain === "hour" ? "%Y-%m-%dT%H:00" : "%Y-%m-%d",
                    timezone: TIMEZONE,
                  },
                },
                orders: { $sum: 1 },
              },
            },
          ],
          count: [{ $count: "value" }],
        },
      },
    ]),
    User.countDocuments({
      createdAt: { $gte: period.previousStart, $lt: period.previousEnd },
    }),
    Ticket.aggregate([
      { $match: range },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
    Ticket.countDocuments({ status: "pending" }),
    Ticket.countDocuments({ status: "pending", priority: "high" }),
    Ticket.find({ status: "pending" })
      .sort({ createdAt: 1, _id: 1 })
      .limit(6)
      .select("title priority createdAt")
      .lean(),
    User.find({})
      .sort({ createdAt: -1, _id: -1 })
      .limit(6)
      .select("name role customerType partnerStatus createdAt")
      .lean(),
    Article.find({})
      .sort({ createdAt: -1, _id: -1 })
      .limit(5)
      .select("title createdAt")
      .lean(),
    Order.find({})
      .sort({ createdAt: -1, _id: -1 })
      .limit(4)
      .select("orderNumber createdAt")
      .lean(),
    Ticket.find({})
      .sort({ createdAt: -1, _id: -1 })
      .limit(4)
      .select("title createdAt")
      .lean(),
    Order.aggregate([
      {
        $match: {
          ...paid,
          createdAt: { $gte: midnight(firstMonth), $lt: period.end },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: {
              date: "$createdAt",
              format: "%Y-%m-%d",
              timezone: TIMEZONE,
            },
          },
          sales: { $sum: "$pricing.totalPrice" },
          paid: { $sum: 1 },
        },
      },
    ]),
    ...[
      [monthFrom, period.end],
      [previousFrom, monthFrom],
      [previousFrom, comparisonEnd],
    ].map(([start, end]) =>
      Order.aggregate([
        { $match: { ...paid, createdAt: { $gte: start, $lt: end } } },
        { $group: { _id: null, sales: { $sum: "$pricing.totalPrice" } } },
      ]),
    ),
    User.countDocuments({ partnerStatus: "PENDING" }),
  ]);
  const monthly = buildSeries(monthlyRows, {
    start: midnight(firstMonth),
    end: period.end,
    grain: "month",
  });
  const activity = [
    ...recentUsers.slice(0, 4).map((u) => ({
      id: `u-${u._id}`,
      title: "ثبت‌نام کاربر",
      text: u.name,
      createdAt: u.createdAt,
    })),
    ...latestOrders.map((o) => ({
      id: `o-${o._id}`,
      title: "ثبت سفارش",
      text: o.orderNumber,
      createdAt: o.createdAt,
    })),
    ...latestTickets.map((t) => ({
      id: `t-${t._id}`,
      title: "ثبت تیکت",
      text: t.title,
      createdAt: t.createdAt,
    })),
  ]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 8);
  return {
    totals: {
      users,
      products,
      orders,
      articles,
      tickets,
      sales: lifetimeSales[0]?.sales || 0,
      average: lifetimeSales[0]?.count
        ? lifetimeSales[0].sales / lifetimeSales[0].count
        : 0,
    },
    registrations: {
      count: userRows[0]?.count?.[0]?.value || 0,
      previous: previousUsers,
      series: buildSeries(userRows[0]?.daily || [], period),
    },
    support: {
      statuses: ticketRows,
      pendingCount,
      highPriority,
      pendingTickets,
    },
    recentUsers,
    latestArticles,
    activity,
    partnerPending,
    revenue: {
      monthly,
      current: currentMonthSales[0]?.sales || 0,
      previous: previousMonthSales[0]?.sales || 0,
      growth: growth(
        currentMonthSales[0]?.sales || 0,
        previousComparableSales[0]?.sales || 0,
      ),
      activeMonths: monthly.filter((m) => m.paid > 0).length,
      average: monthly.reduce((s, m) => s + m.sales, 0) / 12,
    },
  };
}
