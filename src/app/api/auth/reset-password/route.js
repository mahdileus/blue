import connectToDB from "@/configs/db";
import UserModel from "@/models/User";
import OtpModel from "@/models/Otp";
import { hashPassword } from "@/utils/auth-server";
import { validatePhone, validatePassword } from "@/utils/auth-client";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";

export async function PUT(req) {
  try {
    await connectToDB();

    const { phone, code, newPassword } = await req.json();

    // validate phone
    if (!phone || !validatePhone(phone)) {
      return NextResponse.json(
        { success: false, message: "شماره موبایل معتبر نیست." },
        { status: 400 }
      );
    }

    // validate otp
    if (!code || !/^\d{5}$/.test(String(code))) {
      return NextResponse.json(
        { success: false, message: "کد وارد شده معتبر نیست." },
        { status: 400 }
      );
    }

    // validate password
    if (!validatePassword(newPassword)) {
      return NextResponse.json(
        { success: false, message: "رمز عبور باید حداقل 8 کاراکتر باشد." },
        { status: 400 }
      );
    }

    const normalizedPhone = phone.trim();

    // find OTP by phone
    const otp = await OtpModel.findOne({
      phone: normalizedPhone,
    });

    if (!otp) {
      return NextResponse.json(
        { success: false, message: "کد اشتباه است." },
        { status: 409 }
      );
    }

    // check expire
    if (otp.expiresAt < new Date()) {
      return NextResponse.json(
        { success: false, message: "کد منقضی شده است." },
        { status: 410 }
      );
    }

    const isMatch = await bcrypt.compare(String(code), otp.codeHash);
    if (!isMatch) {
      return NextResponse.json(
        { success: false, message: "کد اشتباه است." },
        { status: 409 }
      );
    }

    // find user
    const user = await UserModel.findOne({ phone: normalizedPhone });

    if (!user) {
      return NextResponse.json(
        { success: false, message: "کاربر یافت نشد." },
        { status: 404 }
      );
    }

    // hash password
    const hashedPassword = await hashPassword(newPassword);
    user.password = hashedPassword;

    await user.save();

    // delete used otp
    await OtpModel.deleteOne({ _id: otp._id });

    return NextResponse.json(
      {
        success: true,
        message: "رمز عبور با موفقیت تغییر یافت.",
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Reset Password Error ->", error);

    return NextResponse.json(
      {
        success: false,
        message: "خطای سرور",
        error: error.message,
      },
      { status: 500 }
    );
  }
}
