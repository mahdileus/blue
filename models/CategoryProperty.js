import mongoose from "mongoose";

function emptyToUndefined(value) {
  if (typeof value === "string" && value.trim() === "") return undefined;
  return value;
}

const categoryPropertySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      set: emptyToUndefined,
      match: [/^[a-z0-9-]+$/g, "اسلاگ فقط حروف کوچک، عدد و خط تیره"],
    },

    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true,
      index: true,
    },

    kind: {
      type: String,
      enum: ["attribute", "variant"],
      required: true,
      index: true,
    },

    valueType: {
      type: String,
      enum: ["text", "number", "boolean", "select"],
      default: "text",
    },

    isRequired: {
      type: Boolean,
      default: false,
    },

    isFilterable: {
      type: Boolean,
      default: false,
    },

    isMultiple: {
      type: Boolean,
      default: false,
    },

    unit: {
      type: String,
      trim: true,
      default: "",
    },

    options: {
      type: [String],
      default: [],
      set: (values) => {
        if (!Array.isArray(values)) return [];
        return [...new Set(values.map((v) => String(v).trim()).filter(Boolean))];
      },
    },

    // اگر true باشد یعنی این property از category والد هم برای فرزندها قابل استفاده است
    appliesToChildren: {
      type: Boolean,
      default: false,
      index: true,
    },

    sortOrder: {
      type: Number,
      default: 0,
    },

    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

categoryPropertySchema.pre("validate", function (next) {
  if (this.valueType === "select" && (!this.options || this.options.length === 0)) {
    return next(new Error("برای valueType از نوع select باید option تعریف شود"));
  }

  if (this.valueType !== "select" && this.options?.length) {
    this.options = [];
  }

  if (this.kind === "variant" && this.valueType === "boolean") {
    return next(new Error("variant از نوع boolean پشتیبانی نمی‌شود"));
  }

  if (this.isFilterable && this.kind !== "attribute") {
    return next(new Error("فقط attribute می‌تواند filterable باشد"));
  }

  next();
});

categoryPropertySchema.index({ category: 1, slug: 1 }, { unique: true });

categoryPropertySchema.index({
  category: 1,
  kind: 1,
  isActive: 1,
  sortOrder: 1,
});

categoryPropertySchema.index({
  category: 1,
  appliesToChildren: 1,
  isActive: 1,
});

const CategoryProperty =
  mongoose.models.CategoryProperty ||
  mongoose.model("CategoryProperty", categoryPropertySchema);

export default CategoryProperty;
