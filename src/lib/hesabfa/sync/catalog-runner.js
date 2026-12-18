import crypto from "crypto";

import connectToDB from "@/configs/db";
import {
    classifySyncError,
    classifySyncResult,
} from "./error-policy";

import HesabfaSyncJob from "@/models/HesabfaSyncJob";
import HesabfaSyncItem from "@/models/HesabfaSyncItem";

import {
    syncHesabfaProductGroup,
} from "./sync-products";


/*
|--------------------------------------------------------------------------
| Constants
|--------------------------------------------------------------------------
*/

const DEFAULT_BATCH_SIZE = 50;

const MAX_BATCH_SIZE = 500;

/*
| اگر Worker وسط کار Crash کرد،
| processingهای قدیمی بعد از این مدت قابل بازیابی هستند.
*/
const PROCESSING_TIMEOUT_MS =
    10 * 60 * 1000;

/*
| Lock خود Job
*/
const LOCK_TTL_MS =
    5 * 60 * 1000;


/*
|--------------------------------------------------------------------------
| Helpers
|--------------------------------------------------------------------------
*/

function createWorkerId() {
    return `catalog-${process.pid}-${crypto
        .randomUUID()
        .slice(0, 8)}`;
}


function normalizeBatchSize(value) {
    const number =
        Number(value) ||
        DEFAULT_BATCH_SIZE;

    return Math.min(
        Math.max(
            Math.floor(number),
            1
        ),
        MAX_BATCH_SIZE
    );
}


function calculatePercentage(
    processed,
    total
) {
    if (!total) {
        return 100;
    }

    return Math.min(
        100,
        Math.max(
            0,
            Number(
                (
                    (processed / total) *
                    100
                ).toFixed(2)
            )
        )
    );
}


/*
|--------------------------------------------------------------------------
| Acquire Job Lock
|--------------------------------------------------------------------------
|
| Atomic operation.
|
| فقط یک Worker اجازه دارد Job را اجرا کند.
|
*/

async function acquireJobLock({
    jobId,
    workerId,
}) {
    const now =
        new Date();

    const expiresAt =
        new Date(
            now.getTime() +
            LOCK_TTL_MS
        );

    const job =
        await HesabfaSyncJob.findOneAndUpdate(
            {
                _id:
                    jobId,

                type:
                    "catalog",

                status: {
                    $in: [
                        "ready",
                        "running",
                    ],
                },

                $or: [
                    {
                        "lock.locked":
                            false,
                    },
                    {
                        "lock.locked": {
                            $exists: false,
                        },
                    },
                    {
                        "lock.expiresAt": {
                            $lt: now,
                        },
                    },
                    {
                        "lock.lockedBy":
                            workerId,
                    },
                ],
            },

            {
                $set: {
                    status:
                        "running",

                    "lock.locked":
                        true,

                    "lock.lockedAt":
                        now,

                    "lock.lockedBy":
                        workerId,

                    "lock.expiresAt":
                        expiresAt,

                    lastHeartbeatAt:
                        now,

                    finishedAt:
                        null,
                },
            },

            {
                new: true,
            }
        );

    return job;
}


/*
|--------------------------------------------------------------------------
| Extend Lock / Heartbeat
|--------------------------------------------------------------------------
*/

async function heartbeat({
    jobId,
    workerId,
}) {
    const now =
        new Date();

    const expiresAt =
        new Date(
            now.getTime() +
            LOCK_TTL_MS
        );

    const result =
        await HesabfaSyncJob.updateOne(
            {
                _id: jobId,

                status: {
                    $in: [
                        "running",
                        "paused",
                    ],
                },

                "lock.locked":
                    true,

                "lock.lockedBy":
                    workerId,
            },

            {
                $set: {
                    lastHeartbeatAt:
                        now,

                    "lock.expiresAt":
                        expiresAt,
                },
            }
        );


    if (
        result.matchedCount !== 1
    ) {
        const error =
            new Error(
                "Hesabfa sync job was cancelled or lock was lost"
            );

        error.code =
            "JOB_STOPPED_OR_LOCK_LOST";

        throw error;
    }
}


