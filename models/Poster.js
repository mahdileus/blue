import mongoose from "mongoose";

const posterSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: [true, "عنوان پوستر الزامی است"],
            trim: true,
            maxlength: 150,
        },
        subtitle: {
            type: String,
            trim: true,
            maxlength: 400,
            default: "",
        },
        // تصویر اصلی (موبایل و دسکتاپ می‌توانند یکی باشند یا جدا)
        image: {
            type: String, // URL تصویر
            required: [true, "آدرس تصویر الزامی است"],
            trim: true,
        },
        // تصویر مخصوص موبایل (اختیاری - برای ریسپانسیو بهتر)
        mobileImage: {
            type: String,
            trim: true,
            default: "",
        },
        // لینک هدف
        href: {
            type: String,
            trim: true,
            default: "",
        },
        // نحوه باز شدن لینک
        linkTarget: {
            type: String,
            enum: ["_self", "_blank"],
            default: "_self",
        },
        // متنی که روی دکمه نمایش داده می‌شود (اگر طرح دکمه‌دار باشد)
        buttonText: {
            type: String,
            trim: true,
            default: "",
        },
        type: {
            type: String,
            enum: ["main", "middle", "last", "story"],
            required: true,
            default: "main",
            index: true,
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
        // برای کمپین‌های زمان‌دار
        startsAt: {
            type: Date,
            default: null,
        },
        endsAt: {
            type: Date,
            default: null,
        },
    },
    {
        timestamps: true,
    }
);

// ایندکس ترکیبی برای کوئری‌های سریع در صفحه اصلی
posterSchema.index({ isActive: 1, position: 1, sortOrder: 1, createdAt: -1 });

posterSchema.statics.getActivePosters = function(type = "main") {
  const now = new Date();

  return this.find({
    isActive: true,
    type,
    $and: [
      { $or: [{ startsAt: null }, { startsAt: { $lte: now } }] },
      { $or: [{ endsAt: null }, { endsAt: { $gte: now } }] },
    ],
  }).sort({ sortOrder: 1, createdAt: -1 });
};


const Poster = mongoose.models.Poster || mongoose.model("Poster", posterSchema);

export default Poster;
