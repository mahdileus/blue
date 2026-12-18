// models/Article.js
import mongoose from "mongoose";
const { Schema } = mongoose;

const articleSchema = new Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },

    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true, // این خودش ایندکس یکتا می‌سازد، دیگر نیازی به index: true یا تعریف دستی در پایین نیست
    },

    excerpt: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },

    content: {
      type: String,
      required: true,
    },

    cover: {
      type: String,
      required: true,
    },

    category: {
      type: Schema.Types.ObjectId,
      ref: "ArticleCategory",
      required: true,
      // index: true حذف شد چون پایین در ترکیب با status ایندکس شده است (Compound Index بهینه‌تر است)
    },

    tags: {
      type: [String],
      default: [],
      index: true,
    },

    authorName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },

    authorSlug: {
      type: String,
      default: "",
      trim: true,
      lowercase: true,
    },

    readingTime: {
      type: Number,
      required: true,
      min: 1,
    },

    viewCount: {
      type: Number,
      default: 0,
      min: 0,
    },

    commentCount: {
      type: Number,
      default: 0,
      min: 0,
    },

    comments: [
      {
        type: Schema.Types.ObjectId,
        ref: "Comment",
      },
    ],

    status: {
      type: String,
      enum: ["draft", "published", "archived"],
      default: "draft",
      index: true,
    },

    isFeatured: {
      type: Boolean,
      default: false,
      index: true,
    },

    publishedAt: {
      type: Date,
      default: null,
      index: true,
    },

    // SEO بخش
    metaTitle: {
      type: String,
      default: "",
      trim: true,
      maxlength: 160,
    },

    metaDescription: {
      type: String,
      default: "",
      trim: true,
      maxlength: 320,
    },

    metaKeywords: {
      type: [String],
      default: [],
    },

    canonicalUrl: {
      type: String,
      default: "",
      trim: true,
    },

    seoSchema: {
      type: Schema.Types.Mixed,
      default: {},
    },

    noIndex: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

// اصلاح ایندکس‌های تکراری:
// 1. جستجوی متنی
articleSchema.index({ title: "text", excerpt: "text", content: "text", tags: "text" });

// 2. ایندکس ترکیبی برای نمایش لیست مقالات (بهینه‌ترین حالت برای کوئری‌های فرانت)
articleSchema.index({ status: 1, publishedAt: -1 });

// 3. ایندکس ترکیبی برای دسته‌بندی‌ها
articleSchema.index({ category: 1, status: 1, publishedAt: -1 });

// توجه: خط مربوط به slug حذف شد چون در بالای Schema با unique: true تعریف شده است.

articleSchema.pre("save", function (next) {
  if (!this.metaTitle) this.metaTitle = this.title;
  if (!this.metaDescription) this.metaDescription = this.excerpt;
  if (!this.metaKeywords?.length) this.metaKeywords = this.tags || [];
  if (!this.canonicalUrl) this.canonicalUrl = `/articles/${this.slug}`;
  if (this.status === "published" && !this.publishedAt) {
    this.publishedAt = new Date();
  }
  next();
});

export default mongoose.models.Article ||
  mongoose.model("Article", articleSchema);
