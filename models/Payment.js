import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: true,
      index: true,
    },
    hesabfa: {
  paymentId: String,
  invoiceNumber: String,
  syncStatus: {
    type: String,
    enum: ["pending", "success", "failed"],
    default: "pending",
  },
  syncedAt: Date,
  lastPayload: mongoose.Schema.Types.Mixed,
  syncError: { type: String, default: "" },
}
,

    gateway: {
      type: String,
      enum: ["zibal", "sep", "zarinpal"],
      required: true,
      index: true,
    },

    amount: {
      type: Number,
      required: true,
      min: 0,
    },

    currency: {
      type: String,
      default: "IRT",
    },

    status: {
      type: String,
      enum: [
        "pending",
        "initiated",
        "redirected",
        "paid",
        "failed",
        "cancelled",
        "expired",
      ],
      default: "pending",
      index: true,
    },

    authority: {
      type: String,
      index: true,
      sparse: true,
    },

    trackId: {
      type: String,
      index: true,
      sparse: true,
    },

    refId: {
      type: String,
      sparse: true,
    },

    cardPan: {
      type: String,
      default: null,
    },

    failureReason: {
      type: String,
      default: null,
    },

    paidAt: {
      type: Date,
      default: null,
    },

    verifiedAt: {
      type: Date,
      default: null,
    },

    rawRequest: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },

    rawResponse: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },

    rawVerifyResponse: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
  },
  { timestamps: true }
);

paymentSchema.index({ order: 1, gateway: 1 });
paymentSchema.index({ authority: 1, gateway: 1 });
paymentSchema.index({ trackId: 1, gateway: 1 });

const Payment =
  mongoose.models.Payment || mongoose.model("Payment", paymentSchema);

export default Payment;
