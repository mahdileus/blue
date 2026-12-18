import { NextResponse } from "next/server";
import { unlink } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";
import slugify from "slugify";
import mongoose from "mongoose";

import connectToDB from "@/configs/db";
import Product from "@/models/Product";
import Category from "@/models/Category";
import Manufacturer from "@/models/Manufacturer";
import CategoryProperty from "@/models/CategoryProperty";
import { authAdmin } from "@/utils/auth-server";
import { uploadImage } from "@/lib/uploadImage";

// --- Helpers ---
async function deleteOldFile(url) {
  if (!url || url.startsWith("/images/default")) return;
  const filePath = path.join(process.cwd(), "public", url);
  try {
    await unlink(filePath);
  } catch { }
}

function safeParseJSON(value, fallback) {
  try {
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

function parseOptionalNumber(value, fallback = null) {
  if (value === undefined || value === null || value === "") return fallback;
  const num = Number(value);
  return Number.isNaN(num) ? NaN : num;
}

function parseTags(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value.map((t) => String(t).trim()).filter(Boolean);
  return String(value).split(",").map((tag) => tag.trim()).filter(Boolean);
}

function normalizePlainObject(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return value;
}

async function getCategoryWithAncestors(categoryId) {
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

function validatePropertyValue(property, value) {
  if (value === undefined || value === null || value === "") {
    return { ok: !property.isRequired, value, error: `${property.name} الزامی است` };
  }
  if (property.valueType === "number") {
    const num = Number(value);
    return Number.isNaN(num) ? { ok: false, error: `${property.name} باید عددی باشد` } : { ok: true, value: num };
  }
  if (property.valueType === "boolean") {
    if (typeof value === "boolean") return { ok: true, value };
    if (value === "true" || value === "1") return { ok: true, value: true };
    if (value === "false" || value === "0") return { ok: true, value: false };
    return { ok: false, error: `${property.name} باید صحیح یا غلط باشد` };
  }
  if (property.valueType === "select") {
    if (property.isMultiple) {
      const values = Array.isArray(value) ? value : [value];
      const invalid = values.find((v) => !property.options.includes(String(v)));
      return invalid ? { ok: false, error: `مقدار "${invalid}" نامعتبر است` } : { ok: true, value: values.map(String) };
    }
    return !property.options.includes(String(value))
      ? { ok: false, error: `مقدار نامعتبر برای ${property.name}` }
      : { ok: true, value: String(value) };
  }
  return { ok: true, value: String(value).trim() };
}

function validateValuesAgainstProperties(values, properties, label) {
  const normalized = normalizePlainObject(values);
  const propertyMap = new Map(properties.map((p) => [p.slug, p]));
  const cleanValues = {};

  for (const key of Object.keys(normalized)) {
    const prop = propertyMap.get(key);
    if (!prop) return { ok: false, error: `${label} "${key}" مجاز نیست` };
    const res = validatePropertyValue(prop, normalized[key]);
    if (!res.ok) return res;
    if (res.value !== undefined && res.value !== null && res.value !== "") cleanValues[key] = res.value;
  }

  for (const prop of properties) {
    if (prop.isRequired && !cleanValues[prop.slug]) {
      return { ok: false, error: `${label} "${prop.name}" الزامی است` };
    }
  }
  return { ok: true, values: cleanValues };
}

async function getAllowedCategoryProperties(categoryId) {
  const categoryIds = await getCategoryWithAncestors(categoryId);
  const props = await CategoryProperty.find({ category: { $in: categoryIds }, isActive: true }).lean();
  return {
    attributes: props.filter((p) => p.kind === "attribute"),
    variants: props.filter((p) => p.kind === "variant"),
  };
}

// --- API Methods ---

export async function GET(_req, { params }) {
  try {
    const admin = await authAdmin();
    if (!admin) return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });

    await connectToDB();
    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ success: false, message: "شناسه نامعتبر" }, { status: 400 });
    }

    const product = await Product.findById(id)
      .populate("category", "title slug")
      .populate("manufacturer", "title slug")
      .lean();

    if (!product) return NextResponse.json({ success: false, message: "محصول یافت نشد" }, { status: 404 });

    return NextResponse.json({ success: true, item: product });
  } catch (error) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

