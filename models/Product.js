import mongoose from "mongoose";

function emptyToUndefined(value) {
  if (typeof value === "string" && value.trim() === "") return undefined;
  return value;
}

function getDiscountedPrice(price, discountPercent = 0) {
  if (typeof price !== "number" || price < 0) return 0;
  if (!discountPercent || discountPercent <= 0) return price;
  return Math.round(price * (1 - discountPercent / 100));
}

function getPartnerFinalPrice(partnerPrice, partnerDiscountPercent, fallbackPrice) {
  if (typeof partnerPrice === "number" && partnerPrice > 0) {
    return getDiscountedPrice(partnerPrice, partnerDiscountPercent);
  }
  return fallbackPrice;
}

async function getCategoryWithAncestors(categoryId) {
  const Category = mongoose.models.Category || mongoose.model("Category");
  const ids = [];
  let currentId = categoryId;
  while (currentId) {
    const category = await Category.findById(currentId).select("_id parent").lean();
    if (!category) break;
    ids.push(category._id);
    currentId = category.parent;
  }
  return ids;
}

const hesabfaSchema = new mongoose.Schema(
  {
    itemId: {
      type: Number,
      index: true,
    },

    code: {
      type: String,
      trim: true,
      set: emptyToUndefined,
      index: true,
    },

    productCode: {
      type: String,
      trim: true,
      set: emptyToUndefined,
      index: true,
    },

    barcode: {
      type: String,
      trim: true,
      set: emptyToUndefined,
    },

    nodeId: {
      type: Number,
      index: true,
    },

    nodeName: {
      type: String,
      trim: true,
    },

    sourceProductId: {
      type: String,
      trim: true,
      index: true,
    },

    sourceAttributeId: {
      type: String,
      trim: true,
      index: true,
    },

    lastSyncAt: {
      type: Date,
      default: null,
    },

    syncError: {
      type: String,
      trim: true,
      default: "",
    },
  },
  { _id: false }
);

const variantSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    sku: { type: String, trim: true, set: emptyToUndefined },
    hesabfa: { type: hesabfaSchema, default: {} },
    price: { type: Number, default: 0, min: 0 },
    discountPercent: { type: Number, min: 0, max: 99, default: 0 },
    partnerPrice: { type: Number, default: 0, min: 0 },
    partnerDiscountPercent: { type: Number, min: 0, max: 99, default: 0 },
    stock: { type: Number, default: 0, min: 0 },
    image: { type: String, default: "" },
    options: { type: Map, of: mongoose.Schema.Types.Mixed, default: {} },
    isDefault: { type: Boolean, default: false },
  },
  { timestamps: false }
);

variantSchema.virtual("finalPrice").get(function () {
  return getDiscountedPrice(this.price, this.discountPercent);
});
variantSchema.virtual("hasDiscount").get(function () {
  return this.discountPercent > 0 && this.finalPrice < this.price;
});
variantSchema.virtual("partnerFinalPrice").get(function () {
  return getPartnerFinalPrice(this.partnerPrice, this.partnerDiscountPercent, this.finalPrice);
});
variantSchema.virtual("hasPartnerDiscount").get(function () {
  return this.partnerDiscountPercent > 0 && this.hasPartnerPrice && this.partnerFinalPrice < this.partnerPrice;
});
variantSchema.virtual("hasPartnerPrice").get(function () {
  return typeof this.partnerPrice === "number" && this.partnerPrice > 0;
});

const productSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[a-z0-9-]+$/g, "اسلاگ فقط حروف کوچک، عدد و خط تیره"],
    },
    sku: { type: String, unique: true, sparse: true, trim: true, set: emptyToUndefined },
    code: { type: String, sparse: true, trim: true },
    barcode: { type: String, sparse: true, trim: true },
    hesabfa: { type: hesabfaSchema, default: {} },
    price: { type: Number, required: false, min: 0, default: 0 },
    discountPercent: { type: Number, min: 0, max: 99, default: 0 },
    partnerPrice: { type: Number, default: 0, min: 0 },
    partnerDiscountPercent: { type: Number, min: 0, max: 99, default: 0 },
    condition: { type: String, enum: ["new", "like_new", "good", "fair"], default: "new" },
    category: { type: mongoose.Schema.Types.ObjectId, ref: "Category", required: true, index: true },
    manufacturer: { type: mongoose.Schema.Types.ObjectId, ref: "Manufacturer", default: null },
    stock: { type: Number, default: 0, min: 0 },
    totalStock: { type: Number, default: 0, min: 0 },
    totalSold: { type: Number, default: 0, min: 0 },
    status: { type: String, enum: ["in_stock", "out_of_stock"], default: "out_of_stock", index: true },
    publishStatus: { type: String, enum: ["draft", "published", "archived"], default: "draft", index: true },
    rating: {
      average: { type: Number, default: 0, min: 0, max: 5 },
      count: { type: Number, default: 0, min: 0 },
    },
    shortDescription: { type: String, required: false, maxlength: 1000, trim: true },
    longDescription: { type: String, required: false, trim: true },
    thumbnail: { type: String, default: "/images/default-product.png" },
    gallery: { type: [String], default: [] },
    badges: { type: [String], enum: ["bestseller", "new", "special_offer", "limited", "hot"], default: [] },
    variants: { type: [variantSchema], default: [] },
    isVariable: { type: Boolean, default: false },
    priceRange: { min: { type: Number, default: 0 }, max: { type: Number, default: 0 } },
    partnerPriceRange: { min: { type: Number, default: 0 }, max: { type: Number, default: 0 } },
    attributes: { type: Map, of: mongoose.Schema.Types.Mixed, default: {} },
    tags: { type: [String], default: [] },
    seo: {
      title: { type: String, default: "" },
      description: { type: String, default: "" },
      keywords: { type: [String], default: [] },
    },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

productSchema.virtual("finalPrice").get(function () {
  return getDiscountedPrice(this.price, this.discountPercent);
});
productSchema.virtual("hasDiscount").get(function () {
  return this.discountPercent > 0 && this.finalPrice < this.price;
});
productSchema.virtual("partnerFinalPrice").get(function () {
  return getPartnerFinalPrice(this.partnerPrice, this.partnerDiscountPercent, this.finalPrice);
});
productSchema.virtual("hasPartnerDiscount").get(function () {
  return this.partnerDiscountPercent > 0 && this.hasPartnerPrice && this.partnerFinalPrice < this.partnerPrice;
});
productSchema.virtual("hasPartnerPrice").get(function () {
  return typeof this.partnerPrice === "number" && this.partnerPrice > 0;
});

// --- شروع کد منطقی ۶۰۰ خطی شما (اعتبار سنجی‌ها و پیش‌ذخیره) ---

productSchema.pre("validate", async function (next) {
  try {
    const Category = mongoose.models.Category || mongoose.model("Category");
    const Manufacturer = mongoose.models.Manufacturer || mongoose.model("Manufacturer");
    const CategoryProperty = mongoose.models.CategoryProperty || mongoose.model("CategoryProperty");

    const category = await Category.findById(this.category).select("_id parent isActive allowProducts ancestors");
    if (!category || !category.isActive) return next(new Error("دسته‌بندی انتخاب‌شده معتبر یا فعال نیست"));
    if (category.allowProducts === false) return next(new Error("ثبت محصول روی این دسته‌بندی مجاز نیست"));

    const categoryIds = await getCategoryWithAncestors(this.category);
    const currentCategoryId = category._id.toString();
    const allCategoryIds = categoryIds.map((id) => id.toString());

    if (this.manufacturer) {
      const manufacturer = await Manufacturer.findById(this.manufacturer).select("_id isActive categories");
      if (!manufacturer || !manufacturer.isActive) return next(new Error("برند انتخاب‌شده معتبر یا فعال نیست"));
      const allowedCategoryIds = new Set((manufacturer.categories || []).map((id) => id.toString()));
      const brandAllowed = allCategoryIds.some((id) => allowedCategoryIds.has(id));
      if (!brandAllowed) return next(new Error("این برند برای دسته‌بندی انتخاب‌شده مجاز نیست"));
    }

    const allowedProperties = await CategoryProperty.find({
      category: { $in: categoryIds },
      isActive: true,
    }).select("slug kind appliesToChildren category");

    const validAttributeSlugs = new Set();
    const validVariantSlugs = new Set();

    for (const prop of allowedProperties) {
      const propCategoryId = prop.category.toString();
      const isOwnCategory = propCategoryId === currentCategoryId;
      const inherited = !isOwnCategory && prop.appliesToChildren === true;
      if (!isOwnCategory && !inherited) continue;
      if (prop.kind === "attribute") validAttributeSlugs.add(prop.slug);
      if (prop.kind === "variant") validVariantSlugs.add(prop.slug);
    }

    const attributeKeys = Array.from((this.attributes && this.attributes.keys()) || []);
    for (const key of attributeKeys) {
      if (!validAttributeSlugs.has(key)) return next(new Error(`ویژگی "${key}" برای این دسته‌بندی مجاز نیست`));
    }

    const defaultVariantsCount = (this.variants || []).filter((variant) => variant.isDefault).length;
    if (defaultVariantsCount > 1) return next(new Error("فقط یک variant می‌تواند پیش‌فرض باشد"));

    for (const variant of this.variants || []) {
      const optionKeys = Array.from((variant.options && variant.options.keys()) || []);
      for (const key of optionKeys) {
        if (!validVariantSlugs.has(key)) return next(new Error(`گزینه variant با کلید "${key}" مجاز نیست`));
      }
    }
    next();
  } catch (error) { next(error); }
});

