import { authAdmin } from "@/utils/auth-server";
import { NextResponse } from "next/server";

import connectToDB from "@/configs/db";
import HesabfaSyncJob from "@/models/HesabfaSyncJob";

export async function GET() {
  const hesabfaAdmin = await authAdmin();
  if (!hesabfaAdmin) return NextResponse.json({ success: false, message: "دسترسی غیرمجاز است" }, { status: 401 });
  try {
    await connectToDB();

    const job = await HesabfaSyncJob.create({
      type: "catalog",

      status: "pending",

      dryRun: true,

      triggeredBy: "manual",

      progress: {
        offset: 0,
        nextOffset: 0,
        batchSize: 50,
        currentBatch: 0,
        totalBatches: 68,
        percentage: 0,
      },

      stats: {
        total: 3391,
      },

      metadata: {
        test: true,
        description:
          "Hesabfa SyncJob architecture test",
      },
    });

    return NextResponse.json({
      success: true,

      job: {
        id: String(job._id),

        type: job.type,

        status: job.status,

        dryRun: job.dryRun,

        progress: job.progress,

        stats: job.stats,

        progressPercent:
          job.progressPercent,

        canResume:
          job.canResume,

        isFinished:
          job.isFinished,

        createdAt:
          job.createdAt,
      },
    });
  } catch (error) {
    console.error(
      "[HESABFA_JOB_TEST]",
      error
    );

    return NextResponse.json(
      {
        success: false,

        message:
          error?.message ||
          "خطا در تست HesabfaSyncJob",
      },
      {
        status: 500,
      }
    );
  }
}