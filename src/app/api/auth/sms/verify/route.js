import { setSessionCookies } from "@/lib/auth/cookies";
import connectToDB from "@/configs/db";
import OtpModel from "@/models/Otp";
import UserModel from "@/models/User";
import { validatePhone } from "@/utils/auth-client";
import {
  createAuthSession,
} from "@/utils/auth-server";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";

function toEnglishDigits(value) {
  if (value === undefined || value === null) return "";

  return String(value)
    .replace(/[۰-۹]/g, (digit) => "۰۱۲۳۴۵۶۷۸۹".indexOf(digit))
    .replace(/[٠-٩]/g, (digit) => "٠١٢٣٤٥٦٧٨٩".indexOf(digit));
}

export const runtime = "nodejs";

export async function POST(req) {
  try {
    await connectToDB();

    const body = await req.json();

    const normalizedPhone = toEnglishDigits(body?.phone).trim();
    const normalizedCode = toEnglishDigits(body?.code).trim();
    const normalizedName =
      typeof body?.name === "string" ? body.name.trim() : "";

    // بررسی وجود شماره و کد
    if (!normalizedPhone || !normalizedCode) {
      return NextResponse.json(
        {
          success: false,
          message: "شماره موبایل یا کد تأیید وارد نشده است.",
        },
        { status: 400 }
      );
    }

    // اعتبارسنجی شماره موبایل
    if (!validatePhone(normalizedPhone)) {
      return NextResponse.json(
        {
          success: false,
          message: "شماره موبایل معتبر نیست.",
        },
        { status: 400 }
      );
    }

    // کد ارسالی در سیستم پنج‌رقمی است
    if (!/^\d{5}$/.test(normalizedCode)) {
      return NextResponse.json(
        {
          success: false,
          message: "کد تأیید باید یک عدد پنج‌رقمی باشد.",
        },
        { status: 400 }
      );
    }

    /*
     * اگر codeHash در مدل دارای select: false باشد،
     * استفاده از +codeHash ضروری است.
     *
     * اگر select: false نیز حذف شده باشد، این کوئری همچنان
     * فیلد codeHash را صریحاً درخواست می‌کند.
     */
    const otp = await OtpModel.findOne({
      phone: normalizedPhone,
    }).select("+codeHash");

    if (!otp || !otp.codeHash) {
      return NextResponse.json(
        {
          success: false,
          message: "کد تأیید منقضی شده یا یافت نشد.",
        },
        { status: 409 }
      );
    }

    // جلوگیری از استفاده مجدد از OTP تأییدشده
    if (otp.verified) {
      await OtpModel.deleteMany({
        phone: normalizedPhone,
      });

      return NextResponse.json(
        {
          success: false,
          message: "این کد قبلاً استفاده شده است.",
        },
        { status: 409 }
      );
    }

    // بررسی تاریخ انقضا
    const expiresAt = new Date(otp.expiresAt).getTime();

    if (!expiresAt || Number.isNaN(expiresAt) || expiresAt <= Date.now()) {
      await OtpModel.deleteMany({
        phone: normalizedPhone,
      });

      return NextResponse.json(
        {
          success: false,
          message: "کد تأیید منقضی شده است.",
        },
        { status: 410 }
      );
    }

    // مقایسه کد واردشده با هش ذخیره‌شده
    const isMatch = await bcrypt.compare(
      normalizedCode,
      String(otp.codeHash)
    );

    if (!isMatch) {
      return NextResponse.json(
        {
          success: false,
          message: "کد واردشده اشتباه است.",
        },
        { status: 409 }
      );
    }

    // ثبت کاربر جدید یا دریافت کاربر موجود
    let user = await UserModel.findOne({
      phone: normalizedPhone,
    });

    if (user?.isBanned) {
      await OtpModel.deleteMany({
        phone: normalizedPhone,
      });

      return NextResponse.json(
        {
          success: false,
          message: "حساب کاربری شما مسدود شده است.",
        },
        { status: 403 }
      );
    }

    if (!user) {
      const usersCount = await UserModel.countDocuments({});
      const isFirstUser = usersCount === 0;

      user = await UserModel.create({
        phone: normalizedPhone,
        name: normalizedName || "کاربر",
        email: typeof body?.email === "string" && body.email.trim() ? body.email.trim().toLowerCase() : undefined,
        role: isFirstUser ? "ADMIN" : "USER",
        customerType: "NORMAL",
      });

    }

    const session = await createAuthSession(user);

    /*
     * حذف OTP پس از تکمیل عملیات کاربر و ذخیره Refresh Token.
     * از این لحظه کد دیگر قابل استفاده نیست.
     */
    await OtpModel.deleteMany({
      phone: normalizedPhone,
    });

    const response = NextResponse.json(
      {
        success: true,
        message: "حساب کاربری با موفقیت تأیید شد.",
        data: {
          _id: user._id,
          phone: user.phone,
          name: user.name,
          role: user.role,
          customerType: user.customerType || "NORMAL",
        },
      },
      { status: 201 }
    );

    setSessionCookies(response, session);

    return response;
  } catch (error) {
    console.error("POST /api/auth/sms/verify error ->", error);

    return NextResponse.json(
      {
        success: false,
        message: "خطای داخلی سرور.",
      },
      { status: 500 }
    );
  }
}
