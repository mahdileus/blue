import mongoose from "mongoose";

import connectToDB from "@/configs/db";
import HesabfaSyncJob from "@/models/HesabfaSyncJob";


const FINISHED_STATUSES = [
    "completed",
    "completed_with_errors",
    "failed",
    "cancelled",
];


function assertValidObjectId(jobId) {
    if (
        !jobId ||
        !mongoose.Types.ObjectId.isValid(jobId)
    ) {
        const error =
            new Error("Invalid jobId");

        error.code =
            "INVALID_JOB_ID";

        throw error;
    }
}


/*
|--------------------------------------------------------------------------
| Get Job
|--------------------------------------------------------------------------
*/

export async function getHesabfaSyncJob(
    jobId
) {
    assertValidObjectId(jobId);

    await connectToDB();

    return HesabfaSyncJob.findById(
        jobId
    ).lean();
}


/*
|--------------------------------------------------------------------------
| Pause
|--------------------------------------------------------------------------
|
| نکته:
| Pause یک Batch در حال اجرا را وسط عملیات قطع نمی‌کند.
| اجازه می‌دهیم Batch جاری سالم تمام شود.
| سپس Batch بعدی اجرا نمی‌شود.
|
*/

export async function pauseHesabfaSyncJob(
    jobId
) {
    assertValidObjectId(jobId);

    await connectToDB();

    const job =
        await HesabfaSyncJob.findOneAndUpdate(
            {
                _id: jobId,

                status: {
                    $in: [
                        "ready",
                        "running",
                    ],
                },
            },

            {
                $set: {
                    status: "paused",
                    lastHeartbeatAt:
                        new Date(),
                },
            },

            {
                new: true,
            }
        )
        .lean();


    if (job) {
        return {
            success: true,
            action: "paused",
            job,
        };
    }


    const existing =
        await HesabfaSyncJob.findById(
            jobId
        )
        .lean();


    if (!existing) {
        return {
            success: false,
            code: "JOB_NOT_FOUND",
            message:
                "Sync job not found",
        };
    }


    if (
        existing.status ===
        "paused"
    ) {
        return {
            success: true,
            action: "already_paused",
            job: existing,
        };
    }


    return {
        success: false,
        code:
            "JOB_CANNOT_BE_PAUSED",

        message:
            `Job with status "${existing.status}" cannot be paused`,

        job: existing,
    };
}


/*
|--------------------------------------------------------------------------
| Resume
|--------------------------------------------------------------------------
*/

export async function resumeHesabfaSyncJob(
    jobId
) {
    assertValidObjectId(jobId);

    await connectToDB();

    /*
    | Resume فقط Job واقعاً paused را
    | دوباره ready می‌کند.
    |
    | خود Resume پردازش را اجرا نمی‌کند.
    | Worker بعداً Job ready را برمی‌دارد.
    */

    const job =
        await HesabfaSyncJob.findOneAndUpdate(
            {
                _id: jobId,
                status: "paused",
            },

            {
                $set: {
                    status: "ready",

                    lastHeartbeatAt:
                        new Date(),

                    lastError: "",

                    "lock.locked":
                        false,

                    "lock.lockedAt":
                        null,

                    "lock.lockedBy":
                        "",

                    "lock.expiresAt":
                        null,
                },
            },

            {
                new: true,
            }
        )
        .lean();


    if (job) {
        return {
            success: true,
            action: "resumed",
            job,
        };
    }


    const existing =
        await HesabfaSyncJob.findById(
            jobId
        )
        .lean();


    if (!existing) {
        return {
            success: false,
            code: "JOB_NOT_FOUND",
            message:
                "Sync job not found",
        };
    }


    if (
        existing.status ===
            "ready" ||
        existing.status ===
            "running"
    ) {
        return {
            success: true,
            action:
                "already_active",

            job:
                existing,
        };
    }


    return {
        success: false,

        code:
            "JOB_CANNOT_BE_RESUMED",

        message:
            `Job with status "${existing.status}" cannot be resumed`,

        job:
            existing,
    };
}


/*
|--------------------------------------------------------------------------
| Cancel
|--------------------------------------------------------------------------
|
| Cancel نیز Batch جاری را وسط save قطع نمی‌کند.
|
| Job به cancelled می‌رود و Batch بعدی دیگر اجرا نمی‌شود.
|
*/

export async function cancelHesabfaSyncJob(
    jobId
) {
    assertValidObjectId(jobId);

    await connectToDB();

    const now =
        new Date();


    const job =
        await HesabfaSyncJob.findOneAndUpdate(
            {
                _id: jobId,

                status: {
                    $in: [
                        "pending",
                        "preparing",
                        "ready",
                        "running",
                        "paused",
                    ],
                },
            },

            {
                $set: {
                    status:
                        "cancelled",

                    finishedAt:
                        now,

                    lastHeartbeatAt:
                        now,
                },
            },

            {
                new: true,
            }
        )
        .lean();


    if (job) {
        return {
            success: true,
            action: "cancelled",
            job,
        };
    }


    const existing =
        await HesabfaSyncJob.findById(
            jobId
        )
        .lean();


    if (!existing) {
        return {
            success: false,
            code: "JOB_NOT_FOUND",
            message:
                "Sync job not found",
        };
    }


    if (
        FINISHED_STATUSES.includes(
            existing.status
        )
    ) {
        return {
            success: true,

            action:
                "already_finished",

            job:
                existing,
        };
    }


    return {
        success: false,

        code:
            "JOB_CANNOT_BE_CANCELLED",

        message:
            `Job with status "${existing.status}" cannot be cancelled`,

        job:
            existing,
    };
}