/*
|--------------------------------------------------------------------------
| Release Job Lock
|--------------------------------------------------------------------------
*/

async function releaseJobLock({
    jobId,
    workerId,
}) {
    await HesabfaSyncJob.updateOne(
        {
            _id:
                jobId,

            "lock.lockedBy":
                workerId,
        },

        {
            $set: {
                "lock.locked":
                    false,

                "lock.lockedAt":
                    null,

                "lock.lockedBy":
                    "",

                "lock.expiresAt":
                    null,

                lastHeartbeatAt:
                    new Date(),
            },
        }
    );
}


/*
|--------------------------------------------------------------------------
| Recover Stale Processing Items
|--------------------------------------------------------------------------
|
| اگر اجرای قبلی Crash کرده باشد، Itemهایی که مدت زیادی روی
| processing مانده‌اند دوباره pending می‌شوند.
|
*/

async function recoverStaleItems(
    jobId
) {
    const staleBefore =
        new Date(
            Date.now() -
            PROCESSING_TIMEOUT_MS
        );


    /*
    |--------------------------------------------------------------------------
    | Recover Retryable
    |--------------------------------------------------------------------------
    */

    const recovered =
        await HesabfaSyncItem.updateMany(
            {
                job:
                    jobId,

                status:
                    "processing",

                processingStartedAt: {
                    $lt:
                        staleBefore,
                },

                $expr: {
                    $lt: [
                        "$attempts",
                        "$maxAttempts",
                    ],
                },
            },

            {
                $set: {
                    status:
                        "pending",

                    workerId:
                        "",

                    processingStartedAt:
                        null,
                },
            }
        );


    /*
    |--------------------------------------------------------------------------
    | Exhausted
    |--------------------------------------------------------------------------
    */

    const exhausted =
        await HesabfaSyncItem.updateMany(
            {
                job:
                    jobId,

                status:
                    "processing",

                processingStartedAt: {
                    $lt:
                        staleBefore,
                },

                $expr: {
                    $gte: [
                        "$attempts",
                        "$maxAttempts",
                    ],
                },
            },

            {
                $set: {
                    status:
                        "failed",

                    processedAt:
                        new Date(),

                    workerId:
                        "",

                    processingStartedAt:
                        null,

                    error: {
                        code:
                            "PROCESSING_TIMEOUT",

                        message:
                            "Item processing timed out and maximum attempts were reached",

                        stack:
                            "",

                        at:
                            new Date(),
                    },
                },
            }
        );


    return {
        recovered:
            recovered.modifiedCount ||
            0,

        exhausted:
            exhausted.modifiedCount ||
            0,
    };
}


/*
|--------------------------------------------------------------------------
| Claim Batch
|--------------------------------------------------------------------------
|
| Claim کردن هر Item با findOneAndUpdate انجام می‌شود.
|
| در نتیجه اگر بعداً چند Worker داشته باشیم، یک Item توسط دو Worker
| همزمان پردازش نمی‌شود.
|
*/

async function claimBatch({
    jobId,
    workerId,
    batchSize,
}) {
    const items = [];

    for (
        let index = 0;
        index < batchSize;
        index++
    ) {
        const now =
            new Date();

        const item =
            await HesabfaSyncItem.findOneAndUpdate(
                {
                    job:
                        jobId,

                    status:
                        "pending",

                    $expr: {
                        $lt: [
                            "$attempts",
                            "$maxAttempts",
                        ],
                    },
                },

                {
                    $set: {
                        status:
                            "processing",

                        workerId,

                        processingStartedAt:
                            now,

                        error: {
                            code: "",
                            message: "",
                            stack: "",
                            at: null,
                        },
                    },

                    $inc: {
                        attempts:
                            1,
                    },
                },

                {
                    new: true,

                    sort: {
                        sequence:
                            1,
                    },
                }
            )
                .lean();

        if (!item) {
            break;
        }

        items.push(
            item
        );
    }

    return items;
}


