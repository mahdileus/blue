import "server-only";

import connectToDB from "@/configs/db";
import HesabfaSyncJob from "@/models/HesabfaSyncJob";
import { buildHesabfaCatalogSnapshot } from "./catalog-snapshot";

const ACTIVE_CATALOG_STATUSES = ["pending", "preparing", "ready", "running", "paused"];

function normalizeBatchSize(value) {
  const number = Number(value || 50);
  return Math.min(Math.max(Number.isFinite(number) ? number : 50, 1), 500);
}

export async function createHesabfaCatalogJob({
  batchSize = 50,
  dryRun = false,
  triggeredBy = "manual",
  adminUserId = null,
} = {}) {
  await connectToDB();

  const activeJob = await HesabfaSyncJob.findOne({
    type: "catalog",
    status: { $in: ACTIVE_CATALOG_STATUSES },
  })
    .sort({ createdAt: -1 })
    .lean();

  if (activeJob) {
    return { success: false, code: "ACTIVE_CATALOG_JOB_EXISTS", job: activeJob };
  }

  const job = await HesabfaSyncJob.create({
    type: "catalog",
    status: "pending",
    dryRun: Boolean(dryRun),
    triggeredBy,
    progress: {
      offset: 0,
      nextOffset: 0,
      batchSize: normalizeBatchSize(batchSize),
      currentBatch: 0,
      totalBatches: 0,
      percentage: 0,
      lastSourceProductId: "",
    },
    stats: {
      total: 0,
      processed: 0,
      created: 0,
      updated: 0,
      unchanged: 0,
      skipped: 0,
      failed: 0,
    },
    metadata: {
      source: triggeredBy === "cron" ? "cron" : "admin",
      adminUserId: adminUserId ? String(adminUserId) : null,
      snapshotVersion: 1,
    },
  });

  try {
    const snapshot = await buildHesabfaCatalogSnapshot({ jobId: job._id });
    const finalJob = await HesabfaSyncJob.findById(job._id).lean();
    return { success: true, snapshot, job: finalJob };
  } catch (error) {
    await HesabfaSyncJob.updateOne(
      { _id: job._id },
      {
        $set: {
          status: "failed",
          finishedAt: new Date(),
          lastError: error?.message || "Catalog snapshot failed",
        },
      }
    );
    throw error;
  }
}
