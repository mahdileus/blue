import mongoose from "mongoose";

const { Schema } = mongoose;

function emptyToUndefined(value) {
  if (typeof value === "string" && value.trim() === "") {
    return undefined;
  }

  return value;
}

const manufacturerSchema = new Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },

    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      set: emptyToUndefined,
      match: [/^[a-z0-9-]+$/, "اسلاگ فقط می‌تواند شامل حروف انگلیسی کوچک، عدد و خط تیره باشد"],
    },

    website: {
      type: String,
      trim: true,
      default: "",
      validate: {
        validator: (value) => !value || /^https?:\/\//i.test(value),
        message: "آدرس وب‌سایت باید با http یا https شروع شود",
      },
    },

    logo: {
      type: String,
      trim: true,
      default: "",
    },

    description: {
      type: String,
      trim: true,
      default: "",
      maxlength: 1000,
    },

    categories: [
      {
        type: Schema.Types.ObjectId,
        ref: "Category",
      },
    ],

    seo: {
      title: {
        type: String,
        trim: true,
        default: "",
      },

      description: {
        type: String,
        trim: true,
        default: "",
      },

      keywords: {
        type: [String],
        default: [],
      },

      ogImage: {
        type: String,
        trim: true,
        default: "",
      },
    },

    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },

    sortOrder: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

manufacturerSchema.virtual("products", {
  ref: "Product",
  localField: "_id",
  foreignField: "manufacturer",
  justOne: false,
});

manufacturerSchema.virtual("url").get(function () {
  return `/shop/manufacturer/${this.slug}`;
});

manufacturerSchema.pre("validate", function (next) {
  if (Array.isArray(this.categories)) {
    this.categories = [
      ...new Set(this.categories.map((categoryId) => String(categoryId))),
    ];
  }

  next();
});

manufacturerSchema.pre("save", function (next) {
  if (!this.seo?.title) {
    this.seo = this.seo || {};
    this.seo.title = `${this.title} | خرید محصولات ${this.title}`;
  }

  next();
});

manufacturerSchema.index({ title: "text" });

manufacturerSchema.index({
  categories: 1,
  isActive: 1,
  sortOrder: 1,
});

manufacturerSchema.index({
  isActive: 1,
  sortOrder: 1,
});

const Manufacturer =
  mongoose.models.Manufacturer ||
  mongoose.model("Manufacturer", manufacturerSchema);

export default Manufacturer;
