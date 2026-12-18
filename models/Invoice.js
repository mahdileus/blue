// models/Invoice.js
import mongoose from "mongoose";

const invoiceSchema = new mongoose.Schema(
  {
    invoiceNumber: {
      type: String,
      unique: true,
      required: true,
    },
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: true,
      unique: true, // هر order یه invoice داره
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    // snapshot کامل برای PDF
    buyerInfo: {
      fullName: String,
      phone: String,
      email: String,
      nationalId: String, // اختیاری
    },
    sellerInfo: {
      name: { type: String, default: "فروشگاه شما" },
      address: String,
      phone: String,
      postalCode: String,
    },
    items: [
      {
        title: String,
        quantity: Number,
        unitPrice: Number,
        discountPercent: Number,
        finalPrice: Number,
      },
    ],
    pricing: {
      subtotal: Number,
      discount: Number,
      shippingCost: Number,
      tax: { type: Number, default: 0 },
      total: Number,
    },
    payment: {
      method: String,
      transactionId: String,
      paidAt: Date,
    },
    issuedAt: {
      type: Date,
      default: Date.now,
    },
    status: {
      type: String,
      enum: ["issued", "cancelled"],
      default: "issued",
    },
    hesabfa: {
  invoiceId: {
    type: String,
    default: "",
    trim: true,
  },
  invoiceNumber: {
    type: String,
    default: "",
    trim: true,
    index: true,
  },

  reference: {
    type: String,
    default: "",
    trim: true,
    index: true,
  },

  sentAt: {
    type: Date,
    default: null,
  },

  syncStatus: {
    type: String,
    enum: ["pending", "sent", "failed"],
    default: "pending",
  },

  syncError: {
    type: String,
    default: "",
    trim: true,
  },
  paymentSyncStatus: {
    type: String,
    enum: ["pending", "success", "failed"],
    default: "pending",
  },
  paymentSyncedAt: {
    type: Date,
    default: null,
  },
},

  },
  {
    timestamps: true,
  }
);

// ساخت شماره فاکتور
invoiceSchema.pre("save", async function (next) {
  if (!this.invoiceNumber) {
    const count = await mongoose.model("Invoice").countDocuments();
    this.invoiceNumber = `INV-${String(count + 1).padStart(6, "0")}`;
  }
  next();
});

invoiceSchema.index({ user: 1 });
invoiceSchema.index({ order: 1 });
invoiceSchema.index({ invoiceNumber: 1 });

const Invoice =
  mongoose.models.Invoice || mongoose.model("Invoice", invoiceSchema);
export default Invoice;
