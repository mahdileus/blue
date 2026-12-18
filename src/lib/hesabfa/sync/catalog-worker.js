import connectToDB from "@/configs/db";

import HesabfaSyncJob from "@/models/HesabfaSyncJob";

import {
    runHesabfaCatalogBatch,
} from "./catalog-runner";


const DEFAULT_MAX_BATCHES_PER_RUN = 100;

const MAX_BATCHES_PER_RUN = 500;

const BATCH_DELAY_MS = 250;


/*
|--------------------------------------------------------------------------
| Helpers
|--------------------------------------------------------------------------
*/

function sleep(ms) {
    return new Promise(
        (resolve) =>
            setTimeout(resolve, ms)
    );
}


function normalizeMaxBatches(value) {
    const number =
        Number(value) ||
        DEFAULT_MAX_BATCHES_PER_RUN;

    return Math.min(
        Math.max(
            Math.floor(number),
            1
        ),
        MAX_BATCHES_PER_RUN
    );
}


/*
|--------------------------------------------------------------------------
| Get Job State
|--------------------------------------------------------------------------
*/

async function getJobState(jobId) {
    return await HesabfaSyncJob
        .findById(jobId)
        .select(
            [
                "type",
                "status",
                "dryRun",
                "progress",
                "stats",
                "lastError",
                "lastHeartbeatAt",
                "finishedAt",
                "lock",
            ].join(" ")
        )
        .lean()
        .exec();
}


/*
|--------------------------------------------------------------------------
| Run Catalog Worker
|--------------------------------------------------------------------------
|
| این Worker:
|
| 1. Job را از MongoDB می‌خواند
| 2. یک Batch اجرا می‌کند
| 3. دوباره Job را می‌خواند
| 4. اگر هنوز قابل اجرا بود Batch بعدی را اجرا می‌کند
| 5. Pause / Cancel / Complete را محترم می‌شمارد
|
| MongoDB منبع اصلی State است.
|
*/

