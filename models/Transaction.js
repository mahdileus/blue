// models/Transaction.js
import mongoose from "mongoose";

const transactionSchema = new mongoose.Schema(
  {
    // ─── ارتباطات ───
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    // ─── اطلاعات مالی ───
    amount: {
      type: Number,
      required: true,
      min: 1000, // حداقل ۱۰۰۰ تومان (محدودیت زرین‌پال)
    },

    // ─── اطلاعات درگاه ───
    gateway: {
      type: String,
      enum: ["zibal", "sep", "zarinpal", "idpay", "nextpay", "manual"],
      default: "zibal",
    },
    authority: {
      type: String,
      index: true,
      sparse: true, // چون ممکنه null باشه
    },
    refId: {
      type: String,
      sparse: true,
    },
    cardPan: {
      type: String, // شماره کارت ماسک‌شده (مثلاً 6037-****-****-1234)
    },

    // ─── وضعیت ───
    status: {
      type: String,
      enum: ["pending", "success", "failed", "cancelled"],
      default: "pending",
      index: true,
    },

    // ─── پاسخ خام درگاه ───
    gatewayRequest: {
      type: mongoose.Schema.Types.Mixed, // داده ارسالی به درگاه
    },
    gatewayResponse: {
      type: mongoose.Schema.Types.Mixed, // پاسخ درگاه (برای دیباگ)
    },

    // ─── توضیحات ───
    description: {
      type: String,
      maxlength: 500,
    },

    // ─── زمان تأیید ───
    verifiedAt: {
      type: Date,
    },
  },
  {
    timestamps: true, // createdAt + updatedAt
  }
);

// ─── ایندکس ترکیبی ───
// برای جلوگیری از تراکنش تکراری pending روی یک سفارش
transactionSchema.index(
  { order: 1, status: 1 },
  {
    unique: true,
    partialFilterExpression: { status: "pending" },
  }
);

// ─── ایندکس زمانی ───
// برای گزارش‌گیری بر اساس تاریخ
transactionSchema.index({ createdAt: -1 });

export default mongoose.models.Transaction ||
  mongoose.model("Transaction", transactionSchema);
