import crypto from "crypto";
import mongoose from "mongoose";

import connectToDB from "@/configs/db";
import HesabfaSyncJob from "@/models/HesabfaSyncJob";
import { syncHesabfaInventory } from "./inventory-sync";

const ACTIVE = ["pending", "preparing", "ready", "running", "paused"];
const LOCK_TTL_MS = 10 * 60 * 1000;

function assertObjectId(value) {
  if (!mongoose.Types.ObjectId.isValid(value)) {
    const error = new Error("Invalid jobId");
    error.code = "INVALID_JOB_ID";
    throw error;
  }
}

function percent(processed, total) {
  if (!total) return 0;
  return Math.min(100, Number(((processed / total) * 100).toFixed(2)));
}

export async function createHesabfaInventoryJob({ dryRun = false, triggeredBy = "manual", adminUserId = null } = {}) {
  await connectToDB();

  const active = await HesabfaSyncJob.findOne({ type: "inventory", status: { $in: ACTIVE } })
    .sort({ createdAt: -1 })
    .lean();

  if (active) {
    return { success: false, code: "ACTIVE_INVENTORY_JOB_EXISTS", job: active };
  }

  const job = await HesabfaSyncJob.create({
    type: "inventory",
    status: "ready",
    dryRun,
    triggeredBy,
    progress: { offset: 0, nextOffset: 0, batchSize: 25, currentBatch: 0, totalBatches: 0, percentage: 0 },
    stats: { total: 0, processed: 0, created: 0, updated: 0, unchanged: 0, skipped: 0, failed: 0 },
    metadata: {
      source: triggeredBy === "cron" ? "cron" : "admin",
      adminUserId: adminUserId ? String(adminUserId) : null,
      inventory: {},
    },
  });

  return { success: true, job: job.toObject() };
}

