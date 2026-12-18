import mongoose from "mongoose";

/*
|--------------------------------------------------------------------------
| Error Schema
|--------------------------------------------------------------------------
|
| خطاهای هر آیتم یا Batch در این بخش نگهداری می‌شوند.
|
*/

const syncErrorSchema = new mongoose.Schema(
    {
        sourceProductId: {
            type: String,
            trim: true,
            default: "",
        },

        productId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Product",
            default: null,
        },

        code: {
            type: String,
            trim: true,
            default: "",
        },

        message: {
            type: String,
            trim: true,
            default: "",
        },

        batch: {
            type: Number,
            default: null,
        },

        retryCount: {
            type: Number,
            default: 0,
            min: 0,
        },

        createdAt: {
            type: Date,
            default: Date.now,
        },
    },
    {
        _id: true,
    }
);

/*
|--------------------------------------------------------------------------
| Job Stats Schema
|--------------------------------------------------------------------------
*/

const statsSchema = new mongoose.Schema(
    {
        total: {
            type: Number,
            default: 0,
            min: 0,
        },

        processed: {
            type: Number,
            default: 0,
            min: 0,
        },

        created: {
            type: Number,
            default: 0,
            min: 0,
        },

        updated: {
            type: Number,
            default: 0,
            min: 0,
        },

        unchanged: {
            type: Number,
            default: 0,
            min: 0,
        },

        skipped: {
            type: Number,
            default: 0,
            min: 0,
        },

        failed: {
            type: Number,
            default: 0,
            min: 0,
        },
    },
    {
        _id: false,
    }
);

/*
|--------------------------------------------------------------------------
| Progress Schema
|--------------------------------------------------------------------------
*/

const progressSchema = new mongoose.Schema(
    {
        offset: {
            type: Number,
            default: 0,
            min: 0,
        },

        nextOffset: {
            type: Number,
            default: 0,
            min: 0,
        },

        batchSize: {
            type: Number,
            default: 50,
            min: 1,
            max: 500,
        },

        currentBatch: {
            type: Number,
            default: 0,
            min: 0,
        },

        totalBatches: {
            type: Number,
            default: 0,
            min: 0,
        },

        percentage: {
            type: Number,
            default: 0,
            min: 0,
            max: 100,
        },

        lastSourceProductId: {
            type: String,
            trim: true,
            default: "",
        },
    },
    {
        _id: false,
    }
);

/*
|--------------------------------------------------------------------------
| Lock Schema
|--------------------------------------------------------------------------
|
| برای جلوگیری از اجرای همزمان دو Worker روی یک Job.
|
*/

const lockSchema = new mongoose.Schema(
    {
        locked: {
            type: Boolean,
            default: false,
        },

        lockedAt: {
            type: Date,
            default: null,
        },

        lockedBy: {
            type: String,
            trim: true,
            default: "",
        },

        expiresAt: {
            type: Date,
            default: null,
        },
    },
    {
        _id: false,
    }
);

/*
|--------------------------------------------------------------------------
| Main Sync Job Schema
|--------------------------------------------------------------------------
*/

