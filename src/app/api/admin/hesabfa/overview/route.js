import { NextResponse } from "next/server";
import connectToDB from "@/configs/db";
import Product from "@/models/Product";
import Order from "@/models/Order";
import HesabfaSyncJob from "@/models/HesabfaSyncJob";
import { authAdmin } from "@/utils/auth-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const admin = await authAdmin();
    if (!admin) return NextResponse.json({ ok: false, message: "دسترسی غیرمجاز است" }, { status: 401 });
    await connectToDB();

    const now = new Date();
    const staleRunningOrder = {
      "hesabfa.syncStatus": "running",
      "hesabfa.lockExpiresAt": { $lt: now },
    };

    const [
      dbProductsCount,
      connectedProductsCount,
      latestCatalog,
      latestInventory,
      latestInvoice,
      unsyncedPaidOrders,
      invoiceSyncedOrders,
      pendingPaymentSyncOrders,
      failedOrders,
    ] = await Promise.all([
      Product.countDocuments({}),
      Product.countDocuments({
        $or: [
          { "hesabfa.itemId": { $ne: null } },
          { "hesabfa.code": { $nin: [null, ""] } },
          { "variants.hesabfa.itemId": { $ne: null } },
          { "variants.hesabfa.code": { $nin: [null, ""] } },
        ],
      }),
      HesabfaSyncJob.findOne({ type: "catalog" }).sort({ createdAt: -1 }).lean(),
      HesabfaSyncJob.findOne({ type: "inventory" }).sort({ createdAt: -1 }).lean(),
      HesabfaSyncJob.findOne({ type: "invoice" }).sort({ createdAt: -1 }).lean(),
      Order.countDocuments({
        "payment.status": "paid",
        $or: [
          { "hesabfa.syncStatus": { $in: ["pending", "failed", null, ""] } },
          staleRunningOrder,
          { "hesabfa.syncStatus": { $exists: false } },
        ],
      }),
      Order.countDocuments({ "payment.status": "paid", "hesabfa.syncStatus": "success" }),
      Order.countDocuments({
        "payment.status": "paid",
        "hesabfa.syncStatus": "success",
        "hesabfa.paymentSyncStatus": { $in: ["pending", "failed"] },
      }),
      Order.find({
        "payment.status": "paid",
        $or: [
          { "hesabfa.syncStatus": "failed" },
          { "hesabfa.paymentSyncStatus": "failed" },
        ],
      })
        .sort({ updatedAt: -1 })
        .limit(8)
        .select("orderNumber pricing.totalPrice hesabfa.syncStatus hesabfa.paymentSyncStatus hesabfa.lastError createdAt updatedAt")
        .lean(),
    ]);

    return NextResponse.json({
      ok: true,
      data: {
        dbProductsCount,
        connectedProductsCount,
        catalogExpectedProducts: Number(latestCatalog?.stats?.total || 0),
        unsyncedPaidOrders,
        invoiceSyncedOrders,
        pendingPaymentSyncOrders,
        latest: { catalog: latestCatalog, inventory: latestInventory, invoice: latestInvoice },
        failedOrders,
        config: {
          credentialsConfigured: Boolean(process.env.HESABFA_API_KEY && process.env.HESABFA_LOGIN_TOKEN),
          yearConfigured: Boolean(process.env.HESABFA_YEAR_ID),
          bankConfigured: Boolean(process.env.HESABFA_ONLINE_BANK_CODE),
          cronSecretConfigured: Boolean(process.env.HESABFA_CRON_SECRET),
        },
      },
    });
  } catch (error) {
    return NextResponse.json({ ok: false, message: error?.message || "Failed to load Hesabfa overview" }, { status: 500 });
  }
}
