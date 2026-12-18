import mongoose from "mongoose";
const { Schema } = mongoose;

const categorySchema = new Schema(
  {
    title: { type: String, required: true, trim: true },

    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true,
      index: true,
    },

    // null = دسته مادر
    parent: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      default: null,
      index: true,
    },

    isActive: { type: Boolean, default: true, index: true },
    sortOrder: { type: Number, default: 0 },
    hesabfaFullPath: {
      type: String,
      trim: true,
      index: true,
    },

    // اختیاری ولی مفید برای UI
    level: { type: Number, default: 0, min: 0, index: true }, // مادر=0، زیر=1، زیرزیر=2

    hesabfaNodeId: { type: Number, index: true },
    hesabfaNodeName: { type: String, trim: true },
  },
  { timestamps: true }
);

categorySchema.index({ parent: 1, sortOrder: 1 });
categorySchema.index({ parent: 1, title: 1 }, { unique: true });
categorySchema.index(
  { hesabfaFullPath: 1 },
  {
    unique: true,
    sparse: true,
  }
);

export default mongoose.models.Category || mongoose.model("Category", categorySchema);
