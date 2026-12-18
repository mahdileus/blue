import mongoose from "mongoose";

function toNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}
function normalizePriceType(value) {
  return String(value || "regular").toLowerCase() === "partner"
    ? "partner"
    : "regular";
}

function roundMoney(value) {
  return Math.round(Math.max(toNumber(value), 0));
}


const cartItemSchema = new mongoose.Schema(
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

      image: {
        type: String,
        default: "",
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

    quantity: {
      type: Number,
      required: true,
      min: [1, "تعداد نمیتواند کمتر از ۱ باشد"],
      default: 1,
    },

    // Base price for the selected pricing type. Final price is derived from discountPercent.
    price: {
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

    priceType: {
      type: String,
      enum: ["regular", "partner"],
      default: "regular",
      index: true,
      set: normalizePriceType,
    },

  },
  {
    _id: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

cartItemSchema.virtual("finalUnitPrice").get(function () {
  const price = toNumber(this.price);
  const discountPercent = Math.min(Math.max(toNumber(this.discountPercent), 0), 99);

  return roundMoney(price - (price * discountPercent) / 100);
});

cartItemSchema.virtual("basePrice").get(function () {
  return toNumber(this.price);
});

cartItemSchema.virtual("finalPrice").get(function () {
  return toNumber(this.finalUnitPrice);
});


cartItemSchema.virtual("totalPrice").get(function () {
  return roundMoney(toNumber(this.finalUnitPrice) * toNumber(this.quantity, 1));
});

const cartSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    sessionId: {
      type: String,
      default: null,
      trim: true,
    },

    items: {
      type: [cartItemSchema],
      default: [],
    },

    coupon: {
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

      maxDiscount: {
        type: Number,
        default: 0,
        min: 0,
      },
    },

    expiresAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

cartSchema.virtual("subtotalPrice").get(function () {
  return this.items.reduce((total, item) => {
    return total + (toNumber(item.price) * toNumber(item.quantity));
  }, 0);
});

cartSchema.virtual("itemsDiscount").get(function () {
  return this.items.reduce((total, item) => {
    const price = toNumber(item.price);
    const quantity = toNumber(item.quantity);
    const discountPercent = toNumber(item.discountPercent);
    return total + roundMoney(price * (discountPercent / 100) * quantity);
  }, 0);
});

cartSchema.virtual("totalAfterItemDiscount").get(function () {
  return roundMoney(toNumber(this.subtotalPrice) - toNumber(this.itemsDiscount));
});


cartSchema.virtual("couponDiscount").get(function () {
  const totalAfterItemDiscount = toNumber(this.totalAfterItemDiscount);
  const discountPercent = toNumber(this.coupon?.discountPercent);
  const maxDiscount = toNumber(this.coupon?.maxDiscount);

  if (!discountPercent) return 0;

  const couponDiscount = roundMoney(
    (totalAfterItemDiscount * discountPercent) / 100
  );

  if (maxDiscount > 0) {
    return Math.min(couponDiscount, maxDiscount);
  }

  return couponDiscount;
});

cartSchema.virtual("totalPrice").get(function () {
  return roundMoney(
    Math.max(
      toNumber(this.totalAfterItemDiscount) - toNumber(this.couponDiscount),
      0
    )
  );
});


cartSchema.virtual("partnerItemsCount").get(function () {
  return this.items.reduce((total, item) => {
    return total + (item.priceType === "partner" ? toNumber(item.quantity) : 0);
  }, 0);
});

cartSchema.virtual("hasPartnerPricing").get(function () {
  return this.items.some((item) => item.priceType === "partner");
});

cartSchema.virtual("pricing").get(function () {
  const subtotal = toNumber(this.subtotalPrice);
  const itemsDiscount = toNumber(this.itemsDiscount);
  const couponDiscount = toNumber(this.couponDiscount);
  const totalPrice = toNumber(this.totalPrice);

  return {
    subtotal,
    itemsDiscount,
    couponDiscount,
    totalDiscount: itemsDiscount + couponDiscount,
    shippingCost: 0,
    tax: 0,
    totalPrice,
    totalPayable: totalPrice,
    partnerItemsCount: toNumber(this.partnerItemsCount),
    hasPartnerPricing: Boolean(this.hasPartnerPricing),
  };
});


cartSchema.index(
  { user: 1 },
  {
    unique: true,
    partialFilterExpression: { user: { $type: "objectId" } },
  }
);

cartSchema.index(
  { sessionId: 1 },
  {
    unique: true,
    partialFilterExpression: { sessionId: { $type: "string" } },
  }
);

const Cart = mongoose.models.Cart || mongoose.model("Cart", cartSchema);

export default Cart;