const hesabfaSyncJobSchema = new mongoose.Schema(
    {
        /*
        |--------------------------------------------------------------------------
        | Job Type
        |--------------------------------------------------------------------------
        */

        type: {
            type: String,

            enum: [
                "catalog",
                "inventory",
                "price",
                "stock",
                "invoice",
                "full",
            ],

            required: true,
            index: true,
        },

        /*
        |--------------------------------------------------------------------------
        | Status
        |--------------------------------------------------------------------------
        */

        status: {
            type: String,

            enum: [
                "pending",

                // در حال دریافت اطلاعات از حسابفا
                "preparing",

                // Snapshot ساخته شده و آماده اجراست
                "ready",

                // Batchها در حال اجرا هستند
                "running",

                "paused",

                // همه پردازش شده‌اند ولی بعضی Itemها خطا داشته‌اند
                "completed_with_errors",

                "completed",

                "failed",

                "cancelled",
            ],

            default: "pending",
            index: true,
        },

        /*
        |--------------------------------------------------------------------------
        | Execution Mode
        |--------------------------------------------------------------------------
        */

        dryRun: {
            type: Boolean,
            default: false,
        },

        /*
        |--------------------------------------------------------------------------
        | Progress
        |--------------------------------------------------------------------------
        */

        progress: {
            type: progressSchema,
            default: () => ({}),
        },

        /*
        |--------------------------------------------------------------------------
        | Statistics
        |--------------------------------------------------------------------------
        */

        stats: {
            type: statsSchema,
            default: () => ({}),
        },

        /*
        |--------------------------------------------------------------------------
        | Retry
        |--------------------------------------------------------------------------
        */

        retryCount: {
            type: Number,
            default: 0,
            min: 0,
        },

        maxRetries: {
            type: Number,
            default: 3,
            min: 0,
            max: 20,
        },

        /*
        |--------------------------------------------------------------------------
        | Errors
        |--------------------------------------------------------------------------
        */

        errors: {
            type: [syncErrorSchema],
            default: [],
        },

        lastError: {
            type: String,
            default: "",
            trim: true,
        },

        /*
        |--------------------------------------------------------------------------
        | Lock
        |--------------------------------------------------------------------------
        */

        lock: {
            type: lockSchema,
            default: () => ({}),
        },

        /*
        |--------------------------------------------------------------------------
        | Timing
        |--------------------------------------------------------------------------
        */

        startedAt: {
            type: Date,
            default: null,
        },

        finishedAt: {
            type: Date,
            default: null,
        },

        lastHeartbeatAt: {
            type: Date,
            default: null,
        },

        /*
        |--------------------------------------------------------------------------
        | Execution Information
        |--------------------------------------------------------------------------
        */

        triggeredBy: {
            type: String,

            enum: [
                "manual",
                "cron",
                "system",
                "webhook",
                "retry",
            ],

            default: "manual",
        },

        /*
        |--------------------------------------------------------------------------
        | Optional metadata
        |--------------------------------------------------------------------------
        |
        | برای اطلاعات اضافه بدون نیاز به تغییر Schema.
        |
        | مثال:
        |
        | {
        |   onlyProductId: "...",
        |   adminUserId: "...",
        |   reason: "...",
        | }
        |
        */

        metadata: {
            type: mongoose.Schema.Types.Mixed,
            default: {},
        },
    },
    {
        timestamps: true,
    }
);

/*
|--------------------------------------------------------------------------
| Virtual: progressPercent
|--------------------------------------------------------------------------
*/

hesabfaSyncJobSchema.virtual("progressPercent").get(function () {
    const total = Number(this.stats?.total || 0);
    const processed = Number(this.stats?.processed || 0);

    if (total <= 0) {
        return 0;
    }

    return Math.min(
        100,
        Math.round((processed / total) * 100)
    );
});

/*
|--------------------------------------------------------------------------
| Virtual: isFinished
|--------------------------------------------------------------------------
*/

hesabfaSyncJobSchema.virtual("isFinished").get(function () {
    return [
        "completed",
        "completed_with_errors",
        "failed",
        "cancelled",
    ].includes(this.status);
});

/*
|--------------------------------------------------------------------------
| Virtual: canResume
|--------------------------------------------------------------------------
*/

hesabfaSyncJobSchema.virtual("canResume").get(function () {
    return [
        "paused",
        "failed",
    ].includes(this.status);
});

/*
|--------------------------------------------------------------------------
| Indexes
|--------------------------------------------------------------------------
*/

hesabfaSyncJobSchema.index({
    status: 1,
    createdAt: -1,
});

hesabfaSyncJobSchema.index({
    type: 1,
    status: 1,
});

hesabfaSyncJobSchema.index({
    createdAt: -1,
});

hesabfaSyncJobSchema.index({
    "lock.expiresAt": 1,
});

hesabfaSyncJobSchema.index({
    lastHeartbeatAt: 1,
});

/*
|--------------------------------------------------------------------------
| JSON / Object Virtuals
|--------------------------------------------------------------------------
*/

hesabfaSyncJobSchema.set("toJSON", {
    virtuals: true,
});

hesabfaSyncJobSchema.set("toObject", {
    virtuals: true,
});

/*
|--------------------------------------------------------------------------
| Model
|--------------------------------------------------------------------------
*/

const HesabfaSyncJob =
    mongoose.models.HesabfaSyncJob ||
    mongoose.model(
        "HesabfaSyncJob",
        hesabfaSyncJobSchema
    );

export default HesabfaSyncJob;