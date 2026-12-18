import { setSessionCookies } from "@/lib/auth/cookies";
import connectToDB from "@/configs/db";
import UserModel from "@/models/User";
import {
  createAuthSession,
  hashPassword,
} from "@/utils/auth-server";
import { roles } from "@/utils/constants";
import {
  validateEmail,
  validatePhone,
  validatePassword,
} from "@/utils/auth-client";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(req) {
  try {
    await connectToDB();

    const body = await req.json();
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const phone = typeof body?.phone === "string" ? body.phone.trim() : "";
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = body?.password;

    // 1) اعتبار سنجی نام
    if (!name || name.length < 3) {
      return NextResponse.json(
        { success: false, message: "نام باید حداقل ۳ کاراکتر باشد." },
        { status: 400 }
      );
    }

    // 2) اعتبار سنجی شماره تماس
    if (!phone || !validatePhone(phone)) {
      return NextResponse.json(
        { success: false, message: "شماره موبایل معتبر نیست." },
        { status: 400 }
      );
    }

    // 3) اعتبار سنجی ایمیل (اختیاری)
    if (email && !validateEmail(email)) {
      return NextResponse.json(
        { success: false, message: "ایمیل معتبر نیست." },
        { status: 400 }
      );
    }

    // 4) اعتبار سنجی پسورد
    if (typeof password !== "string" || !validatePassword(password)) {
      return NextResponse.json(
        {
          success: false,
          message: "رمز عبور باید حداقل ۸ کاراکتر و شامل حروف بزرگ، کوچک، عدد و کاراکتر خاص باشد.",
        },
        { status: 400 }
      );
    }

    // 5) جلوگیری از ثبت تکراری
    const query = [{ phone }];
    if (email) query.push({ email });

    const existingUser = await UserModel.findOne({ $or: query });
    if (existingUser) {
      return NextResponse.json(
        { success: false, message: "ایمیل یا شماره موبایل قبلاً ثبت شده است." },
        { status: 409 }
      );
    }

    // 6) هش کردن پسورد
    const hashedPassword = await hashPassword(password);

    // 7) تعیین نقش کاربر و نوع مشتری
    const isFirstUser = (await UserModel.countDocuments()) === 0;
    const role = isFirstUser ? roles.ADMIN : roles.USER;
    const customerType = "NORMAL"; // همه در ابتدا کاربر عادی هستند

    // 8) ایجاد کاربر
    const user = await UserModel.create({
      name,
      email: email || undefined,
      phone,
      password: hashedPassword,
      role,
      customerType,
      partnerStatus: "NONE",
    });

    const session = await createAuthSession(user);

    // 11) پاسخ نهایی
    const response = NextResponse.json(
      {
        success: true,
        message: "ثبت‌نام با موفقیت انجام شد",
        data: {
          _id: user._id,
          name: user.name,
          phone: user.phone,
          role: user.role,
          customerType: user.customerType,
        },
      },
      { status: 201 }
    );

    setSessionCookies(response, session);

    return response;
  } catch (err) {
    console.error("Signup Error ->", err);
    return NextResponse.json(
      { success: false, message: "خطا در سرور" },
      { status: 500 }
    );
  }
}
