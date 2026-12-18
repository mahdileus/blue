import { NextResponse } from "next/server";
import mongoose from "mongoose";

import connectToDB from "@/configs/db";
import Product from "@/models/Product";
import Category from "@/models/Category";
import Manufacturer from "@/models/Manufacturer";
import CategoryProperty from "@/models/CategoryProperty";
import { authAdmin } from "@/utils/auth-server";

void Category;
void Manufacturer;
void CategoryProperty;

export const dynamic = "force-dynamic";

function normalizeText(value) {
  return String(value || "").trim();
}

function parsePositiveInt(value, fallback) {
  const number = Number(value);

  if (!Number.isFinite(number) || number <= 0) return fallback;

  return Math.floor(number);
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function toObjectId(value) {
  return new mongoose.Types.ObjectId(value);
}

function normalizeRef(ref) {
  if (!ref) return null;

  const id = ref._id || ref;

  return {
    _id: String(id || ""),
    id: String(id || ""),
    title: ref.title || ref.name || "",
    name: ref.name || ref.title || "",
    slug: ref.slug || "",
  };
}

function normalizeVariant(variant) {
  return {
    _id: String(variant._id || ""),
    id: String(variant._id || ""),
    name: variant.name || "",
    sku: variant.sku || "",
    price: Number(variant.price || 0),
    discountPercent: Number(variant.discountPercent || 0),
    partnerPrice: Number(variant.partnerPrice || 0),
    partnerDiscountPercent: Number(variant.partnerDiscountPercent || 0),
    stock: Number(variant.stock || 0),
    image: variant.image || "",
    options: variant.options || {},
    isDefault: Boolean(variant.isDefault),

    finalPrice: Number(variant.finalPrice || 0),
    hasDiscount: Boolean(variant.hasDiscount),
    partnerFinalPrice: Number(variant.partnerFinalPrice || 0),
    hasPartnerDiscount: Boolean(variant.hasPartnerDiscount),
    hasPartnerPrice: Boolean(variant.hasPartnerPrice),
  };
}

function normalizeProduct(product) {
  const plain = product.toObject
    ? product.toObject({ virtuals: true })
    : product;

  const variants = Array.isArray(plain.variants)
    ? plain.variants.map(normalizeVariant)
    : [];

  const category = normalizeRef(plain.category);
  const manufacturer = normalizeRef(plain.manufacturer);

  const totalStock = plain.isVariable
    ? variants.reduce((sum, variant) => sum + Number(variant.stock || 0), 0)
    : Number(plain.stock || 0);

  return {
    _id: String(plain._id || ""),
    id: String(plain._id || ""),

    title: plain.title || "",
    name: plain.title || "",
    slug: plain.slug || "",
    sku: plain.sku || "",

    price: Number(plain.price || 0),
    discountPercent: Number(plain.discountPercent || 0),
    finalPrice: Number(plain.finalPrice || 0),
    hasDiscount: Boolean(plain.hasDiscount),

    partnerPrice: Number(plain.partnerPrice || 0),
    partnerDiscountPercent: Number(plain.partnerDiscountPercent || 0),
    partnerFinalPrice: Number(plain.partnerFinalPrice || 0),
    hasPartnerPrice: Boolean(plain.hasPartnerPrice),
    hasPartnerDiscount: Boolean(plain.hasPartnerDiscount),

    stock: Number(plain.stock || 0),
    totalStock,
    totalSold: Number(plain.totalSold || 0),

    status: plain.status || "out_of_stock",
    publishStatus: plain.publishStatus || "draft",
    condition: plain.condition || "new",

    isVariable: Boolean(plain.isVariable),
    variants,

    priceRange: {
      min: Number(plain.priceRange?.min || 0),
      max: Number(plain.priceRange?.max || 0),
    },

    partnerPriceRange: {
      min: Number(plain.partnerPriceRange?.min || 0),
      max: Number(plain.partnerPriceRange?.max || 0),
    },

    category,
    manufacturer,

    // برای سازگاری احتمالی فرانت‌هایی که هنوز brand می‌خوانند
    brand: manufacturer,

    thumbnail: plain.thumbnail || "/images/default-product.png",
    gallery: Array.isArray(plain.gallery) ? plain.gallery : [],
    badges: Array.isArray(plain.badges) ? plain.badges : [],
    tags: Array.isArray(plain.tags) ? plain.tags : [],

    rating: {
      average: Number(plain.rating?.average || 0),
      count: Number(plain.rating?.count || 0),
    },

    shortDescription: plain.shortDescription || "",
    createdAt: plain.createdAt,
    updatedAt: plain.updatedAt,
  };
}

function getSort(sortBy, sortOrder) {
  const order = sortOrder === "asc" ? 1 : -1;

  const allowedSorts = {
    createdAt: { createdAt: order },
    updatedAt: { updatedAt: order },
    title: { title: order },
    price: { price: order },
    partnerPrice: { partnerPrice: order },
    stock: { stock: order },
    totalStock: { totalStock: order },
    totalSold: { totalSold: order },
    status: { status: order },
    publishStatus: { publishStatus: order },
  };

  return allowedSorts[sortBy] || { updatedAt: -1 };
}

export async function GET(request) {
  try {
    const admin = await authAdmin();

    if (!admin) {
      return NextResponse.json(
        {
          success: false,
          message: "دسترسی غیرمجاز است",
        },
        { status: 401 }
      );
    }

    await connectToDB();

    const { searchParams } = new URL(request.url);

    const page = parsePositiveInt(searchParams.get("page"), 1);

    const limit = Math.min(
      parsePositiveInt(searchParams.get("limit"), 50),
      100
    );

    const search = normalizeText(searchParams.get("search"));
    const category = normalizeText(searchParams.get("category"));

    // اگر فرانت هنوز brand می‌فرستد، همان را به manufacturer نگاشت می‌کنیم
    const manufacturer =
      normalizeText(searchParams.get("manufacturer")) ||
      normalizeText(searchParams.get("brand"));

    const type = normalizeText(searchParams.get("type"));
    const stockStatus = normalizeText(searchParams.get("stockStatus"));
    const publishStatus = normalizeText(searchParams.get("publishStatus"));
    const status = normalizeText(searchParams.get("status"));
    const sortBy = normalizeText(searchParams.get("sortBy"));
    const sortOrder = normalizeText(searchParams.get("sortOrder"));

    const filters = [];

    if (search) {
      const safeSearch = escapeRegex(search);

      filters.push({
        $or: [
          { title: { $regex: safeSearch, $options: "i" } },
          { sku: { $regex: safeSearch, $options: "i" } },
          { tags: { $regex: safeSearch, $options: "i" } },
          { shortDescription: { $regex: safeSearch, $options: "i" } },
          { "variants.name": { $regex: safeSearch, $options: "i" } },
          { "variants.sku": { $regex: safeSearch, $options: "i" } },
        ],
      });
    }

    if (category) {
      if (!mongoose.Types.ObjectId.isValid(category)) {
        return NextResponse.json(
          {
            success: false,
            message: "شناسه دسته‌بندی معتبر نیست",
          },
          { status: 400 }
        );
      }

      filters.push({
        category: toObjectId(category),
      });
    }

    if (manufacturer) {
      if (!mongoose.Types.ObjectId.isValid(manufacturer)) {
        return NextResponse.json(
          {
            success: false,
            message: "شناسه برند/سازنده معتبر نیست",
          },
          { status: 400 }
        );
      }

      filters.push({
        manufacturer: toObjectId(manufacturer),
      });
    }

    if (type === "simple") {
      filters.push({
        isVariable: { $ne: true },
      });
    } else if (type === "variable") {
      filters.push({
        isVariable: true,
      });
    }

    if (publishStatus) {
      const allowedPublishStatuses = ["draft", "published", "archived"];

      if (!allowedPublishStatuses.includes(publishStatus)) {
        return NextResponse.json(
          {
            success: false,
            message: "وضعیت انتشار معتبر نیست",
          },
          { status: 400 }
        );
      }

      filters.push({
        publishStatus,
      });
    }

    if (status) {
      const allowedStatuses = ["in_stock", "out_of_stock"];

      if (!allowedStatuses.includes(status)) {
        return NextResponse.json(
          {
            success: false,
            message: "وضعیت موجودی معتبر نیست",
          },
          { status: 400 }
        );
      }

      filters.push({
        status,
      });
    }

    if (stockStatus === "inStock" || stockStatus === "in_stock") {
      filters.push({
        $or: [
          {
            isVariable: { $ne: true },
            stock: { $gt: 0 },
          },
          {
            isVariable: true,
            "variants.stock": { $gt: 0 },
          },
        ],
      });
    } else if (stockStatus === "outOfStock" || stockStatus === "out_of_stock") {
      filters.push({
        $or: [
          {
            isVariable: { $ne: true },
            stock: { $lte: 0 },
          },
          {
            isVariable: true,
            variants: {
              $not: {
                $elemMatch: {
                  stock: { $gt: 0 },
                },
              },
            },
          },
        ],
      });
    }

    const query = filters.length > 0 ? { $and: filters } : {};

    const skip = (page - 1) * limit;
    const sort = getSort(sortBy, sortOrder);

    const [products, total] = await Promise.all([
      Product.find(query)
        .populate({
          path: "category",
          select: "title name slug parent isActive allowProducts",
        })
        .populate({
          path: "manufacturer",
          select: "title name slug logo isActive",
        })
        .sort(sort)
        .skip(skip)
        .limit(limit),

      Product.countDocuments(query),
    ]);

    const items = products.map(normalizeProduct);

    const totalPages = Math.ceil(total / limit) || 1;

    const pagination = {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
      nextPage: page < totalPages ? page + 1 : null,
      prevPage: page > 1 ? page - 1 : null,
    };

    return NextResponse.json({
      success: true,
      message: "لیست محصولات با موفقیت دریافت شد",
      data: {
        items,
        pagination,
      },

      // برای سازگاری مستقیم با فرانت
      items,
      pagination,
    });
  } catch (error) {
    console.error("GET /api/admin/products/bulk-price error:", error);

    return NextResponse.json(
      {
        success: false,
        message:
          process.env.NODE_ENV === "development"
            ? error.message
            : "خطای سرور هنگام دریافت لیست محصولات",
      },
      { status: 500 }
    );
  }
}