export async function runHesabfaCatalogWorker({
    jobId,
    maxBatches =
        DEFAULT_MAX_BATCHES_PER_RUN,
} = {}) {
    if (!jobId) {
        throw new Error(
            "jobId is required"
        );
    }


    await connectToDB();


    const normalizedMaxBatches =
        normalizeMaxBatches(
            maxBatches
        );


    let executedBatches = 0;

    let lastBatchResult =
        null;


    /*
    |--------------------------------------------------------------------------
    | Initial Validation
    |--------------------------------------------------------------------------
    */

    let job =
        await getJobState(
            jobId
        );


    if (!job) {
        return {
            success: false,

            code:
                "JOB_NOT_FOUND",

            message:
                "Sync job not found",
        };
    }


    if (
        job.type !==
        "catalog"
    ) {
        return {
            success: false,

            code:
                "INVALID_JOB_TYPE",

            message:
                `Expected catalog job, received "${job.type}"`,
        };
    }


    /*
    |--------------------------------------------------------------------------
    | Main Worker Loop
    |--------------------------------------------------------------------------
    */

    while (
        executedBatches <
        normalizedMaxBatches
    ) {
        /*
        |--------------------------------------------------------------------------
        | Refresh State Before Every Batch
        |--------------------------------------------------------------------------
        */

        job =
            await getJobState(
                jobId
            );


        if (!job) {
            return {
                success: false,

                code:
                    "JOB_NOT_FOUND",

                executedBatches,

                lastBatchResult,
            };
        }


        /*
        |--------------------------------------------------------------------------
        | Finished
        |--------------------------------------------------------------------------
        */

        if (
            [
                "completed",
                "completed_with_errors",
                "failed",
                "cancelled",
            ].includes(
                job.status
            )
        ) {
            return {
                success: true,

                stoppedReason:
                    job.status,

                executedBatches,

                job,

                lastBatchResult,
            };
        }


        /*
        |--------------------------------------------------------------------------
        | Paused
        |--------------------------------------------------------------------------
        */

        if (
            job.status ===
            "paused"
        ) {
            return {
                success: true,

                stoppedReason:
                    "paused",

                executedBatches,

                job,

                lastBatchResult,
            };
        }


        /*
        |--------------------------------------------------------------------------
        | Runnable State
        |--------------------------------------------------------------------------
        */

        if (
            ![
                "ready",
                "running",
            ].includes(
                job.status
            )
        ) {
            return {
                success: false,

                code:
                    "JOB_NOT_RUNNABLE",

                message:
                    `Job status "${job.status}" is not runnable`,

                executedBatches,

                job,

                lastBatchResult,
            };
        }


        /*
        |--------------------------------------------------------------------------
        | Run Exactly One Batch
        |--------------------------------------------------------------------------
        */

        const batchResult =
            await runHesabfaCatalogBatch({
                jobId,
            });


        lastBatchResult =
            batchResult;


        /*
        |--------------------------------------------------------------------------
        | Lock Conflict
        |--------------------------------------------------------------------------
        |
        | اگر Worker دیگری Job را گرفته باشد،
        | این Worker دیگر دخالت نمی‌کند.
        |
        */

        if (
            batchResult?.success ===
                false &&
            batchResult?.code ===
                "JOB_LOCKED_OR_NOT_RUNNABLE"
        ) {
            return {
                success: true,

                stoppedReason:
                    "another_worker_or_state_change",

                executedBatches,

                lastBatchResult,
            };
        }


        if (
            batchResult?.success ===
            false
        ) {
            return {
                success: false,

                code:
                    batchResult?.code ||
                    "BATCH_FAILED",

                message:
                    batchResult?.message ||
                    "Catalog batch failed",

                executedBatches,

                lastBatchResult,
            };
        }


        /*
        |--------------------------------------------------------------------------
        | آیا واقعاً Batch اجرا شد؟
        |--------------------------------------------------------------------------
        */

        if (
            Number(
                batchResult.claimed ||
                0
            ) > 0
        ) {
            executedBatches++;
        }


        /*
        |--------------------------------------------------------------------------
        | Batch Job را تمام کرد
        |--------------------------------------------------------------------------
        */

        if (
            batchResult
                ?.completion
                ?.completed ===
            true
        ) {
            job =
                await getJobState(
                    jobId
                );


            return {
                success: true,

                stoppedReason:
                    job?.status ||
                    "completed",

                executedBatches,

                job,

                lastBatchResult,
            };
        }


        /*
        |--------------------------------------------------------------------------
        | هیچ Itemی Claim نشد
        |--------------------------------------------------------------------------
        |
        | از Loop بی‌نهایت جلوگیری می‌کند.
        |
        */

        if (
            Number(
                batchResult.claimed ||
                0
            ) === 0
        ) {
            job =
                await getJobState(
                    jobId
                );


            return {
                success: true,

                stoppedReason:
                    "no_claimable_items",

                executedBatches,

                job,

                lastBatchResult,
            };
        }


        /*
        |--------------------------------------------------------------------------
        | State Check After Batch
        |--------------------------------------------------------------------------
        */

        job =
            await getJobState(
                jobId
            );


        if (
            !job
        ) {
            return {
                success: false,

                code:
                    "JOB_NOT_FOUND",

                executedBatches,

                lastBatchResult,
            };
        }


        if (
            job.status ===
            "paused" ||
            job.status ===
            "cancelled"
        ) {
            return {
                success: true,

                stoppedReason:
                    job.status,

                executedBatches,

                job,

                lastBatchResult,
            };
        }


        if (
            [
                "completed",
                "completed_with_errors",
                "failed",
            ].includes(
                job.status
            )
        ) {
            return {
                success: true,

                stoppedReason:
                    job.status,

                executedBatches,

                job,

                lastBatchResult,
            };
        }


        /*
        |--------------------------------------------------------------------------
        | Small Delay
        |--------------------------------------------------------------------------
        |
        | فشار غیرضروری روی MongoDB/CPU را کم می‌کند.
        |
        */

        await sleep(
            BATCH_DELAY_MS
        );
    }


/*
|--------------------------------------------------------------------------
| Safety Limit Reached
|--------------------------------------------------------------------------
|
| حتماً وضعیت نهایی را مستقیماً و fresh از MongoDB می‌خوانیم.
|
*/

const finalJob =
    await getJobState(
        jobId
    );

return {
    success: true,

    stoppedReason:
        "max_batches_reached",

    executedBatches,

    job:
        finalJob,

    lastBatchResult,
};
}
