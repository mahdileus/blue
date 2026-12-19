import connectToDB from "@/configs/db";

import HesabfaSyncJob from "@/models/HesabfaSyncJob";
import HesabfaSyncItem from "@/models/HesabfaSyncItem";

import {
  getAllItems,
  getItemQuantities,
} from "@/lib/hesabfa/index.js";

import {
  groupHesabfaProducts,
} from "../mappers/product-group.mapper";

import {
  createStockIndex,
} from "../mappers/stock.mapper";


/*
|--------------------------------------------------------------------------
| Helpers
|--------------------------------------------------------------------------
*/

function normalizeString(value) {
  return value == null
    ? ""
    : String(value).trim();
}


function normalizeNumber(value) {
  const number = Number(value ?? 0);

  return Number.isFinite(number)
    ? number
    : 0;
}


/*
|--------------------------------------------------------------------------
| Get Codes Used By Group
|--------------------------------------------------------------------------
|
| برای هر Product فقط موجودی Codeهای مربوط به خودش را Snapshot می‌کنیم.
|
*/

function getGroupCodes(group) {
  const codes = new Set();

  const parentCode =
    normalizeString(
      group?.parent?.code
    );

  if (parentCode) {
    codes.add(parentCode);
  }

  if (
    Array.isArray(
      group?.variants
    )
  ) {
    for (
      const variant
      of group.variants
    ) {
      const code =
        normalizeString(
          variant?.code
        );

      if (code) {
        codes.add(code);
      }
    }
  }

  return Array.from(codes);
}


/*
|--------------------------------------------------------------------------
| Build Stock Snapshot
|--------------------------------------------------------------------------
*/

function buildGroupStockSnapshot(
  group,
  stockIndex
) {
  const stocks = {};

  const codes =
    getGroupCodes(group);

  for (const code of codes) {
    const quantity =
      stockIndex.get(code)
        ?.quantity ?? 0;

    stocks[code] =
      Math.max(
        0,
        normalizeNumber(
          quantity
        )
      );
  }

  return stocks;
}


/*
|--------------------------------------------------------------------------
| Reset Job Before Preparing
|--------------------------------------------------------------------------
*/

async function resetJobForPreparation(
  jobId
) {
  const job =
    await HesabfaSyncJob.findById(
      jobId
    );

  if (!job) {
    throw new Error(
      "Hesabfa Sync Job not found"
    );
  }

  /*
  |--------------------------------------------------------------------------
  | Jobهایی که در حال اجرا هستند نباید دوباره Snapshot شوند.
  |--------------------------------------------------------------------------
  */

  if (
    [
      "running",
      "completed",
      "completed_with_errors",
      "cancelled",
    ].includes(job.status)
  ) {
    throw new Error(
      `Cannot prepare snapshot while job status is "${job.status}"`
    );
  }

  job.status =
    "preparing";

  job.startedAt =
    job.startedAt || new Date();

  job.finishedAt =
    null;

  job.lastError =
    "";

  job.lastHeartbeatAt =
    new Date();

  job.progress.offset =
    0;

  job.progress.nextOffset =
    0;

  job.progress.currentBatch =
    0;

  job.progress.totalBatches =
    0;

  job.progress.percentage =
    0;

  job.progress.lastSourceProductId =
    "";

  job.stats.total =
    0;

  job.stats.processed =
    0;

  job.stats.created =
    0;

  job.stats.updated =
    0;

  job.stats.unchanged =
    0;

  job.stats.skipped =
    0;

  job.stats.failed =
    0;

  job.errors = [];

  job.lock = {
    locked: false,
    lockedAt: null,
    lockedBy: "",
    expiresAt: null,
  };

  await job.save();

  return job;
}


/*
|--------------------------------------------------------------------------
| Mark Job Failed
|--------------------------------------------------------------------------
*/

