import connectToDB from "@/configs/db";
import UserModel from "@/models/User";
import { validatePhone } from "@/utils/auth-client";
import { NextResponse } from "next/server";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { randomBytes, createHash } from "node:crypto";

export const runtime = "nodejs";

const MAX_ATTEMPTS = 5;
const RESET_GRANT_EXPIRE_MS = 5 * 60 * 1000;

function toEnglishDigits(value) {
  if (value === undefined || value === null) return "";

  return String(value)
    .replace(/[۰-۹]/g, (digit) =>
      String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit))
    )
    .replace(/[٠-٩]/g, (digit) =>
      String("٠١٢٣٤٥٦٧٨٩".indexOf(digit))
    );
}

function errorResponse(message, status) {
  return NextResponse.json(
    {
      success: false,
      message,
    },
    {
      status,
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}

export async function POST(req) {
  try {
    const body = await req.json();

    const phone =
      typeof body?.phone === "string"
        ? toEnglishDigits(body.phone).trim()
        : "";

    const code = toEnglishDigits(body?.code).trim();

    const challengeId =
      typeof body?.challengeId === "string"
        ? body.challengeId.trim()
        : "";

    if (!phone || !validatePhone(phone)) {
      return errorResponse("شماره موبایل معتبر نیست.", 400);
    }

    if (!/^\d{5}$/.test(code)) {
      return errorResponse(
        "کد تأیید باید یک عدد پنج‌رقمی باشد.",
        400
      );
    }

    if (!/^[a-f0-9]{64}$/.test(challengeId)) {
      return errorResponse(
        "درخواست بازیابی معتبر نیست؛ دوباره کد دریافت کنید.",
        400
      );
    }

    await connectToDB();

    const collection = mongoose.connection.db.collection(
      "password_reset_otps"
    );

    /*
     * ثبت اتمی هر تلاش، قبل از بررسی هش.
     * فقط کد ارسال‌شده، منقضی‌نشده و مصرف‌نشده قابل بررسی است.
     */
    const otp = await collection.findOneAndUpdate(
      {
        _id: phone,
        challengeId,
        deliveryStatus: "sent",
        verified: false,
        expiresAt: { $gt: new Date() },
        attempts: { $lt: MAX_ATTEMPTS },
        codeHash: { $type: "string" },
      },
      {
        $inc: {
          attempts: 1,
        },
        $set: {
          updatedAt: new Date(),
        },
      },
      {
        returnDocument: "after",
        includeResultMetadata: false,
      }
    );

    if (!otp) {
      return errorResponse(
        "کد قابل استفاده نیست؛ ممکن است منقضی یا مصرف شده باشد، یا تعداد تلاش‌ها تکمیل شده باشد. دوباره کد دریافت کنید.",
        409
      );
    }

    const isMatch = await bcrypt.compare(
      code,
      otp.codeHash
    );

    if (!isMatch) {
      const attemptsLeft = Math.max(
        0,
        MAX_ATTEMPTS - otp.attempts
      );

      return NextResponse.json(
        {
          success: false,
          message:
            attemptsLeft > 0
              ? "کد واردشده اشتباه است."
              : "تعداد تلاش‌های مجاز تمام شد؛ دوباره کد دریافت کنید.",
          data: {
            attemptsLeft,
          },
        },
        {
          status: attemptsLeft > 0 ? 409 : 429,
          headers: {
            "Cache-Control": "no-store",
          },
        }
      );
    }

    // حساب باید همان حساب موجود در مرحله ارسال باشد.
    if (!otp.userId) {
      return errorResponse(
        "درخواست بازیابی معتبر نیست؛ دوباره شروع کنید.",
        409
      );
    }

    const user = await UserModel.findOne({
      _id: otp.userId,
      phone,
      isBanned: { $ne: true },
    })
      .select("_id")
      .lean();

    if (!user) {
      return errorResponse(
        "بازیابی رمز برای این حساب امکان‌پذیر نیست.",
        403
      );
    }

    /*
     * مجوز مخصوص تغییر رمز:
     * مقدار اصلی فقط در کوکی HttpOnly قرار می‌گیرد.
     * در دیتابیس فقط هش آن ذخیره می‌شود.
     */
    const resetToken = randomBytes(32).toString("hex");

    const resetTokenHash = createHash("sha256")
      .update(resetToken)
      .digest("hex");

    const now = new Date();

    /*
     * مصرف اتمی OTP:
     * اگر دو درخواست همزمان کد صحیح بدهند،
     * فقط یکی اجازه صدور مجوز تغییر رمز خواهد داشت.
     */
    const consumed = await collection.updateOne(
      {
        _id: phone,
        challengeId,
        userId: user._id,
        deliveryStatus: "sent",
        verified: false,
        codeHash: otp.codeHash,
        expiresAt: { $gt: now },
      },
      {
        $set: {
          verified: true,
          verifiedAt: now,
          resetTokenHash,
          resetExpiresAt: new Date(
            now.getTime() + RESET_GRANT_EXPIRE_MS
          ),
          updatedAt: now,
        },
        $unset: {
          codeHash: "",
        },
      }
    );

    if (consumed.modifiedCount !== 1) {
      return errorResponse(
        "این کد مصرف شده یا درخواست تغییر کرده است؛ دوباره کد دریافت کنید.",
        409
      );
    }

    const response = NextResponse.json(
      {
        success: true,
        message:
          "کد تأیید شد؛ اکنون رمز عبور جدید را وارد کنید.",
        data: {
          expiresIn: RESET_GRANT_EXPIRE_MS / 1000,
        },
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );

    response.cookies.set(
      "passwordResetGrant",
      `${challengeId}.${resetToken}`,
      {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        path: "/api/auth/forgot-password",
        maxAge: RESET_GRANT_EXPIRE_MS / 1000,
      }
    );

    return response;
  } catch (error) {
    if (error instanceof SyntaxError) {
      return errorResponse(
        "اطلاعات درخواست معتبر نیست.",
        400
      );
    }

    return errorResponse(
      "بررسی کد انجام نشد؛ لطفاً دوباره تلاش کنید.",
      500
    );
  }
}