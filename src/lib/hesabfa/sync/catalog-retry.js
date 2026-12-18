import connectToDB from "@/configs/db";

import HesabfaSyncJob from "@/models/HesabfaSyncJob";
import HesabfaSyncItem from "@/models/HesabfaSyncItem";


/*
|--------------------------------------------------------------------------
| Retry Failed Catalog Items
|--------------------------------------------------------------------------
|
| این تابع:
|
| - فقط failedها را برمی‌گرداند
| - Productهای موفق را دست نمی‌زند
| - attempts را صفر می‌کند
| - خطای قبلی را پاک می‌کند
| - Job را دوباره ready می‌کند
|
*/

export async function retryFailedCatalogItems({
    jobId,
} = {}) {
    if (!jobId) {
        throw new Error(
            "jobId is required"
        );
    }


    await connectToDB();


    /*
    |--------------------------------------------------------------------------
    | Load Job
    |--------------------------------------------------------------------------
    */

    const job =
        await HesabfaSyncJob.findById(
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
                "Only catalog jobs are supported",
        };
    }


    /*
    |--------------------------------------------------------------------------
    | Running Lock Guard
    |--------------------------------------------------------------------------
    */

    if (
        job.lock?.locked ===
        true
    ) {
        return {
            success: false,

            code:
                "JOB_LOCKED",

            message:
                "Job is currently being processed",
        };
    }


    /*
    |--------------------------------------------------------------------------
    | Count Failed
    |--------------------------------------------------------------------------
    */

    const failedCount =
        await HesabfaSyncItem.countDocuments({
            job:
                job._id,

            status:
                "failed",
        });


    if (
        failedCount === 0
    ) {
        return {
            success: true,

            action:
                "nothing_to_retry",

            retried:
                0,

            jobId:
                String(
                    job._id
                ),
        };
    }


    /*
    |--------------------------------------------------------------------------
    | Reset Failed Items
    |--------------------------------------------------------------------------
    */

    const resetResult =
        await HesabfaSyncItem.updateMany(
            {
                job:
                    job._id,

                status:
                    "failed",
            },

            {
                $set: {
                    status:
                        "pending",

                    attempts:
                        0,

                    result:
                        null,

                    processedAt:
                        null,

                    processingStartedAt:
                        null,

                    workerId:
                        "",

                    error: {
                        code: "",
                        message: "",
                        stack: "",
                        at: null,
                    },
                },
            }
        );


    /*
    |--------------------------------------------------------------------------
    | Recalculate Stats
    |--------------------------------------------------------------------------
    */

    const rows =
        await HesabfaSyncItem.aggregate([
            {
                $match: {
                    job:
                        job._id,
                },
            },

            {
                $group: {
                    _id:
                        "$status",

                    count: {
                        $sum: 1,
                    },
                },
            },
        ]);


    const counts = {
        pending: 0,
        processing: 0,
        created: 0,
        updated: 0,
        unchanged: 0,
        skipped: 0,
        failed: 0,
    };


    for (
        const row of rows
    ) {
        if (
            Object.prototype
                .hasOwnProperty
                .call(
                    counts,
                    row._id
                )
        ) {
            counts[row._id] =
                Number(
                    row.count || 0
                );
        }
    }


    const total =
        Object.values(
            counts
        ).reduce(
            (
                sum,
                count
            ) =>
                sum + count,
            0
        );


    const processed =
        counts.created +
        counts.updated +
        counts.unchanged +
        counts.skipped +
        counts.failed;


    const percentage =
        total > 0
            ? Number(
                (
                    (
                        processed /
                        total
                    ) *
                    100
                ).toFixed(2)
            )
            : 0;


    /*
    |--------------------------------------------------------------------------
    | Reset Job For Retry
    |--------------------------------------------------------------------------
    */

    job.status =
        "ready";

    job.finishedAt =
        null;

    job.lastError =
        "";

    job.retryCount =
        Number(
            job.retryCount || 0
        ) + 1;


    job.stats.total =
        total;

    job.stats.processed =
        processed;

    job.stats.created =
        counts.created;

    job.stats.updated =
        counts.updated;

    job.stats.unchanged =
        counts.unchanged;

    job.stats.skipped =
        counts.skipped;

    job.stats.failed =
        counts.failed;


    job.progress.offset =
        processed;

    job.progress.nextOffset =
        processed;

    job.progress.currentBatch =
        processed > 0
            ? Math.ceil(
                processed /
                Number(
                    job.progress
                        ?.batchSize ||
                    50
                )
            )
            : 0;

    job.progress.percentage =
        percentage;


    job.lock.locked =
        false;

    job.lock.lockedAt =
        null;

    job.lock.lockedBy =
        "";

    job.lock.expiresAt =
        null;


    job.lastHeartbeatAt =
        new Date();


    await job.save();


    return {
        success: true,

        action:
            "failed_items_reset",

        jobId:
            String(
                job._id
            ),

        retried:
            resetResult.modifiedCount ||
            0,

        stats: {
            total,
            processed,

            pending:
                counts.pending,

            created:
                counts.created,

            updated:
                counts.updated,

            unchanged:
                counts.unchanged,

            skipped:
                counts.skipped,

            failed:
                counts.failed,
        },

        retryCount:
            job.retryCount,

        status:
            job.status,
    };
}