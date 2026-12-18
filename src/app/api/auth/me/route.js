import UserModel from "@/models/User";
import connectToDB from "@/configs/db";
import { getRefreshedAuthUser } from "@/utils/auth-server";
import { setAccessCookie } from "@/lib/auth/cookies";
import { isAuthRequestAllowed } from "@/lib/auth/request";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

// --- هلپرها ---

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function normalizePersianDigits(value = "") {
  return String(value)
    .replace(/[۰-۹]/g, (digit) => "۰۱۲۳۴۵۶۷۸۹".indexOf(digit))
    .replace(/[٠-٩]/g, (digit) => "٠١٢٣٤٥٦٧٨٩".indexOf(digit));
}

function validateIranNationalCode(input) {
  const code = normalizePersianDigits(input).replace(/\D/g, "").trim();
  if (!code) return true;
  if (code.length !== 10) return false;
  if (/^(\d)\1{9}$/.test(code)) return false;
  const checkDigit = Number(code[9]);
  const sum = code.split("").slice(0, 9).reduce((acc, digit, index) => acc + Number(digit) * (10 - index), 0);
  const remainder = sum % 11;
  return remainder < 2 ? checkDigit === remainder : checkDigit === 11 - remainder;
}

/**
 * تبدیل مدل دیتابیس به آبجکت مورد نیاز فرانت‌اند
 * فیلدهای جدید سیستم همکاری اضافه شدند
 */
function serializeUser(user) {
  if (!user) return null;
  return {
    _id: user._id?.toString(),
    name: user.name || "",
    email: user.email || "",
    phone: user.phone || "",
    idCard: user.idCard || "",
    avatar: user.avatar || "",
    role: user.role || "USER",
    customerType: user.customerType || "NORMAL", // اضافه شده برای سیستم همکار
    partnerStatus: user.partnerStatus || "NONE", // اضافه شده برای سیستم همکار
  };
}

/**
 * منطق احراز هویت هوشمند:
 * اگر توکن اکسپایر شده باشد، تلاش می‌کند با استفاده از Refresh Token آن را تمدید کند.
 */
async function getAuthenticatedUser() {
  const auth = await getRefreshedAuthUser();
  if (!auth) return {
    error: NextResponse.json(
      { success: false, isAuthenticated: false, message: "نیاز به ورود مجدد" },
      { status: 401, headers: { "Cache-Control": "private, no-store" } },
    )
  };
  if (auth.accessToken) setAccessCookie(await cookies(), auth.accessToken);
  return { user: auth.user };
}

// --- متدهای API ---

export async function GET() {
  try {
    await connectToDB();

    const { user, error } = await getAuthenticatedUser();
    if (error) return error;

    return NextResponse.json({
      success: true,
      isAuthenticated: true,
      message: "اطلاعات کاربر دریافت شد",
      data: serializeUser(user),
    }, { headers: { "Cache-Control": "private, no-store", Vary: "Cookie" } });
  } catch (err) {
    console.error("GET /auth/me error ->", err);
    return NextResponse.json({ success: false, message: "خطای سرور" }, { status: 500 });
  }
}

export async function PATCH(req) {
  try {
    if (!isAuthRequestAllowed(req)) return NextResponse.json({ success: false, message: "مبدأ درخواست مجاز نیست" }, { status: 403 });
    await connectToDB();

    const { user, error } = await getAuthenticatedUser();
    if (error) return error;

    const body = await req.json();
    const { name, email, idCard, avatar } = body || {};
    const updateData = {};

    // اعتبارسنجی و نرمال‌سازی نام
    if (typeof name !== "undefined") {
      const normalizedName = String(name).trim();
      if (!normalizedName || normalizedName.length < 3) {
        return NextResponse.json({ success: false, message: "نام نامعتبر است" }, { status: 422 });
      }
      updateData.name = normalizedName;
    }

    // اعتبارسنجی و چک کردن تکراری نبودن ایمیل
    if (typeof email !== "undefined") {
      const normalizedEmail = String(email).trim().toLowerCase();
      if (normalizedEmail && !validateEmail(normalizedEmail)) {
        return NextResponse.json({ success: false, message: "ایمیل معتبر نیست" }, { status: 422 });
      }
      if (normalizedEmail) {
        const existingEmail = await UserModel.findOne({ email: normalizedEmail, _id: { $ne: user._id } }).lean();
        if (existingEmail) return NextResponse.json({ success: false, message: "این ایمیل قبلاً ثبت شده" }, { status: 409 });
      }
      updateData.email = normalizedEmail;
    }

    // اعتبارسنجی کد ملی
    if (typeof idCard !== "undefined") {
      const normalizedIdCard = normalizePersianDigits(idCard).replace(/\D/g, "");
      if (normalizedIdCard && !validateIranNationalCode(normalizedIdCard)) {
        return NextResponse.json({ success: false, message: "کد ملی معتبر نیست" }, { status: 422 });
      }
      if (normalizedIdCard) {
        const existingId = await UserModel.findOne({ idCard: normalizedIdCard, _id: { $ne: user._id } }).lean();
        if (existingId) return NextResponse.json({ success: false, message: "این کد ملی قبلاً ثبت شده" }, { status: 409 });
      }
      updateData.idCard = normalizedIdCard;
    }

    if (typeof avatar !== "undefined") {
      updateData.avatar = avatar ? String(avatar).trim() : "";
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ success: false, message: "داده‌ای ارسال نشده" }, { status: 400 });
    }

    const updatedUser = await UserModel.findByIdAndUpdate(
      user._id,
      { $set: updateData },
      {
        new: true,
        runValidators: true,
        select: "_id name email phone idCard avatar role customerType partnerStatus",
      }
    ).lean();

    return NextResponse.json({
      success: true,
      message: "اطلاعات با موفقیت به‌روزرسانی شد",
      data: serializeUser(updatedUser),
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (err) {
    console.error("PATCH /auth/me error ->", err);
    return NextResponse.json({ success: false, message: "خطای سرور" }, { status: 500 });
  }
}

export async function PUT(req) {
  return PATCH(req);
}
