import "server-only";

import connectToDB from "@/configs/db";
import HesabfaSyncJob from "@/models/HesabfaSyncJob";
import { syncPendingPaidOrdersToHesabfa } from "./order-invoice-sync";

export async function runHesabfaOrderRecoveryJob({
  limit = 20,
  triggeredBy = "system",
  adminUserId = null,
} = {}) {
  await connectToDB();

  const staleBefore = new Date(Date.now() - 30 * 60 * 1000);

  await HesabfaSyncJob.updateMany(
    {
      type: "invoice",
      status: "running",
      $or: [
        { lastHeartbeatAt: { $lt: staleBefore } },
        { lastHeartbeatAt: null },
        { lastHeartbeatAt: { $exists: false } },
      ],
    },
    {
      $set: {
        status: "failed",
        finishedAt: new Date(),
        lastError: "Stale invoice recovery job was released automatically",
      },
    }
  );

  const active = await HesabfaSyncJob.findOne({
    type: "invoice",
    status: { $in: ["pending", "preparing", "ready", "running"] },
  }).lean();

  if (active) {
    return { success: true, skipped: true, code: "INVOICE_RECOVERY_ALREADY_RUNNING", job: active };
  }

  const job = await HesabfaSyncJob.create({
    type: "invoice",
    status: "running",
    dryRun: false,
    triggeredBy,
    startedAt: new Date(),
    lastHeartbeatAt: new Date(),
    metadata: {
      source: triggeredBy === "cron" ? "cron" : "admin",
      adminUserId: adminUserId ? String(adminUserId) : null,
      invoice: {},
    },
  });

  try {
    const report = await syncPendingPaidOrdersToHesabfa({
      limit,
      onProgress: async (current) => {
        const heartbeat = new Date();
        await HesabfaSyncJob.updateOne(
          { _id: job._id, status: "running" },
          {
            $set: {
              lastHeartbeatAt: heartbeat,
              "stats.total": current.selected,
              "stats.processed": current.processed,
              "stats.updated": current.succeeded,
              "stats.failed": current.failed,
              "progress.offset": current.processed,
              "progress.nextOffset": current.processed,
              "progress.percentage": current.selected
                ? Math.min(100, Number(((current.processed / current.selected) * 100).toFixed(2)))
                : 100,
            },
          }
        );
      },
    });
    const finishedAt = new Date();
    const errors = report.results
      .filter((item) => !item.success)
      .slice(0, 100)
      .map((item) => ({
        sourceProductId: item.orderNumber || "",
        code: item.code || "HESABFA_ORDER_SYNC_FAILED",
        message: item.message || "Order sync failed",
        createdAt: finishedAt,
      }));

    await HesabfaSyncJob.updateOne(
      { _id: job._id },
      {
        $set: {
          status: report.failed > 0 ? "completed_with_errors" : "completed",
          finishedAt,
          lastHeartbeatAt: finishedAt,
          "progress.offset": report.processed,
          "progress.nextOffset": report.processed,
          "progress.currentBatch": report.processed > 0 ? 1 : 0,
          "progress.totalBatches": report.selected > 0 ? 1 : 0,
          "progress.percentage": 100,
          "stats.total": report.selected,
          "stats.processed": report.processed,
          "stats.updated": report.succeeded,
          "stats.failed": report.failed,
          "metadata.invoice": {
            selected: report.selected,
            succeeded: report.succeeded,
            failed: report.failed,
          },
          errors,
          lastError: errors[0]?.message || "",
        },
      }
    );

    return { success: report.failed === 0, report, job: await HesabfaSyncJob.findById(job._id).lean() };
  } catch (error) {
    await HesabfaSyncJob.updateOne(
      { _id: job._id },
      {
        $set: {
          status: "failed",
          finishedAt: new Date(),
          lastHeartbeatAt: new Date(),
          lastError: error?.message || "Order recovery failed",
        },
        $inc: { retryCount: 1 },
      }
    );
    throw error;
  }
}
