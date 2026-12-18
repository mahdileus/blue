import { NextResponse } from "next/server";
import mongoose from "mongoose";
import Category from "@/models/Category";
import CategoryProperty from "@/models/CategoryProperty";
import { authAdmin } from "@/utils/auth-server";
import connectToDB from "@/configs/db";

function parseBoolean(value, fallback = false) {
  if (typeof value === "boolean") return value;
  if (typeof value === "string") {
    if (value === "true") return true;
    if (value === "false") return false;
  }
  return fallback;
}

function normalizeString(value) {
  return typeof value === "string" ? value.trim() : "";
}

function normalizeSlug(value) {
  return normalizeString(value).toLowerCase();
}

function normalizeOptions(valueType, options) {
  if (valueType !== "select") return [];
  if (!Array.isArray(options)) return [];
  return [...new Set(options.map((item) => normalizeString(item)).filter(Boolean))];
}

function normalizeSortOrder(value) {
  const num = Number(value);
  return Number.isFinite(num) ? num : 0;
}

async function validatePayload(payload, currentId) {
  const name = normalizeString(payload.name);
  const slug = normalizeSlug(payload.slug);
  const category = normalizeString(payload.category);
  const kind = normalizeString(payload.kind);
  const valueType = normalizeString(payload.valueType) || "text";
  const unit = normalizeString(payload.unit);
  const isRequired = parseBoolean(payload.isRequired, false);
  const isFilterable = parseBoolean(payload.isFilterable, false);
  const isMultiple = valueType === "select" ? parseBoolean(payload.isMultiple, false) : false;
  const appliesToChildren = parseBoolean(payload.appliesToChildren, false);
  const isActive = parseBoolean(payload.isActive, true);
  const sortOrder = normalizeSortOrder(payload.sortOrder);
  const options = normalizeOptions(valueType, payload.options);

  if (!name) throw new Error("نام ویژگی الزامی است");
  if (!slug) throw new Error("اسلاگ ویژگی الزامی است");
  if (!mongoose.Types.ObjectId.isValid(category)) throw new Error("دسته‌بندی نامعتبر است");

  if (!["attribute", "variant"].includes(kind)) {
    throw new Error("نوع ویژگی نامعتبر است");
  }

  if (!["text", "number", "boolean", "select"].includes(valueType)) {
    throw new Error("نوع مقدار نامعتبر است");
  }

  if (valueType === "select" && options.length === 0) {
    throw new Error("برای فیلدهای select باید حداقل یک گزینه وارد شود");
  }

  if (kind === "variant" && valueType === "boolean") {
    throw new Error("ویژگی متغیر نمی‌تواند از نوع boolean باشد");
  }

  if (isFilterable && kind !== "attribute") {
    throw new Error("فقط ویژگی‌های attribute می‌توانند قابل فیلتر باشند");
  }

  const categoryExists = await Category.exists({ _id: category });
  if (!categoryExists) {
    throw new Error("دسته‌بندی انتخاب‌شده وجود ندارد");
  }

  const duplicate = await CategoryProperty.exists({
    category,
    slug,
    _id: { $ne: currentId },
  });

  if (duplicate) {
    throw new Error("این اسلاگ قبلاً برای این دسته ثبت شده است");
  }

  return {
    name,
    slug,
    category,
    kind,
    valueType,
    isRequired,
    isFilterable,
    isMultiple,
    appliesToChildren,
    unit,
    options,
    sortOrder,
    isActive,
  };
}

export async function GET(_request, { params }) {
  try {
    const admin = await authAdmin();
    if (!admin) {
      return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });
    }

    await connectToDB();

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ ok: false, message: "شناسه نامعتبر است" }, { status: 400 });
    }

    const item = await CategoryProperty.findById(id)
      .populate("category", "name title slug parent")
      .lean();

    if (!item) {
      return NextResponse.json({ ok: false, message: "ویژگی پیدا نشد" }, { status: 404 });
    }

    return NextResponse.json({ ok: true, item });
  } catch (error) {
    return NextResponse.json(
      { ok: false, message: error.message || "خطا در دریافت ویژگی" },
      { status: 400 }
    );
  }
}

export async function PUT(request, { params }) {
  try {
    const admin = await authAdmin();
    if (!admin) {
      return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });
    }

    await connectToDB();

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ ok: false, message: "شناسه نامعتبر است" }, { status: 400 });
    }

    const exists = await CategoryProperty.findById(id);
    if (!exists) {
      return NextResponse.json({ ok: false, message: "ویژگی پیدا نشد" }, { status: 404 });
    }

    const body = await request.json();
    const payload = await validatePayload(body, id);

    await CategoryProperty.findByIdAndUpdate(id, payload, {
      new: true,
      runValidators: true,
    });

    const item = await CategoryProperty.findById(id)
      .populate("category", "name title slug parent")
      .lean();

    return NextResponse.json({ ok: true, item });
  } catch (error) {
    return NextResponse.json(
      { ok: false, message: error.message || "خطا در ویرایش ویژگی" },
      { status: 400 }
    );
  }
}

export async function DELETE(_request, { params }) {
  try {
    const admin = await authAdmin();
    if (!admin) {
      return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });
    }

    await connectToDB();

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ ok: false, message: "شناسه نامعتبر است" }, { status: 400 });
    }

    const deleted = await CategoryProperty.findByIdAndDelete(id);

    if (!deleted) {
      return NextResponse.json({ ok: false, message: "ویژگی پیدا نشد" }, { status: 404 });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { ok: false, message: error.message || "خطا در حذف ویژگی" },
      { status: 400 }
    );
  }
}