/*
|--------------------------------------------------------------------------
| Process One Snapshot Item
|--------------------------------------------------------------------------
*/

async function processSnapshotItem({
    snapshotItem,
    dryRun,
    workerId,
}) {
    try {
        const result =
            await syncHesabfaProductGroup({
                group:
                    snapshotItem.groupData,

                stocks:
                    snapshotItem.stocks,

                dryRun,
            });


        let status;


        switch (
            result?.action
        ) {
            case "create":
            case "created":
                status =
                    "created";
                break;

            case "update":
            case "updated":
                status =
                    "updated";
                break;

            case "unchanged":
                status =
                    "unchanged";
                break;

            case "skipped":
                status =
                    "skipped";
                break;

            case "error":
                status =
                    "failed";
                break;

            default: {
                const error =
                    new Error(
                        `Unknown sync action: ${String(
                            result?.action
                        )}`
                    );

                error.code =
                    "UNKNOWN_SYNC_ACTION";

                throw error;
            }
        }


        /*
        |--------------------------------------------------------------------------
        | Business Error
        |--------------------------------------------------------------------------
        */

        if (
            status === "failed"
        ) {
            const policy =
                classifySyncResult(
                    result
                );


            const attempts =
                Number(
                    snapshotItem.attempts ||
                    0
                );

            const maxAttempts =
                Number(
                    snapshotItem.maxAttempts ||
                    3
                );


            const shouldRetry =
                policy.retryable === true &&
                attempts < maxAttempts;


            const nextStatus =
                shouldRetry
                    ? "pending"
                    : "failed";


            const updateResult =
                await HesabfaSyncItem.updateOne(
                    {
                        _id:
                            snapshotItem._id,

                        status:
                            "processing",

                        workerId,
                    },

                    {
                        $set: {
                            status:
                                nextStatus,

                            result,

                            processedAt:
                                shouldRetry
                                    ? null
                                    : new Date(),

                            workerId:
                                "",

                            processingStartedAt:
                                null,

                            error: {
                                code:
                                    result?.code ||
                                    policy.code ||
                                    "SYNC_FAILED",

                                message:
                                    result?.message ||
                                    "Product sync failed",

                                stack:
                                    "",

                                at:
                                    new Date(),
                            },
                        },
                    }
                );


            if (
                updateResult.matchedCount !==
                1
            ) {
                const error =
                    new Error(
                        "Snapshot item state changed while saving business error result"
                    );

                error.code =
                    "SNAPSHOT_STATE_CONFLICT";

                throw error;
            }


            return {
                status:
                    nextStatus,

                retry:
                    shouldRetry,

                errorType:
                    policy.type,

                result,
            };
        }


        /*
        |--------------------------------------------------------------------------
        | Successful Result
        |--------------------------------------------------------------------------
        |
        | این قسمت در نسخه فعلی فایل تو جا افتاده بود.
        |
        | processing
        |     ↓
        | created / updated / unchanged / skipped
        |
        */

        const updateResult =
            await HesabfaSyncItem.updateOne(
                {
                    _id:
                        snapshotItem._id,

                    status:
                        "processing",

                    workerId,
                },

                {
                    $set: {
                        status,

                        result,

                        processedAt:
                            new Date(),

                        workerId:
                            "",

                        processingStartedAt:
                            null,

                        error: {
                            code: "",
                            message: "",
                            stack: "",
                            at: null,
                        },
                    },
                }
            );


        if (
            updateResult.matchedCount !==
            1
        ) {
            const error =
                new Error(
                    "Snapshot item state changed while saving successful result"
                );

            error.code =
                "SNAPSHOT_STATE_CONFLICT";

            throw error;
        }


        return {
            status,

            retry:
                false,

            errorType:
                null,

            result,
        };

    } catch (error) {
        const policy =
            classifySyncError(
                error
            );


        /*
        |--------------------------------------------------------------------------
        | Control Error
        |--------------------------------------------------------------------------
        */

        if (
            policy.type ===
            "control"
        ) {
            await HesabfaSyncItem.updateOne(
                {
                    _id:
                        snapshotItem._id,

                    status:
                        "processing",

                    workerId,
                },

                {
                    $set: {
                        status:
                            "pending",

                        workerId:
                            "",

                        processingStartedAt:
                            null,
                    },

                    $inc: {
                        attempts:
                            -1,
                    },
                }
            );


            throw error;
        }


        const attempts =
            Number(
                snapshotItem.attempts ||
                0
            );

        const maxAttempts =
            Number(
                snapshotItem.maxAttempts ||
                3
            );


        const shouldRetry =
            policy.retryable === true &&
            attempts < maxAttempts;


        const nextStatus =
            shouldRetry
                ? "pending"
                : "failed";


        await HesabfaSyncItem.updateOne(
            {
                _id:
                    snapshotItem._id,

                status:
                    "processing",

                workerId,
            },

            {
                $set: {
                    status:
                        nextStatus,

                    result:
                        null,

                    processedAt:
                        shouldRetry
                            ? null
                            : new Date(),

                    workerId:
                        "",

                    processingStartedAt:
                        null,

                    error: {
                        code:
                            error?.code ||
                            policy.code ||
                            "PRODUCT_SYNC_EXCEPTION",

                        message:
                            error?.message ||
                            "Product sync exception",

                        stack:
                            error?.stack ||
                            "",

                        at:
                            new Date(),
                    },
                },
            }
        );


        return {
            status:
                nextStatus,

            retry:
                shouldRetry,

            errorType:
                policy.type,

            error: {
                code:
                    error?.code ||
                    policy.code,

                message:
                    error?.message ||
                    "Product sync exception",
            },
        };
    }
}


