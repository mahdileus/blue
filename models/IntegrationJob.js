import mongoose from "mongoose";

const integrationJobSchema = new mongoose.Schema(
  {
    provider: {
      type: String,
      enum: ["hesabfa"],
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: [
        "product_sync",
        "category_sync",
        "stock_sync",
        "order_send",
        "payment_sync",
      ],
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ["queued", "running", "success", "failed", "partial"],
      default: "queued",
      index: true,
    },
    startedAt: Date,
    finishedAt: Date,
    lockExpiresAt: {
      type: Date,
      index: true,
    },
    triggeredBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    summary: {
      total: { type: Number, default: 0 },
      created: { type: Number, default: 0 },
      updated: { type: Number, default: 0 },
      skipped: { type: Number, default: 0 },
      failed: { type: Number, default: 0 },
    },
    context: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    errors: [
      {
        message: String,
        code: String,
        itemCode: String,
        itemId: String,
        details: mongoose.Schema.Types.Mixed,
      },
    ],
    checkpoints: {
      skip: { type: Number, default: 0 },
      take: { type: Number, default: 0 },
      lastRemoteId: { type: String, default: null },
    },
  },
  {
    timestamps: true,
  }
);

integrationJobSchema.index(
  { provider: 1, type: 1, status: 1 },
  { partialFilterExpression: { status: "running" } }
);

const IntegrationJob =
  mongoose.models.IntegrationJob ||
  mongoose.model("IntegrationJob", integrationJobSchema);

export default IntegrationJob;
