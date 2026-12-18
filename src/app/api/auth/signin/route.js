import { setSessionCookies } from "@/lib/auth/cookies";
import {
  createAuthSession,
  verifyPassword,
} from "@/utils/auth-server";

import {
  validateEmail,
  validatePhone,
} from "@/utils/auth-client";

import UserModel from "@/models/User";
import connectToDB from "@/configs/db";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(req) {
  try {
    await connectToDB();

    const body = await req.json();
    const raw = typeof body?.phoneOrEmail === "string" ? body.phoneOrEmail.trim() : "";
    const password = body?.password;

    // 1) بررسی ورودی‌های خالی
    if (!raw || typeof password !== "string" || !password) {
      return NextResponse.json(
        { success: false, message: "نام کاربری یا رمز عبور را وارد کنید" },
        { status: 400 }
      );
    }

    // 2) تعیین نوع ورودی و اعتبارسنجی
    const isEmail = validateEmail(raw);
    const isPhone = validatePhone(raw);

    if (!isEmail && !isPhone) {
      return NextResponse.json(
        { success: false, message: "فرمت ایمیل یا شماره موبایل صحیح نیست" },
        { status: 400 }
      );
    }

    const email = isEmail ? raw.toLowerCase() : null;
    const phone = isPhone ? raw : null;

    // 3) پیدا کردن کاربر (Password در مدل بصورت پیش‌فرض select: false است)
    const user = await UserModel.findOne({
      $or: [
        ...(email ? [{ email }] : []),
        ...(phone ? [{ phone }] : []),
      ],
    }).select("+password");

    if (!user) {
      return NextResponse.json(
        { success: false, message: "کاربری با این مشخصات یافت نشد" },
        { status: 404 }
      );
    }

    // 4) بررسی مسدود بودن (Banned)
    if (user.isBanned) {
      return NextResponse.json(
        { success: false, message: "دسترسی شما به سایت مسدود شده است" },
        { status: 403 }
      );
    }

    // 5) بررسی رمز عبور
    const isCorrect = await verifyPassword(password, user.password);
    if (!isCorrect) {
      return NextResponse.json(
        { success: false, message: "رمز عبور اشتباه است" },
        { status: 401 }
      );
    }

    const session = await createAuthSession(user);

    // 8) پاسخ و تنظیم کوکی‌ها
    const response = NextResponse.json({
      success: true,
      message: "خوش آمدید",
      data: {
        _id: user._id,
        name: user.name,
        phone: user.phone,
        role: user.role,
        customerType: user.customerType,
        partnerStatus: user.partnerStatus,
      },
    });

    setSessionCookies(response, session);

    return response;
  } catch (err) {
    console.error("POST /api/auth/signin error ->", err);
    return NextResponse.json(
      { success: false, message: "خطای سرور" },
      { status: 500 }
    );
  }
}
