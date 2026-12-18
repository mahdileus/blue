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

    // 1) بررسی وجود شماره و کد
    if (!normalizedPhone || !normalizedCode) {
      return NextResponse.json(
        {
          success: false,
          message: "شماره موبایل یا کد تأیید وارد نشده است.",
        },
        { status: 400 }
      );
    }

    // 2) اعتبارسنجی شماره موبایل
    if (!validatePhone(normalizedPhone)) {
      return NextResponse.json(
        {
          success: false,
          message: "شماره موبایل معتبر نیست.",
        },
        { status: 400 }
      );
    }

    // کدهای ارسالی پنج‌رقمی هستند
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
     * +codeHash باعث می‌شود حتی اگر codeHash در مدل Otp
     * دارای select: false باشد، برای bcrypt.compare دریافت شود.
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

    // 3) بررسی انقضای کد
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

    // 4) مقایسه امن کد واردشده با هش ذخیره‌شده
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

    // 5) بررسی کاربر
    const user = await UserModel.findOne({
      phone: normalizedPhone,
    });

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          message: "کاربری با این شماره یافت نشد. ابتدا ثبت‌نام کنید.",
        },
        { status: 404 }
      );
    }

    if (user.isBanned) {
      return NextResponse.json(
        {
          success: false,
          message: "حساب کاربری شما مسدود شده است.",
        },
        { status: 403 }
      );
    }

    const session = await createAuthSession(user);

    // 7) حذف OTP فقط پس از ورود موفق
    await OtpModel.deleteMany({
      phone: normalizedPhone,
    });

    const response = NextResponse.json(
      {
        success: true,
        message: "ورود با موفقیت انجام شد.",
        data: {
          _id: user._id,
          phone: user.phone,
          name: user.name,
          role: user.role,
          customerType: user.customerType || "NORMAL",
        },
      },
      { status: 200 }
    );

    setSessionCookies(response, session);

    return response;
  } catch (error) {
    console.error("POST /api/auth/sms/verify/login error ->", error);

    return NextResponse.json(
      {
        success: false,
        message: "خطای داخلی سرور.",
      },
      { status: 500 }
    );
  }
}
