import mongoose from "mongoose";

const addressSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    fullName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    phone: {
      type: String,
      required: true,
      trim: true,
      maxlength: 20,
    },

    province: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    city: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    postalCode: {
      type: String,
      required: false,
      trim: true,
      maxlength: 20,
    },

    addressLine: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },

    plaque: {
      type: String,
      trim: true,
      maxlength: 30,
      default: "",
    },

    unit: {
      type: String,
      trim: true,
      maxlength: 30,
      default: "",
    },
    isDeleted: {
  type: Boolean,
  default: false,
},

    isDefault: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

addressSchema.index({ user: 1, isDefault: 1 });

export default mongoose.models.Address ||
  mongoose.model("Address", addressSchema);