/*
|--------------------------------------------------------------------------
| Calculate Job Statistics
|--------------------------------------------------------------------------
|
| Snapshot Collection منبع اصلی حقیقت Progress است.
|
*/

async function calculateJobStats(
    jobId
) {
    const rows =
        await HesabfaSyncItem.aggregate([
            {
                $match: {
                    job:
                        jobId,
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


    for (const row of rows) {
        if (
            Object.prototype.hasOwnProperty.call(
                counts,
                row._id
            )
        ) {
            counts[row._id] =
                row.count;
        }
    }


    const total =
        Object.values(
            counts
        ).reduce(
            (sum, value) =>
                sum + value,
            0
        );


    /*
    |--------------------------------------------------------------------------
    | processed
    |--------------------------------------------------------------------------
    |
    | pending و processing هنوز تمام نشده‌اند.
    |
    */

    const processed =
        counts.created +
        counts.updated +
        counts.unchanged +
        counts.skipped +
        counts.failed;


    return {
        total,
        processed,
        ...counts,
    };
}


/*
|--------------------------------------------------------------------------
| Update Job Progress
|--------------------------------------------------------------------------
*/

async function updateJobProgress({
    job,
    workerId,
    lastSourceProductId = "",
}) {
    const stats =
        await calculateJobStats(
            job._id
        );


    const batchSize =
        normalizeBatchSize(
            job.progress?.batchSize
        );


    const currentBatch =
        stats.processed > 0
            ? Math.ceil(
                stats.processed /
                batchSize
            )
            : 0;


    const percentage =
        calculatePercentage(
            stats.processed,
            stats.total
        );


    const nextOffset =
        stats.processed;


    await HesabfaSyncJob.updateOne(
        {
            _id:
                job._id,

            "lock.lockedBy":
                workerId,
        },

        {
            $set: {
                "stats.total":
                    stats.total,

                "stats.processed":
                    stats.processed,

                "stats.created":
                    stats.created,

                "stats.updated":
                    stats.updated,

                "stats.unchanged":
                    stats.unchanged,

                "stats.skipped":
                    stats.skipped,

                "stats.failed":
                    stats.failed,

                "progress.offset":
                    stats.processed,

                "progress.nextOffset":
                    nextOffset,

                "progress.currentBatch":
                    currentBatch,

                "progress.percentage":
                    percentage,

                "progress.lastSourceProductId":
                    lastSourceProductId ||
                    "",

                lastHeartbeatAt:
                    new Date(),
            },
        }
    );


    return stats;
}


/*
|--------------------------------------------------------------------------
| Complete Job If Finished
|--------------------------------------------------------------------------
*/

async function completeJobIfFinished({
    jobId,
    workerId,
}) {
    const stats =
        await calculateJobStats(
            jobId
        );
    const currentJob =
        await HesabfaSyncJob.findById(
            jobId
        )
            .select(
                "status lock"
            )
            .lean();


    if (!currentJob) {
        throw new Error(
            "Sync job not found"
        );
    }


    /*
    |--------------------------------------------------------------------------
    | Pause / Cancel Guard
    |--------------------------------------------------------------------------
    */

    if (
        currentJob.status ===
        "paused" ||
        currentJob.status ===
        "cancelled"
    ) {
        return {
            completed:
                false,

            stopped:
                true,

            status:
                currentJob.status,

            stats,
        };
    }


    /*
    |--------------------------------------------------------------------------
    | هنوز کار داریم
    |--------------------------------------------------------------------------
    */

    if (
        stats.pending > 0 ||
        stats.processing > 0
    ) {
        return {
            completed:
                false,

            stats,
        };
    }


    const finalStatus =
        stats.failed > 0
            ? "completed_with_errors"
            : "completed";


    const percentage =
        calculatePercentage(
            stats.processed,
            stats.total
        );


    await HesabfaSyncJob.updateOne(
        {
            _id:
                jobId,

            status:
                "running",

            "lock.lockedBy":
                workerId,
        },

        {
            $set: {
                status:
                    finalStatus,

                finishedAt:
                    new Date(),

                lastHeartbeatAt:
                    new Date(),

                "stats.total":
                    stats.total,

                "stats.processed":
                    stats.processed,

                "stats.created":
                    stats.created,

                "stats.updated":
                    stats.updated,

                "stats.unchanged":
                    stats.unchanged,

                "stats.skipped":
                    stats.skipped,

                "stats.failed":
                    stats.failed,

                "progress.offset":
                    stats.processed,

                "progress.nextOffset":
                    stats.processed,

                "progress.percentage":
                    percentage,
            },
        }
    );


    return {
        completed:
            true,

        status:
            finalStatus,

        stats,
    };
}
export async function recoverHesabfaCatalogJob({
    jobId,
} = {}) {
    if (!jobId) {
        throw new Error(
            "jobId is required"
        );
    }

    await connectToDB();


    const job =
        await HesabfaSyncJob.findById(
            jobId
        )
            .select(
                "type status lock"
            )
            .lean();


    if (!job) {
        return {
            success: false,
            code: "JOB_NOT_FOUND",
        };
    }


    if (
        job.type !== "catalog"
    ) {
        return {
            success: false,
            code: "INVALID_JOB_TYPE",
        };
    }


    if (
        job.lock?.locked === true
    ) {
        return {
            success: false,
            code: "JOB_LOCKED",
            message:
                "Cannot recover while job is locked",
        };
    }


    const result =
        await HesabfaSyncItem.updateMany(
            {
                job:
                    jobId,

                status:
                    "processing",
            },

            {
                $set: {
                    status:
                        "pending",

                    workerId:
                        "",

                    processingStartedAt:
                        null,
                },

                $inc: {
                    attempts:
                        -1,
                },
            }
        );


    return {
        success: true,

        recovered:
            result.modifiedCount || 0,
    };
}

/*
|--------------------------------------------------------------------------
| Run One Batch
|--------------------------------------------------------------------------
|
| این تابع فقط یک Batch را اجرا می‌کند.
|
| فعلاً عمداً Loop تمام 69 Batch را اینجا نمی‌گذاریم.
| اول یک Batch را کاملاً تست می‌کنیم.
|
*/

export async function runHesabfaCatalogBatch({
    jobId,
} = {}) {
    if (!jobId) {
        throw new Error(
            "jobId is required"
        );
    }


    await connectToDB();


    const workerId =
        createWorkerId();


    /*
    |--------------------------------------------------------------------------
    | Lock
    |--------------------------------------------------------------------------
    */

    const job =
        await acquireJobLock({
            jobId,
            workerId,
        });


    if (!job) {
        return {
            success:
                false,

            code:
                "JOB_LOCKED_OR_NOT_RUNNABLE",

            message:
                "Job is locked or is not ready to run",
        };
    }


    try {
        /*
        |--------------------------------------------------------------------------
        | Recover
        |--------------------------------------------------------------------------
        */

        const recovered =
            await recoverStaleItems(
                job._id
            );


        /*
        |--------------------------------------------------------------------------
        | Heartbeat
        |--------------------------------------------------------------------------
        */

        await heartbeat({
            jobId:
                job._id,

            workerId,
        });


        /*
        |--------------------------------------------------------------------------
        | Claim
        |--------------------------------------------------------------------------
        */

        const batchSize =
            normalizeBatchSize(
                job.progress
                    ?.batchSize
            );


        const items =
            await claimBatch({
                jobId:
                    job._id,

                workerId,

                batchSize,
            });


        /*
        |--------------------------------------------------------------------------
        | No Items
        |--------------------------------------------------------------------------
        */

        if (
            items.length === 0
        ) {
            const completion =
                await completeJobIfFinished({
                    jobId:
                        job._id,

                    workerId,
                });


            return {
                success:
                    true,

                jobId:
                    String(
                        job._id
                    ),

                workerId,

                dryRun:
                    job.dryRun,

                claimed:
                    0,

                recovered,

                ...completion,
            };
        }


        /*
        |--------------------------------------------------------------------------
        | Process Sequentially
        |--------------------------------------------------------------------------
        |
        | عمداً فعلاً sequential.
        |
        | Parallel processing را بعد از تست Production اضافه می‌کنیم.
        |
        */

        const results = [];


        for (
            let index = 0;
            index < items.length;
            index++
        ) {
            const snapshotItem =
                items[index];


            const itemResult =
                await processSnapshotItem({
                    snapshotItem,

                    dryRun:
                        job.dryRun,

                    workerId,
                });


            results.push({
                sequence:
                    snapshotItem.sequence,

                sourceProductId:
                    snapshotItem
                        .sourceProductId,

                ...itemResult,
            });


            /*
            |--------------------------------------------------------------------------
            | Heartbeat
            |--------------------------------------------------------------------------
            |
            | هر 10 محصول Lock تمدید می‌شود.
            |
            */

            if (
                (index + 1) %
                10 ===
                0
            ) {
                await heartbeat({
                    jobId:
                        job._id,

                    workerId,
                });
            }
        }


        /*
        |--------------------------------------------------------------------------
        | Progress
        |--------------------------------------------------------------------------
        */

        const lastItem =
            items[
            items.length - 1
            ];


        const stats =
            await updateJobProgress({
                job,

                workerId,

                lastSourceProductId:
                    lastItem
                        ?.sourceProductId ||
                    "",
            });


        /*
        |--------------------------------------------------------------------------
        | Completion
        |--------------------------------------------------------------------------
        */

        const completion =
            await completeJobIfFinished({
                jobId:
                    job._id,

                workerId,
            });


        return {
            success:
                true,

            jobId:
                String(
                    job._id
                ),

            workerId,

            dryRun:
                job.dryRun,

            recovered,

            claimed:
                items.length,

            batch: {
                firstSequence:
                    items[0]
                        ?.sequence,

                lastSequence:
                    lastItem
                        ?.sequence,
            },

            stats,

            completion,

            results,
        };

    } finally {
        /*
        |--------------------------------------------------------------------------
        | Release Lock
        |--------------------------------------------------------------------------
        */

        await releaseJobLock({
            jobId:
                job._id,

            workerId,
        });
    }
}