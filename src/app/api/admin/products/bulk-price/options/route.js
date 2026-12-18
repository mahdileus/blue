import { NextResponse } from "next/server";

import connectToDB from "@/configs/db";
import Category from "@/models/Category";
import Manufacturer from "@/models/Manufacturer";
import { authAdmin } from "@/utils/auth-server";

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

function normalizeCategory(category) {
  const id = category?._id;

  return {
    _id: String(id || ""),
    id: String(id || ""),
    title: category?.title || category?.name || "",
    name: category?.name || category?.title || "",
    slug: category?.slug || "",
    parent: category?.parent ? String(category.parent?._id || category.parent) : null,
    isActive:
      typeof category?.isActive === "boolean" ? category.isActive : true,
    allowProducts:
      typeof category?.allowProducts === "boolean"
        ? category.allowProducts
        : true,
  };
}

function normalizeManufacturer(manufacturer) {
  const id = manufacturer?._id;

  return {
    _id: String(id || ""),
    id: String(id || ""),
    title: manufacturer?.title || manufacturer?.name || "",
    name: manufacturer?.name || manufacturer?.title || "",
    slug: manufacturer?.slug || "",
    logo: manufacturer?.logo || "",
    isActive:
      typeof manufacturer?.isActive === "boolean"
        ? manufacturer.isActive
        : true,
  };
}

function buildCategoryQuery({ search, onlyActive, onlyProductable }) {
  const filters = [];

  if (search) {
    const safeSearch = escapeRegex(search);

    filters.push({
      $or: [
        { title: { $regex: safeSearch, $options: "i" } },
        { name: { $regex: safeSearch, $options: "i" } },
        { slug: { $regex: safeSearch, $options: "i" } },
      ],
    });
  }

  if (onlyActive) {
    filters.push({
      $or: [{ isActive: true }, { isActive: { $exists: false } }],
    });
  }

  if (onlyProductable) {
    filters.push({
      $or: [{ allowProducts: true }, { allowProducts: { $exists: false } }],
    });
  }

  return filters.length > 0 ? { $and: filters } : {};
}

function buildManufacturerQuery({ search, onlyActive }) {
  const filters = [];

  if (search) {
    const safeSearch = escapeRegex(search);

    filters.push({
      $or: [
        { title: { $regex: safeSearch, $options: "i" } },
        { name: { $regex: safeSearch, $options: "i" } },
        { slug: { $regex: safeSearch, $options: "i" } },
      ],
    });
  }

  if (onlyActive) {
    filters.push({
      $or: [{ isActive: true }, { isActive: { $exists: false } }],
    });
  }

  return filters.length > 0 ? { $and: filters } : {};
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

    const search = normalizeText(searchParams.get("search"));
    const categorySearch =
      normalizeText(searchParams.get("categorySearch")) || search;
    const manufacturerSearch =
      normalizeText(searchParams.get("manufacturerSearch")) ||
      normalizeText(searchParams.get("brandSearch")) ||
      search;

    const limit = Math.min(
      parsePositiveInt(searchParams.get("limit"), 500),
      1000
    );

    const onlyActive = searchParams.get("onlyActive") !== "false";
    const onlyProductable = searchParams.get("onlyProductable") !== "false";

    const categoryQuery = buildCategoryQuery({
      search: categorySearch,
      onlyActive,
      onlyProductable,
    });

    const manufacturerQuery = buildManufacturerQuery({
      search: manufacturerSearch,
      onlyActive,
    });

    const [categoriesRaw, manufacturersRaw] = await Promise.all([
      Category.find(categoryQuery)
        .select("title name slug parent isActive allowProducts")
        .sort({
          title: 1,
          name: 1,
          createdAt: -1,
        })
        .limit(limit)
        .lean(),

      Manufacturer.find(manufacturerQuery)
        .select("title name slug logo isActive")
        .sort({
          title: 1,
          name: 1,
          createdAt: -1,
        })
        .limit(limit)
        .lean(),
    ]);

    const categories = categoriesRaw.map(normalizeCategory);
    const manufacturers = manufacturersRaw.map(normalizeManufacturer);

    const productTypes = [
      {
        label: "همه محصولات",
        value: "",
      },
      {
        label: "محصول ساده",
        value: "simple",
      },
      {
        label: "محصول متغیر",
        value: "variable",
      },
    ];

    const stockStatuses = [
      {
        label: "همه وضعیت‌های موجودی",
        value: "",
      },
      {
        label: "موجود",
        value: "inStock",
      },
      {
        label: "ناموجود",
        value: "outOfStock",
      },
    ];

    const productStatuses = [
      {
        label: "همه وضعیت‌ها",
        value: "",
      },
      {
        label: "موجود",
        value: "in_stock",
      },
      {
        label: "ناموجود",
        value: "out_of_stock",
      },
    ];

    const publishStatuses = [
      {
        label: "همه وضعیت‌های انتشار",
        value: "",
      },
      {
        label: "منتشر شده",
        value: "published",
      },
      {
        label: "پیش‌نویس",
        value: "draft",
      },
      {
        label: "آرشیو شده",
        value: "archived",
      },
    ];

    const sortFields = [
      {
        label: "آخرین بروزرسانی",
        value: "updatedAt",
      },
      {
        label: "جدیدترین",
        value: "createdAt",
      },
      {
        label: "عنوان",
        value: "title",
      },
      {
        label: "قیمت",
        value: "price",
      },
      {
        label: "قیمت همکار",
        value: "partnerPrice",
      },
      {
        label: "موجودی",
        value: "stock",
      },
      {
        label: "موجودی کل",
        value: "totalStock",
      },
      {
        label: "فروش کل",
        value: "totalSold",
      },
      {
        label: "وضعیت موجودی",
        value: "status",
      },
      {
        label: "وضعیت انتشار",
        value: "publishStatus",
      },
    ];

    const sortOrders = [
      {
        label: "نزولی",
        value: "desc",
      },
      {
        label: "صعودی",
        value: "asc",
      },
    ];

    return NextResponse.json({
      success: true,
      message: "گزینه‌های فیلتر با موفقیت دریافت شد",

      data: {
        categories,
        manufacturers,

        // alias برای سازگاری با فرانت‌هایی که هنوز brand می‌خوانند
        brands: manufacturers,

        filters: {
          productTypes,
          stockStatuses,
          productStatuses,
          publishStatuses,
          sortFields,
          sortOrders,
        },
      },

      // خروجی root برای دسترسی ساده‌تر در فرانت
      categories,
      manufacturers,
      brands: manufacturers,

      productTypes,
      stockStatuses,
      productStatuses,
      publishStatuses,
      sortFields,
      sortOrders,
    });
  } catch (error) {
    console.error("GET /api/admin/products/bulk-price/options error:", error);

    return NextResponse.json(
      {
        success: false,
        message:
          process.env.NODE_ENV === "development"
            ? error.message
            : "خطای سرور هنگام دریافت گزینه‌های فیلتر",
      },
      { status: 500 }
    );
  }
}
