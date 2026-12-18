import { NextResponse } from "next/server";
import mongoose from "mongoose";
import Category from "@/models/Category";
import CategoryProperty from "@/models/CategoryProperty";
import { authAdmin } from "@/utils/auth-server";
import connectToDB from "@/configs/db";

// Helper Functions
function parseBoolean(value, fallback = false) {
  if (typeof value === "boolean") return value;
  if (value === "true") return true;
  if (value === "false") return false;
  return fallback;
}

function normalizeString(value) {
  return typeof value === "string" ? value.trim() : "";
}

async function validatePayload(payload, currentId = null) {
  const name = normalizeString(payload.name);
  const slug = normalizeString(payload.slug).toLowerCase();
  const category = normalizeString(payload.category);
  const kind = normalizeString(payload.kind); // attribute | variant
  const valueType = normalizeString(payload.valueType) || "text";
  const unit = normalizeString(payload.unit);
  const isRequired = parseBoolean(payload.isRequired, false);
  const isFilterable = parseBoolean(payload.isFilterable, false);
  const appliesToChildren = parseBoolean(payload.appliesToChildren, false);
  const isActive = parseBoolean(payload.isActive, true);
  const sortOrder = Number(payload.sortOrder) || 0;
  const isMultiple = parseBoolean(payload.isMultiple, false);


  // 1. الزامی‌ها
  if (!name || !slug) throw new Error("نام و اسلاگ ویژگی الزامی است");
  if (!mongoose.Types.ObjectId.isValid(category)) throw new Error("دسته‌بندی نامعتبر است");
  if (!["attribute", "variant"].includes(kind)) throw new Error("نوع ویژگی نامعتبر است");
  
  // 2. منطق نوع مقدار
  if (!["text", "number", "boolean", "select"].includes(valueType)) {
    throw new Error("نوع مقدار نامعتبر است");
  }

  // 3. منطق گزینه‌ها (Options)
  let options = [];
  if (valueType === "select") {
    if (!Array.isArray(payload.options) || payload.options.filter(Boolean).length === 0) {
      throw new Error("برای فیلد select وارد کردن گزینه‌ها الزامی است");
    }
    options = [...new Set(payload.options.map(o => String(o).trim()).filter(Boolean))];
  }

  // 4. محدودیت‌های مدل (Logic Constraints)
  if (kind === "variant" && valueType === "boolean") {
    throw new Error("ویژگی از نوع متغیر (Variant) نمی‌تواند Boolean باشد");
  }
  if (isFilterable && kind !== "attribute") {
    throw new Error("فقط ویژگی‌های معمولی (Attribute) می‌توانند قابل فیلتر باشند");
  }

  // 5. چک کردن وجود دسته
  const categoryExists = await Category.exists({ _id: category });
  if (!categoryExists) throw new Error("دسته‌بندی انتخاب‌شده وجود ندارد");

  // 6. چک کردن تکراری نبودن اسلاگ در آن دسته
  const duplicateFilter = { category, slug };
  if (currentId) duplicateFilter._id = { $ne: currentId };
  const duplicate = await CategoryProperty.exists(duplicateFilter);
  if (duplicate) throw new Error("این اسلاگ قبلاً برای این دسته ثبت شده است");

  return {
    name, slug, category, kind, valueType, isRequired,
    isFilterable, appliesToChildren, unit, options, isMultiple, sortOrder, isActive
  };
}

export async function GET(request) {
  try {
    const admin = await authAdmin();
    if (!admin) return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });

    await connectToDB();
    const { searchParams } = new URL(request.url);

    const category = searchParams.get("category");
    const kind = searchParams.get("kind");
    const q = searchParams.get("q");
    const isActive = searchParams.get("isActive");

    const filter = {};
    if (category && mongoose.Types.ObjectId.isValid(category)) filter.category = category;
    if (kind) filter.kind = kind;
    if (isActive !== null) filter.isActive = isActive === "true";
    if (q) {
      filter.$or = [
        { name: { $regex: q, $options: "i" } },
        { slug: { $regex: q, $options: "i" } },
      ];
    }

    const items = await CategoryProperty.find(filter)
      .populate("category", "title slug")
      .sort({ sortOrder: 1, name: 1 })
      .lean();

    return NextResponse.json({ success: true, data: items });
  } catch (error) {
    return NextResponse.json({ success: false, message: error.message }, { status: 400 });
  }
}

export async function POST(request) {
  try {
    const admin = await authAdmin();
    if (!admin) return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });

    await connectToDB();
    const body = await request.json();
    const payload = await validatePayload(body);

    const created = await CategoryProperty.create(payload);
    
    return NextResponse.json({ success: true, data: created }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ success: false, message: error.message }, { status: 400 });
  }
}