export async function PUT(request, { params }) {
  try {
    const admin = await authAdmin();
    if (!admin) return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });

    await connectToDB();
    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ success: false, message: "شناسه نامعتبر" }, { status: 400 });
    }

    const product = await Product.findById(id);
    if (!product) return NextResponse.json({ success: false, message: "محصول یافت نشد" }, { status: 404 });

    const formData = await request.formData();

    // Basic Fields
    if (formData.has("title")) product.title = formData.get("title").trim();
    if (formData.has("sku")) product.sku = formData.get("sku").trim();
    if (formData.has("publishStatus")) product.publishStatus = formData.get("publishStatus");
    if (formData.has("condition")) product.condition = formData.get("condition");
    if (formData.has("shortDescription")) product.shortDescription = formData.get("shortDescription");
    if (formData.has("longDescription")) product.longDescription = formData.get("longDescription");

    // Slug Management
    if (formData.has("slug")) {
      let newSlug = slugify(formData.get("slug"), { lower: true, strict: true });
      const exists = await Product.findOne({ slug: newSlug, _id: { $ne: id } });
      product.slug = exists ? `${newSlug}-${randomUUID().slice(0, 6)}` : newSlug;
    }

    // Category & Manufacturer
    if (formData.has("category")) {
      const catId = formData.get("category");
      if (mongoose.Types.ObjectId.isValid(catId)) product.category = catId;
    }
    if (formData.has("manufacturer")) {
      const mfgId = formData.get("manufacturer");
      product.manufacturer = mongoose.Types.ObjectId.isValid(mfgId) ? mfgId : null;
    }

    const allowedProperties = await getAllowedCategoryProperties(product.category);

    // Pricing & Discount (Main)
    if (formData.has("price")) product.price = parseOptionalNumber(formData.get("price"), product.price);
    if (formData.has("discountPercent")) product.discountPercent = parseOptionalNumber(formData.get("discountPercent"), 0);
    if (formData.has("partnerPrice")) product.partnerPrice = parseOptionalNumber(formData.get("partnerPrice"), null);
    if (formData.has("partnerDiscountPercent")) product.partnerDiscountPercent = parseOptionalNumber(formData.get("partnerDiscountPercent"), 0);

    // ---------- Variants ----------

    if (formData.has("variants")) {
      let rawVariants;

      try {
        rawVariants = JSON.parse(formData.get("variants"));

        if (!Array.isArray(rawVariants)) {
          throw new Error("Invalid variants");
        }
      } catch {
        return NextResponse.json(
          {
            success: false,
            message: "ساختار تنوع‌های محصول نامعتبر است.",
          },
          { status: 422 }
        );
      }

      const normalizedVariants = [];

      for (const [index, variant] of rawVariants.entries()) {
        if (
          !variant ||
          typeof variant !== "object" ||
          Array.isArray(variant)
        ) {
          return NextResponse.json(
            {
              success: false,
              message: `اطلاعات تنوع ${index + 1} نامعتبر است.`,
            },
            { status: 422 }
          );
        }

        const price = parseOptionalNumber(variant.price, null);
        const stock = parseOptionalNumber(variant.stock, 0);
        const discountPercent = parseOptionalNumber(
          variant.discountPercent,
          0
        );
        const partnerPrice = parseOptionalNumber(
          variant.partnerPrice,
          null
        );
        const partnerDiscountPercent = parseOptionalNumber(
          variant.partnerDiscountPercent,
          0
        );

        const validDiscount = (value) =>
          Number.isInteger(value) && value >= 0 && value <= 99;

        const invalid =
          price === null ||
          !Number.isFinite(price) ||
          price < 0 ||
          !Number.isSafeInteger(stock) ||
          stock < 0 ||
          !validDiscount(discountPercent) ||
          !validDiscount(partnerDiscountPercent) ||
          (partnerPrice !== null &&
            (!Number.isFinite(partnerPrice) || partnerPrice < 0));

        if (invalid) {
          return NextResponse.json(
            {
              success: false,
              message:
                `قیمت، تخفیف یا موجودی تنوع ${index + 1} نامعتبر است.`,
            },
            { status: 422 }
          );
        }

        const optionsResult = validateValuesAgainstProperties(
          normalizePlainObject(variant.options),
          allowedProperties.variants,
          `تنوع ${variant.name || index + 1}`
        );

        if (!optionsResult.ok) {
          return NextResponse.json(
            {
              success: false,
              message: optionsResult.error,
            },
            { status: 422 }
          );
        }

        // شناسهٔ موقت رابط کاربری وارد دیتابیس نشود.
        const { _tempId, ...variantData } = variant;

        normalizedVariants.push({
          ...variantData,
          price,
          stock,
          discountPercent,
          partnerPrice,
          partnerDiscountPercent,
          options: optionsResult.values,
        });
      }

      product.variants = normalizedVariants;
    }

    // نوع محصول از تنوع‌های نهایی تعیین شود.
    product.isVariable = product.variants.length > 0;

    // ---------- Stock ----------

    if (product.isVariable) {
      const totalStock = product.variants.reduce(
        (sum, variant) => sum + Number(variant.stock ?? 0),
        0
      );

      if (!Number.isSafeInteger(totalStock) || totalStock < 0) {
        return NextResponse.json(
          {
            success: false,
            message: "مجموع موجودی تنوع‌ها نامعتبر است.",
          },
          { status: 422 }
        );
      }

      product.stock = totalStock;
    } else if (formData.has("stock")) {
      const stock = parseOptionalNumber(formData.get("stock"), 0);

      if (!Number.isSafeInteger(stock) || stock < 0) {
        return NextResponse.json(
          {
            success: false,
            message: "موجودی محصول باید عدد صحیح و غیرمنفی باشد.",
          },
          { status: 422 }
        );
      }

      product.stock = stock;
    }

    // Attributes
    if (formData.has("attributes")) {
      const aRaw = safeParseJSON(formData.get("attributes"), {});
      const aValid = validateValuesAgainstProperties(aRaw, allowedProperties.attributes, "ویژگی");
      if (!aValid.ok) return NextResponse.json({ success: false, message: aValid.error }, { status: 422 });
      product.attributes = aValid.values;
    }

    // ---------- Media ----------

    // Thumbnail
    const thumbFile = formData.get("thumbnail");
    if (thumbFile && thumbFile.size > 0) {
      const newPath = await uploadImage(thumbFile);
      await deleteOldFile(product.thumbnail);
      product.thumbnail = newPath;
    }


    // ---------- Remove Gallery Images ----------
    const removedGallery = formData.getAll("removedGallery");

    if (removedGallery.length > 0) {
      for (const img of removedGallery) {
        await deleteOldFile(img);
      }

      product.gallery = (product.gallery || []).filter(
        (img) => !removedGallery.includes(img)
      );
    }


    // ---------- Add New Gallery Images ----------
    const galleryFiles = formData.getAll("gallery");

    if (galleryFiles.length > 0) {
      const newImages = [];

      for (const file of galleryFiles) {
        if (file && file.size > 0) {
          const uploaded = await uploadImage(file);
          newImages.push(uploaded);
        }
      }

      product.gallery = [...(product.gallery || []), ...newImages];
    }



    // Save
    await product.save();
    return NextResponse.json({ success: true, message: "محصول بروزرسانی شد", item: product });

  } catch (error) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

export async function DELETE(_req, { params }) {
  try {
    const admin = await authAdmin();
    if (!admin) return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });

    await connectToDB();
    const { id } = await params;

    const product = await Product.findById(id);
    if (!product) return NextResponse.json({ success: false, message: "محصول یافت نشد" }, { status: 404 });

    await deleteOldFile(product.thumbnail);
    for (const img of product.gallery || []) await deleteOldFile(img);

    await Product.findByIdAndDelete(id);
    return NextResponse.json({ success: true, message: "محصول حذف شد" });
  } catch (error) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