productSchema.pre("save", function (next) {
  this.isVariable = Array.isArray(this.variants) && this.variants.length > 0;
  if (this.isVariable) {
    this.totalStock = this.variants.reduce((sum, variant) => sum + (variant.stock || 0), 0);
    this.status = this.totalStock > 0 ? "in_stock" : "out_of_stock";
    const prices = this.variants.map((variant) => {
      const basePrice = typeof variant.price === "number" && variant.price > 0 ? variant.price : this.price;
      return getDiscountedPrice(basePrice, variant.discountPercent);
    }).filter((price) => price > 0);

    const partnerPrices = this.variants.map((variant) => {
      const basePrice = typeof variant.price === "number" && variant.price > 0 ? variant.price : this.price;
      const normalFinalPrice = getDiscountedPrice(basePrice, variant.discountPercent);
      return getPartnerFinalPrice(variant.partnerPrice, variant.partnerDiscountPercent, normalFinalPrice);
    }).filter((price) => price > 0);

    this.priceRange = prices.length > 0 ? { min: Math.min(...prices), max: Math.max(...prices) } : { min: this.finalPrice, max: this.finalPrice };
    this.partnerPriceRange = partnerPrices.length > 0 ? { min: Math.min(...partnerPrices), max: Math.max(...partnerPrices) } : { min: this.partnerFinalPrice, max: this.partnerFinalPrice };
  } else {
    this.totalStock = this.stock || 0;
    this.status = this.totalStock > 0 ? "in_stock" : "out_of_stock";
    this.priceRange = { min: this.finalPrice, max: this.finalPrice };
    this.partnerPriceRange = { min: this.partnerFinalPrice, max: this.partnerFinalPrice };
  }
  next();
});

// --- رفع تداخل ایندکس‌ها (بخش نهایی) ---

productSchema.index({ publishStatus: 1, status: 1 });
productSchema.index({ category: 1, publishStatus: 1 });
productSchema.index({ manufacturer: 1, publishStatus: 1 });
productSchema.index({ condition: 1, publishStatus: 1 });
productSchema.index({ price: 1 });
productSchema.index({ partnerPrice: 1 });
productSchema.index({ "priceRange.min": 1 });
productSchema.index({ "partnerPriceRange.min": 1 });
productSchema.index({ totalStock: -1 });
productSchema.index({ totalSold: -1 });
productSchema.index({ "rating.average": -1 });
productSchema.index({ createdAt: -1 });
productSchema.index({ "hesabfa.itemId": 1 });
productSchema.index({ "hesabfa.code": 1 });
productSchema.index({ "variants.sku": 1 });
productSchema.index({ "variants.hesabfa.itemId": 1 });
productSchema.index({ "variants.hesabfa.code": 1 });
productSchema.index({ "hesabfa.sourceProductId": 1 });
productSchema.index({ "variants.hesabfa.sourceAttributeId": 1 });

// توجه: خط تکراری slug حذف شد تا ارور Duplicate نگیرید.

productSchema.index(
  { title: "text", shortDescription: "text", tags: "text" },
  { weights: { title: 10, tags: 5, shortDescription: 1 }, name: "ProductSearchIndex" }
);

const Product = mongoose.models.Product || mongoose.model("Product", productSchema);
export default Product;