async function markJobFailed(
  jobId,
  error
) {
  try {
    await HesabfaSyncJob.findByIdAndUpdate(
      jobId,
      {
        $set: {
          status: "failed",

          lastError:
            error?.message ||
            "Snapshot preparation failed",

          finishedAt:
            new Date(),

          lastHeartbeatAt:
            new Date(),

          "lock.locked":
            false,

          "lock.lockedAt":
            null,

          "lock.lockedBy":
            "",

          "lock.expiresAt":
            null,
        },
      }
    );
  } catch (updateError) {
    console.error(
      "[HESABFA_SNAPSHOT_MARK_FAILED_ERROR]",
      updateError
    );
  }
}


/*
|--------------------------------------------------------------------------
| Main Snapshot Builder
|--------------------------------------------------------------------------
*/

export async function buildHesabfaCatalogSnapshot({
  jobId,
} = {}) {
  if (!jobId) {
    throw new Error(
      "jobId is required"
    );
  }

  await connectToDB();

  const job =
    await resetJobForPreparation(
      jobId
    );

  try {
    /*
    |--------------------------------------------------------------------------
    | Remove Old Snapshot
    |--------------------------------------------------------------------------
    |
    | اگر Job قبلاً در مرحله preparation خطا کرده باشد و دوباره اجرا شود،
    | Snapshot ناقص قبلی پاک می‌شود.
    |
    */

    await HesabfaSyncItem.deleteMany({
      job: job._id,
    });


    /*
    |--------------------------------------------------------------------------
    | Fetch Products
    |--------------------------------------------------------------------------
    */

    console.log(
      `[HESABFA_SNAPSHOT] job=${job._id} fetching items...`
    );

    const items =
      await getAllItems({
        batchSize: 100,
        delayMs: 350,
      });

    if (!Array.isArray(items)) {
      throw new Error(
        "Invalid items response from Hesabfa"
      );
    }

    console.log(
      `[HESABFA_SNAPSHOT] raw items=${items.length}`
    );


    /*
    |--------------------------------------------------------------------------
    | Fetch Quantities
    |--------------------------------------------------------------------------
    */

    console.log(
      `[HESABFA_SNAPSHOT] job=${job._id} fetching quantities...`
    );

    const quantities =
      await getItemQuantities([]);

    const stockList =
      Array.isArray(quantities)
        ? quantities
        : quantities?.List || [];

    console.log(
      `[HESABFA_SNAPSHOT] quantities=${stockList.length}`
    );


    /*
    |--------------------------------------------------------------------------
    | Build Indexes
    |--------------------------------------------------------------------------
    */

    const stockIndex =
      createStockIndex(
        stockList
      );

    const groups =
      groupHesabfaProducts(
        items
      );

    console.log(
      `[HESABFA_SNAPSHOT] groups=${groups.length}`
    );


    /*
    |--------------------------------------------------------------------------
    | Safety
    |--------------------------------------------------------------------------
    */

    if (
      items.length > 0 &&
      groups.length === 0
    ) {
      throw new Error(
        "Hesabfa returned items but product grouping returned zero groups"
      );
    }


    /*
    |--------------------------------------------------------------------------
    | Build Snapshot Documents
    |--------------------------------------------------------------------------
    */

    const documents =
      groups.map(
        (group, sequence) => {
          const parent =
            group?.parent || null;

          return {
            job:
              job._id,

            sequence,

            sourceProductId:
              normalizeString(
                group?.sourceProductId
              ),

            parentItemId:
              parent?.itemId ??
              null,

            parentCode:
              normalizeString(
                parent?.code
              ),

            productType:
              group?.type ===
              "variable"
                ? "variable"
                : "simple",

            groupData:
              group,

            stocks:
              buildGroupStockSnapshot(
                group,
                stockIndex
              ),

            status:
              "pending",

            attempts:
              0,

            maxAttempts:
              job.maxRetries > 0
                ? job.maxRetries
                : 3,

            result:
              null,

            error: {
              code: "",
              message: "",
              stack: "",
              at: null,
            },

            processingStartedAt:
              null,

            processedAt:
              null,

            workerId:
              "",
          };
        }
      );


    /*
    |--------------------------------------------------------------------------
    | Insert Snapshot
    |--------------------------------------------------------------------------
    |
    | یک insertMany عظیم هم برای 3391 رکورد قابل انجام است،
    | ولی برای معماری مطمئن‌تر chunk می‌کنیم.
    |
    */

    const INSERT_CHUNK_SIZE =
      500;

    let inserted =
      0;

    for (
      let index = 0;
      index < documents.length;
      index += INSERT_CHUNK_SIZE
    ) {
      const chunk =
        documents.slice(
          index,
          index +
          INSERT_CHUNK_SIZE
        );

      if (
        chunk.length === 0
      ) {
        continue;
      }

      const result =
        await HesabfaSyncItem.insertMany(
          chunk,
          {
            ordered: true,
          }
        );

      inserted +=
        result.length;

      /*
      |--------------------------------------------------------------------------
      | Heartbeat while preparing
      |--------------------------------------------------------------------------
      */

      await HesabfaSyncJob.findByIdAndUpdate(
        job._id,
        {
          $set: {
            lastHeartbeatAt:
              new Date(),
          },
        }
      );

      console.log(
        `[HESABFA_SNAPSHOT] inserted=${inserted}/${documents.length}`
      );
    }


    /*
    |--------------------------------------------------------------------------
    | Integrity Check
    |--------------------------------------------------------------------------
    */

    const snapshotCount =
      await HesabfaSyncItem.countDocuments({
        job: job._id,
      });

    if (
      snapshotCount !==
      groups.length
    ) {
      throw new Error(
        `Snapshot integrity check failed. expected=${groups.length}, actual=${snapshotCount}`
      );
    }


    /*
    |--------------------------------------------------------------------------
    | Calculate Batches
    |--------------------------------------------------------------------------
    */

    const batchSize =
      Math.min(
        Math.max(
          Number(
            job.progress
              ?.batchSize
          ) || 50,
          1
        ),
        500
      );

    const totalBatches =
      snapshotCount > 0
        ? Math.ceil(
            snapshotCount /
            batchSize
          )
        : 0;


    /*
    |--------------------------------------------------------------------------
    | Mark Ready
    |--------------------------------------------------------------------------
    */

    const readyJob =
      await HesabfaSyncJob.findByIdAndUpdate(
        job._id,
        {
          $set: {
            status:
              "ready",

            lastHeartbeatAt:
              new Date(),

            lastError:
              "",

            "stats.total":
              snapshotCount,

            "stats.processed":
              0,

            "stats.created":
              0,

            "stats.updated":
              0,

            "stats.unchanged":
              0,

            "stats.skipped":
              0,

            "stats.failed":
              0,

            "progress.offset":
              0,

            "progress.nextOffset":
              0,

            "progress.currentBatch":
              0,

            "progress.totalBatches":
              totalBatches,

            "progress.percentage":
              0,

            "progress.lastSourceProductId":
              "",
          },
        },
        {
          new: true,
        }
      );


    /*
    |--------------------------------------------------------------------------
    | Result
    |--------------------------------------------------------------------------
    */

    return {
      success: true,

      jobId:
        String(job._id),

      status:
        readyJob.status,

      rawItems:
        items.length,

      quantities:
        stockList.length,

      groups:
        groups.length,

      snapshotItems:
        snapshotCount,

      batchSize,

      totalBatches,

      nextStep:
        "run",
    };

  } catch (error) {
    console.error(
      "[HESABFA_SNAPSHOT_ERROR]",
      error
    );

    /*
    |--------------------------------------------------------------------------
    | Snapshot ناقص را نگه نمی‌داریم.
    |--------------------------------------------------------------------------
    */

    try {
      await HesabfaSyncItem.deleteMany({
        job: job._id,
      });
    } catch (
      cleanupError
    ) {
      console.error(
        "[HESABFA_SNAPSHOT_CLEANUP_ERROR]",
        cleanupError
      );
    }

    await markJobFailed(
      job._id,
      error
    );

    throw error;
  }
}