export async function runHesabfaInventoryJob({ jobId }) {
  assertObjectId(jobId);
  await connectToDB();

  const workerId = `inventory-${process.pid}-${crypto.randomUUID().slice(0, 8)}`;
  const now = new Date();
  const expiresAt = new Date(now.getTime() + LOCK_TTL_MS);

  const job = await HesabfaSyncJob.findOneAndUpdate(
    {
      _id: jobId,
      type: "inventory",
      status: { $in: ["ready", "running"] },
      $or: [
        { "lock.locked": false },
        { "lock.locked": { $exists: false } },
        { "lock.expiresAt": { $lt: now } },
      ],
    },
    {
      $set: {
        status: "running",
        startedAt: now,
        finishedAt: null,
        lastHeartbeatAt: now,
        lastError: "",
        "lock.locked": true,
        "lock.lockedAt": now,
        "lock.lockedBy": workerId,
        "lock.expiresAt": expiresAt,
      },
    },
    { new: true }
  );

  if (!job) {
    const existing = await HesabfaSyncJob.findById(jobId).lean();
    return {
      success: false,
      code: existing ? "JOB_LOCKED_OR_NOT_RUNNABLE" : "JOB_NOT_FOUND",
      job: existing || null,
    };
  }

  const updateProgress = async (report) => {
    const heartbeat = new Date();
    const total = Number(report.products || 0);
    const processed = Number(report.stats?.processed || 0);

    await HesabfaSyncJob.updateOne(
      { _id: jobId, "lock.lockedBy": workerId },
      {
        $set: {
          lastHeartbeatAt: heartbeat,
          "lock.expiresAt": new Date(heartbeat.getTime() + LOCK_TTL_MS),
          "progress.offset": processed,
          "progress.nextOffset": processed,
          "progress.currentBatch": Math.ceil(processed / 25),
          "progress.totalBatches": total ? Math.ceil(total / 25) : 0,
          "progress.percentage": percent(processed, total),
          "stats.total": total,
          "stats.processed": processed,
          "stats.updated": report.stats?.updated || 0,
          "stats.unchanged": report.stats?.unchanged || 0,
          "stats.skipped": report.stats?.unmatched || 0,
          "stats.failed": report.stats?.failed || 0,
          "metadata.inventory": {
            sourceItems: report.sourceItems || 0,
            sourceQuantities: report.sourceQuantities || 0,
            matched: report.stats?.matched || 0,
            unmatched: report.stats?.unmatched || 0,
            simpleUpdated: report.stats?.simpleUpdated || 0,
            variableUpdated: report.stats?.variableUpdated || 0,
            priceChanges: report.stats?.priceChanges || 0,
            stockChanges: report.stats?.stockChanges || 0,
            matchedVariants: report.stats?.matchedVariants || 0,
            unmatchedVariants: report.stats?.unmatchedVariants || 0,
            staleStockZeroed: report.stats?.staleStockZeroed || 0,
          },
        },
      }
    );
  };

  const shouldContinue = async () => {
    const current = await HesabfaSyncJob.findById(jobId).select("status lock.lockedBy").lean();
    return current?.status === "running" && current?.lock?.lockedBy === workerId;
  };

  try {
    const report = await syncHesabfaInventory({
      dryRun: job.dryRun,
      onProgress: updateProgress,
      shouldContinue,
      progressEvery: 25,
    });

    const current = await HesabfaSyncJob.findById(jobId).select("status").lean();
    if (report.stopped || ["paused", "cancelled"].includes(current?.status)) {
      await HesabfaSyncJob.updateOne(
        { _id: jobId, "lock.lockedBy": workerId },
        { $set: { "lock.locked": false, "lock.lockedAt": null, "lock.lockedBy": "", "lock.expiresAt": null } }
      );
      return { success: true, stoppedReason: current?.status || "stopped", report, job: await HesabfaSyncJob.findById(jobId).lean() };
    }

    const finalStatus = report.stats.failed > 0 ? "completed_with_errors" : "completed";
    const finishedAt = new Date();
    await HesabfaSyncJob.updateOne(
      { _id: jobId, "lock.lockedBy": workerId },
      {
        $set: {
          status: finalStatus,
          finishedAt,
          lastHeartbeatAt: finishedAt,
          "progress.offset": report.stats.processed,
          "progress.nextOffset": report.stats.processed,
          "progress.percentage": 100,
          "stats.total": report.products,
          "stats.processed": report.stats.processed,
          "stats.updated": report.stats.updated,
          "stats.unchanged": report.stats.unchanged,
          "stats.skipped": report.stats.unmatched,
          "stats.failed": report.stats.failed,
          errors: report.errors.slice(0, 100),
          lastError: report.errors[0]?.message || "",
          "lock.locked": false,
          "lock.lockedAt": null,
          "lock.lockedBy": "",
          "lock.expiresAt": null,
        },
      }
    );

    return { success: finalStatus === "completed", report, job: await HesabfaSyncJob.findById(jobId).lean() };
  } catch (error) {
    const failedAt = new Date();
    await HesabfaSyncJob.updateOne(
      { _id: jobId },
      {
        $set: {
          status: "failed",
          finishedAt: failedAt,
          lastHeartbeatAt: failedAt,
          lastError: error?.message || "Inventory sync failed",
          "lock.locked": false,
          "lock.lockedAt": null,
          "lock.lockedBy": "",
          "lock.expiresAt": null,
        },
        $inc: { retryCount: 1 },
      }
    );
    throw error;
  }
}

/**
 * Entry point for schedulers/cron.
 * Reuses an interrupted runnable inventory job when its lock is free/expired;
 * otherwise creates a fresh cron job. Paused jobs are intentionally ignored.
 */
export async function runScheduledHesabfaInventory() {
  await connectToDB();

  const now = new Date();

  let job = await HesabfaSyncJob.findOne({
    type: "inventory",
    status: { $in: ["ready", "running"] },
    $or: [
      { "lock.locked": false },
      { "lock.locked": { $exists: false } },
      { "lock.expiresAt": null },
      { "lock.expiresAt": { $lt: now } },
    ],
  })
    .sort({ createdAt: 1 })
    .lean();

  if (!job) {
    const created = await createHesabfaInventoryJob({
      dryRun: false,
      triggeredBy: "cron",
    });

    if (!created.success) {
      // A healthy worker may already be running. Cron should exit cleanly,
      // not start a duplicate sync.
      if (created.code === "ACTIVE_INVENTORY_JOB_EXISTS") {
        return {
          success: true,
          skipped: true,
          code: "INVENTORY_JOB_ALREADY_ACTIVE",
          job: created.job,
        };
      }

      return created;
    }

    job = created.job;
  }

  return runHesabfaInventoryJob({ jobId: String(job._id) });
}
