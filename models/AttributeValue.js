// AttributeValue.js
import mongoose from "mongoose";
const { Schema } = mongoose;

const attributeValueSchema = new Schema({
  attribute: { type: Schema.Types.ObjectId, ref: "Attribute", required: true },
  title: { type: String, required: true, trim: true },     // قرمز
  slug: { type: String, required: true, trim: true, lowercase: true },
  value: { type: String, trim: true },                      // #FF0000 یا 128GB
  sort: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

attributeValueSchema.index({ attribute: 1, slug: 1 }, { unique: true });

export default mongoose.models.AttributeValue || mongoose.model("AttributeValue", attributeValueSchema);
