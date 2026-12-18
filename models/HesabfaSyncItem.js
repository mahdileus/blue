import mongoose from "mongoose";

/*
|--------------------------------------------------------------------------
| Hesabfa Sync Item
|--------------------------------------------------------------------------
|
| Snapshot هر محصول حسابفا برای یک Sync Job.
|
| نکته مهم:
| این Collection داده دائمی محصول سایت نیست.
| فقط staging area برای Sync Engine است.
|
*/

const hesabfaSyncItemSchema = new mongoose.Schema(
  {
    /*
    |--------------------------------------------------------------------------
    | Job
    |--------------------------------------------------------------------------
    */

    job: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "HesabfaSyncJob",
      required: true,
      index: true,
    },

    /*
    |--------------------------------------------------------------------------
    | Sequence
    |--------------------------------------------------------------------------
    |
    | ترتیب ثابت محصول در Snapshot.
    |
    | مثال:
    | 0
    | 1
    | 2
    | ...
    | 3390
    |
    */

    sequence: {
      type: Number,
      required: true,
      min: 0,
    },

    /*
    |--------------------------------------------------------------------------
    | Hesabfa identifiers
    |--------------------------------------------------------------------------
    */

    sourceProductId: {
      type: String,
      trim: true,
      default: "",
      index: true,
    },

    parentItemId: {
      type: Number,
      default: null,
    },

    parentCode: {
      type: String,
      trim: true,
      default: "",
    },

    /*
    |--------------------------------------------------------------------------
    | Product Type
    |--------------------------------------------------------------------------
    */

    productType: {
      type: String,
      enum: ["simple", "variable"],
      required: true,
    },

    /*
    |--------------------------------------------------------------------------
    | Snapshot
    |--------------------------------------------------------------------------
    |
    | خروجی groupHesabfaProducts()
    |
    | اطلاعات Parent و Variantها در همین Snapshot قرار می‌گیرند.
    |
    */

    groupData: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },

    /*
    |--------------------------------------------------------------------------
    | Stock Snapshot
    |--------------------------------------------------------------------------
    |
    | موجودی موردنیاز همین Product.
    |
    | به‌جای اینکه کل Stock حسابفا را در هر سند ذخیره کنیم،
    | فقط Codeهایی که این Product لازم دارد ذخیره می‌شوند.
    |
    | مثال:
    |
    | {
    |   "1001": 5,
    |   "1002": 8,
    |   "1003": 0
    | }
    |
    */

    stocks: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },

    /*
    |--------------------------------------------------------------------------
    | Processing Status
    |--------------------------------------------------------------------------
    */

    status: {
      type: String,

      enum: [
        "pending",
        "processing",
        "created",
        "updated",
        "unchanged",
        "skipped",
        "failed",
      ],

      default: "pending",
      index: true,
    },

    /*
    |--------------------------------------------------------------------------
    | Attempts / Retry
    |--------------------------------------------------------------------------
    */

    attempts: {
      type: Number,
      default: 0,
      min: 0,
    },

    maxAttempts: {
      type: Number,
      default: 3,
      min: 1,
      max: 20,
    },

    /*
    |--------------------------------------------------------------------------
    | Result
    |--------------------------------------------------------------------------
    */

    result: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },

    /*
    |--------------------------------------------------------------------------
    | Error
    |--------------------------------------------------------------------------
    */

    error: {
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

      stack: {
        type: String,
        default: "",
      },

      at: {
        type: Date,
        default: null,
      },
    },

    /*
    |--------------------------------------------------------------------------
    | Timing
    |--------------------------------------------------------------------------
    */

    processingStartedAt: {
      type: Date,
      default: null,
    },

    processedAt: {
      type: Date,
      default: null,
    },

    /*
    |--------------------------------------------------------------------------
    | Worker
    |--------------------------------------------------------------------------
    */

    workerId: {
      type: String,
      trim: true,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);


/*
|--------------------------------------------------------------------------
| Unique Sequence Per Job
|--------------------------------------------------------------------------
|
| یک Job نمی‌تواند sequence تکراری داشته باشد.
|
*/

hesabfaSyncItemSchema.index(
  {
    job: 1,
    sequence: 1,
  },
  {
    unique: true,
  }
);


/*
|--------------------------------------------------------------------------
| Fast Batch Query
|--------------------------------------------------------------------------
*/

hesabfaSyncItemSchema.index({
  job: 1,
  status: 1,
  sequence: 1,
});


/*
|--------------------------------------------------------------------------
| Source Product Lookup
|--------------------------------------------------------------------------
*/

hesabfaSyncItemSchema.index({
  job: 1,
  sourceProductId: 1,
});


/*
|--------------------------------------------------------------------------
| Retry Query
|--------------------------------------------------------------------------
*/

hesabfaSyncItemSchema.index({
  job: 1,
  status: 1,
  attempts: 1,
});


/*
|--------------------------------------------------------------------------
| Processing Recovery
|--------------------------------------------------------------------------
*/

hesabfaSyncItemSchema.index({
  status: 1,
  processingStartedAt: 1,
});


const HesabfaSyncItem =
  mongoose.models.HesabfaSyncItem ||
  mongoose.model(
    "HesabfaSyncItem",
    hesabfaSyncItemSchema
  );

export default HesabfaSyncItem;