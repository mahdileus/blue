import mongoose from "mongoose";
import { randomInt } from "crypto";

const orderItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },

    productSnapshot: {
      title: {
        type: String,
        required: true,
        trim: true,
      },


      slug: {
        type: String,
        required: true,
        trim: true,
      },

      thumbnail: {
        type: String,
        default: "",
      },

      sku: {
        type: String,
        default: "",
        trim: true,
      },
      hesabfa: {
        itemId: {
          type: Number,
          default: null,
        },

        code: {
          type: String,
          default: "",
          trim: true,
        },
      },

    },

    variant: {
      variantId: {
        type: mongoose.Schema.Types.ObjectId,
        default: null,
      },

      name: {
        type: String,
        default: "",
        trim: true,
      },

      sku: {
        type: String,
        default: "",
        trim: true,
      },
      hesabfa: {
        itemId: {
          type: Number,
          default: null,
        },

        code: {
          type: String,
          default: "",
          trim: true,
        },
      },


      image: {
        type: String,
        default: "",
      },
    },

    quantity: {
      type: Number,
      required: true,
      default: 1,
      min: [1, "تعداد نمیتواند کمتر از ۱ باشد"],
    },

    priceType: {
      type: String,
      enum: ["NORMAL", "PARTNER"],
      default: "NORMAL",
      index: true,
    },

    unitPrice: {
      type: Number,
      required: true,
      min: 0,
    },

    discountPercent: {
      type: Number,
      default: 0,
      min: 0,
      max: 99,
    },

    finalUnitPrice: {
      type: Number,
      required: true,
      min: 0,
    },

    totalPrice: {
      type: Number,
      required: true,
      min: 0,
    },

  },
  { _id: false }
);

const shippingAddressSchema = new mongoose.Schema(
  {
    recipientName: {
      type: String,
      required: true,
      trim: true,
    },

    recipientPhone: {
      type: String,
      required: true,
      trim: true,
    },

    province: {
      type: String,
      required: true,
      trim: true,
    },

    city: {
      type: String,
      required: true,
      trim: true,
    },

    address: {
      type: String,
      required: true,
      trim: true,
    },

    postalCode: {
      type: String,
      required: true,
      trim: true,
    },

    plaque: {
      type: String,
      default: "",
      trim: true,
    },

    unit: {
      type: String,
      default: "",
      trim: true,
    },
  },
  { _id: false }
);

const shippingMethodSnapshotSchema = new mongoose.Schema(
  {
    methodId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ShippingMethod",
      default: null,
    },

    methodName: {
      type: String,
      default: "",
      trim: true,
    },

    cost: {
      type: Number,
      default: 0,
      min: 0,
    },

    estimatedDays: {
      type: Number,
      default: null,
      min: 0,
    },

    trackingNumber: {
      type: String,
      default: "",
      trim: true,
    },

    trackingUrl: {
      type: String,
      default: "",
      trim: true,
    },

    shippedAt: {
      type: Date,
      default: null,
    },

    deliveredAt: {
      type: Date,
      default: null,
    },
  },
  { _id: false }
);


const pricingSchema = new mongoose.Schema(
  {
    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },

    itemsDiscount: {
      type: Number,
      default: 0,
      min: 0,
    },

    couponDiscount: {
      type: Number,
      default: 0,
      min: 0,
    },

    shippingCost: {
      type: Number,
      default: 0,
      min: 0,
    },

    tax: {
      type: Number,
      default: 0,
      min: 0,
    },

    totalPrice: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: false }
);

const paymentSchema = new mongoose.Schema(
  {
    method: {
      type: String,
      enum: ["online", "cod", "manual", "wallet", ""],
      default: "",
    },

    gateway: {
      type: String,
      enum: ["zibal", "sep", "zarinpal", "saman", "idpay", "manual", "wallet", ""],
      default: "",
    },

    status: {
      type: String,
      enum: ["unpaid", "pending", "paid", "failed", "refunded", "cancelled"],
      default: "unpaid",
      index: true,
    },

    amount: {
      type: Number,
      default: 0,
      min: 0,
    },

    authority: {
      type: String,
      default: "",
      trim: true,
    },

    trackId: {
      type: String,
      default: "",
      trim: true,
      index: true,
    },

    resNum: {
      type: String,
      default: "",
      trim: true,
      index: true,
    },

    finalizingAt: {
      type: Date,
      default: null,
    },

    refId: {
      type: String,
      default: "",
      trim: true,
      index: true,
    },

    cardPan: {
      type: String,
      default: "",
      trim: true,
    },

    message: {
      type: String,
      default: "",
      trim: true,
    },

    paidAt: {
      type: Date,
      default: null,
    },

    refundedAt: {
      type: Date,
      default: null,
    },

    refundReason: {
      type: String,
      default: "",
      trim: true,
    },
  },
  { _id: false }
);


const couponSnapshotSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      default: "",
      trim: true,
    },

    discountPercent: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },

    discountAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    maxDiscount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      unique: true,
      sparse: true,
      index: true,
      trim: true,
    },
    hesabfa: {
      invoiceId: String,
      invoiceNumber: String,
      reference: String,
      contactCode: String,
      syncStatus: {
        type: String,
        enum: ["pending", "running", "success", "failed"],
        default: "pending",
      },
      paymentSyncStatus: {
        type: String,
        enum: ["pending", "success", "failed"],
        default: "pending",
      },
      syncedAt: Date,
      paymentSyncedAt: Date,
      lastAttemptAt: Date,
      paymentLastAttemptAt: Date,
      syncAttempts: { type: Number, default: 0, min: 0 },
      paymentSyncAttempts: { type: Number, default: 0, min: 0 },
      lockExpiresAt: Date,
      lastError: {
        message: String,
        code: String,
        at: Date,
      },
      lastInvoicePayload: mongoose.Schema.Types.Mixed,
      lastPaymentPayload: mongoose.Schema.Types.Mixed,
    },



    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    items: {
      type: [orderItemSchema],
      required: true,
      validate: {
        validator: function (items) {
          return Array.isArray(items) && items.length > 0;
        },
        message: "سفارش باید حداقل یک محصول داشته باشد",
      },
    },

    pricing: {
      type: pricingSchema,
      required: true,
    },

    orderStatus: {
      type: String,
      enum: [
        "pending",
        "processing",
        "shipped",
        "delivered",
        "cancelled",
        "returned",
      ],
      default: "pending",
      index: true,
    },

    payment: {
      type: paymentSchema,
      default: {},
    },

    shippingAddress: {
      type: shippingAddressSchema,
      required: true,
    },

    shippingMethod: {
      type: shippingMethodSnapshotSchema,
      default: {},
    },

    coupon: {
      type: couponSnapshotSchema,
      default: {},
    },

    customerNote: {
      type: String,
      default: "",
      trim: true,
    },

    adminNote: {
      type: String,
      default: "",
      trim: true,
    },
    returnedAt: {
      type: Date,
      default: null,
    },

    inventoryRestoredAt: {
      type: Date,
      default: null,
    },

    cancelledAt: {
      type: Date,
      default: null,
    },

    cancelReason: {
      type: String,
      default: "",
      trim: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

orderSchema.virtual("totalItems").get(function () {
  return this.items.reduce((total, item) => total + item.quantity, 0);
});


orderSchema.pre("validate", function (next) {
  if (!this.orderNumber) {
    this.orderNumber = String(randomInt(1000000000, 10000000000));
  }

  if (this.pricing?.totalPrice && this.payment) {
    this.payment.amount = this.pricing.totalPrice;
  }

  next();
});

orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ orderStatus: 1, createdAt: -1 });
orderSchema.index({ "payment.status": 1, createdAt: -1 });
orderSchema.index({ createdAt: -1 });
orderSchema.index({ "shippingAddress.recipientPhone": 1 });
orderSchema.index({ "payment.status": 1, "hesabfa.syncStatus": 1, createdAt: 1 });
orderSchema.index({ "hesabfa.syncStatus": 1, "hesabfa.lockExpiresAt": 1 });
orderSchema.index({ "hesabfa.syncStatus": 1, "hesabfa.paymentSyncStatus": 1, createdAt: 1 });
orderSchema.index({ "hesabfa.invoiceNumber": 1 });

const Order = mongoose.models.Order || mongoose.model("Order", orderSchema);

export default Order;
