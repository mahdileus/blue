// Attribute.js
import mongoose from "mongoose";
const { Schema } = mongoose;

const attributeSchema = new Schema({
  name: { type: String, required: true, trim: true },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  type: { type: String, enum: ["select","text","number","range","color"], default: "select" },
  isFilterable: { type: Boolean, default: true },
  isVariant: { type: Boolean, default: false },
  sort: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true },
  categories: [
    {
      type: Schema.Types.ObjectId,
      ref: "Category",
    },
  ],
}, { timestamps: true });


export default mongoose.models.Attribute || mongoose.model("Attribute", attributeSchema);
