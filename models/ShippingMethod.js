import mongoose from "mongoose";

const shippingMethodSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      trim: true,
      default: "",
    },

    price: {
      type: Number,
      required: true,
      min: 0,
    },

    estimatedDays: {
      min: {
        type: Number,
        default: 1,
        min: 0,
      },
      max: {
        type: Number,
        default: 3,
        min: 0,
      },
    },

    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    freeShippingThreshold: {
      type: Number,
      default: 0,
      min: 0,
    },


    icon: {
      type: String,
      default: "truck",
    },

    sortOrder: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

shippingMethodSchema.index({ isActive: 1, sortOrder: 1 });

export default mongoose.models.ShippingMethod ||
  mongoose.model("ShippingMethod", shippingMethodSchema);
