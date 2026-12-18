import { authAdmin } from "@/utils/auth-server";
import {
  NextResponse,
} from "next/server";

import connectToDB from "@/configs/db";

import HesabfaSyncJob from "@/models/HesabfaSyncJob";

import {
  buildHesabfaCatalogSnapshot,
} from "@/lib/hesabfa/sync/catalog-snapshot";


export const runtime =
  "nodejs";

export const dynamic =
  "force-dynamic";


/*
|--------------------------------------------------------------------------
| POST
|--------------------------------------------------------------------------
|
| Create Catalog Sync Job
| +
| Prepare Snapshot
|
*/

export async function POST(
  request
) {
  const hesabfaAdmin = await authAdmin();
  if (!hesabfaAdmin) return NextResponse.json({ success: false, message: "دسترسی غیرمجاز است" }, { status: 401 });
  let job = null;

  try {
    await connectToDB();


    /*
    |--------------------------------------------------------------------------
    | Request Body
    |--------------------------------------------------------------------------
    */

    let body = {};

    try {
      body =
        await request.json();
    } catch {
      body = {};
    }


    const requestedBatchSize =
      Number(
        body?.batchSize || 50
      );

    const batchSize =
      Math.min(
        Math.max(
          Number.isFinite(
            requestedBatchSize
          )
            ? requestedBatchSize
            : 50,
          1
        ),
        500
      );

    const dryRun =
      body?.dryRun === true;


    /*
    |--------------------------------------------------------------------------
    | Prevent Concurrent Catalog Jobs
    |--------------------------------------------------------------------------
    |
    | اگر Catalog Job دیگری فعال باشد Job جدید ایجاد نمی‌کنیم.
    |
    */

    const activeJob =
      await HesabfaSyncJob.findOne({
        type:
          "catalog",

        status: {
          $in: [
            "pending",
            "preparing",
            "ready",
            "running",
            "paused",
          ],
        },
      })
        .sort({
          createdAt: -1,
        })
        .lean();


    if (activeJob) {
      return NextResponse.json(
        {
          success: false,

          code:
            "ACTIVE_CATALOG_JOB_EXISTS",

          message:
            "یک Catalog Sync Job فعال وجود دارد.",

          job: {
            id:
              String(
                activeJob._id
              ),

            status:
              activeJob.status,

            dryRun:
              activeJob.dryRun,

            progress:
              activeJob.progress,

            stats:
              activeJob.stats,

            createdAt:
              activeJob.createdAt,
          },
        },
        {
          status: 409,
        }
      );
    }


    /*
    |--------------------------------------------------------------------------
    | Create Job
    |--------------------------------------------------------------------------
    */

    job =
      await HesabfaSyncJob.create({
        type:
          "catalog",

        status:
          "pending",

        dryRun,

        triggeredBy:
          "manual",

        progress: {
          offset:
            0,

          nextOffset:
            0,

          batchSize,

          currentBatch:
            0,

          totalBatches:
            0,

          percentage:
            0,

          lastSourceProductId:
            "",
        },

        stats: {
          total:
            0,

          processed:
            0,

          created:
            0,

          updated:
            0,

          unchanged:
            0,

          skipped:
            0,

          failed:
            0,
        },

        metadata: {
          source:
            "admin",

          snapshotVersion:
            1,
        },
      });


    /*
    |--------------------------------------------------------------------------
    | Build Snapshot
    |--------------------------------------------------------------------------
    */

    const snapshot =
      await buildHesabfaCatalogSnapshot({
        jobId:
          job._id,
      });


    /*
    |--------------------------------------------------------------------------
    | Reload Job
    |--------------------------------------------------------------------------
    */

    const finalJob =
      await HesabfaSyncJob.findById(
        job._id
      ).lean();


    return NextResponse.json({
      success: true,

      message:
        "Hesabfa catalog snapshot prepared",

      snapshot,

      job: {
        id:
          String(
            finalJob._id
          ),

        type:
          finalJob.type,

        status:
          finalJob.status,

        dryRun:
          finalJob.dryRun,

        progress:
          finalJob.progress,

        stats:
          finalJob.stats,

        createdAt:
          finalJob.createdAt,

        startedAt:
          finalJob.startedAt,
      },
    });

  } catch (error) {
    console.error(
      "[HESABFA_START_JOB_ERROR]",
      error
    );


    return NextResponse.json(
      {
        success: false,

        jobId:
          job?._id
            ? String(job._id)
            : null,

        error: {
          name:
            error?.name ||
            "UnknownError",

          code:
            error?.code ||
            null,

          message:
            error?.message ||
            "Failed to start Hesabfa catalog sync job",
        },
      },
      {
        status: 500,
      }
    );
  }
}