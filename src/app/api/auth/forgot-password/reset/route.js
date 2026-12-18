import connectToDB from "@/configs/db";
import UserModel from "@/models/User";
import { NextResponse } from "next/server";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { createHash } from "node:crypto";

export const runtime = "nodejs";

const COOKIE_NAME = "passwordResetGrant";
const COOKIE_PATH = "/api/auth/forgot-password";

function clearResetCookie(response) {
  response.cookies.set(COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: COOKIE_PATH,
    maxAge: 0,
  });

  return response;
}

function errorResponse(message, status, clearCookie = false) {
  const response = NextResponse.json(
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

  return clearCookie
    ? clearResetCookie(response)
    : response;
}

export async function POST(req) {
  let grantConsumed = false;

  try {
    const body = await req.json();

    // رمز عبور را trim نمی‌کنیم؛ فاصله می‌تواند بخشی از رمز باشد.
    const newPassword =
      typeof body?.newPassword === "string"
        ? body.newPassword
        : "";

    const confirmPassword =
      typeof body?.confirmPassword === "string"
        ? body.confirmPassword
        : "";

    if (!newPassword || !confirmPassword) {
      return errorResponse(
        "رمز عبور جدید و تکرار آن را وارد کنید.",
        400
      );
    }

    if (newPassword.length < 8) {
      return errorResponse(
        "رمز عبور باید حداقل ۸ کاراکتر باشد.",
        400
      );
    }

    // bcrypt فقط تا ۷۲ بایت از رمز را پردازش می‌کند.
    if (Buffer.byteLength(newPassword, "utf8") > 72) {
      return errorResponse(
        "رمز عبور بیش از حد طولانی است؛ رمز کوتاه‌تری انتخاب کنید.",
        400
      );
    }

    if (newPassword !== confirmPassword) {
      return errorResponse(
        "رمز عبور و تکرار آن یکسان نیستند.",
        400
      );
    }

    const cookieValue = req.cookies.get(COOKIE_NAME)?.value;

    const match =
      typeof cookieValue === "string"
        ? /^([a-f0-9]{64})\.([a-f0-9]{64})$/.exec(
            cookieValue
          )
        : null;

    if (!match) {
      return errorResponse(
        "ابتدا کد پیامکی بازیابی رمز را تأیید کنید.",
        401,
        true
      );
    }

    const [, challengeId, resetToken] = match;

    const resetTokenHash = createHash("sha256")
      .update(resetToken)
      .digest("hex");

    await connectToDB();

    const collection = mongoose.connection.db.collection(
      "password_reset_otps"
    );

    const grantFilter = {
      challengeId,
      resetTokenHash,
      verified: true,
      deliveryStatus: "sent",
      resetExpiresAt: { $gt: new Date() },
    };

    const grant = await collection.findOne(grantFilter);

    if (!grant?.userId) {
      return errorResponse(
        "مجوز تغییر رمز منقضی شده یا قبلاً استفاده شده است؛ دوباره کد دریافت کنید.",
        401,
        true
      );
    }

    const user = await UserModel.findOne({
      _id: grant.userId,
      phone: grant.phone,
      isBanned: { $ne: true },
    })
      .select("_id +password")
      .lean();

    if (!user) {
      return errorResponse(
        "تغییر رمز برای این حساب امکان‌پذیر نیست.",
        403,
        true
      );
    }

    const passwordHash = await bcrypt.hash(
      newPassword,
      12
    );

    /*
     * مجوز بعد از آماده‌شدن هش، به‌صورت اتمی مصرف می‌شود.
     * درخواست همزمان با همان مجوز اجازه ادامه ندارد.
     *
     * اگر در این فاصله کد جدید درخواست شده باشد،
     * challengeId تغییر کرده و این عملیات موفق نمی‌شود.
     */
    const consumed = await collection.updateOne(
      {
        _id: grant._id,
        challengeId,
        resetTokenHash,
        userId: user._id,
        verified: true,
        deliveryStatus: "sent",
        resetExpiresAt: { $gt: new Date() },
      },
      {
        $set: {
          resetConsumedAt: new Date(),
          updatedAt: new Date(),
        },
        $unset: {
          resetTokenHash: "",
          resetExpiresAt: "",
        },
      }
    );

    if (consumed.modifiedCount !== 1) {
      return errorResponse(
        "مجوز تغییر رمز معتبر نیست یا مصرف شده است؛ دوباره کد دریافت کنید.",
        409,
        true
      );
    }

    grantConsumed = true;

    const update = {
      $set: {
        password: passwordHash,
      },
    };

    // فقط از فیلدهای موجود در مدل استفاده می‌کنیم.
    if (UserModel.schema.path("refreshTokens")) {
      update.$set.refreshTokens = [];
    }

    if (UserModel.schema.path("authVersion")) {
      update.$inc = {
        authVersion: 1,
      };
    }

    /*
     * شرط رمز قبلی مانع بازنویسی تغییر رمز همزمان می‌شود.
     * findOneAndUpdate برخلاف save، هوک pre-save را اجرا نمی‌کند.
     */
    const updatedUser = await UserModel.findOneAndUpdate(
      {
        _id: user._id,
        phone: grant.phone,
        isBanned: { $ne: true },
        password: user.password ?? null,
      },
      update,
      {
        new: true,
        runValidators: true,
      }
    )
      .select("_id")
      .lean();

    if (!updatedUser) {
      return errorResponse(
        "وضعیت حساب تغییر کرده است؛ برای تغییر رمز دوباره کد دریافت کنید.",
        409,
        true
      );
    }

    const response = NextResponse.json(
      {
        success: true,
        message:
          "رمز عبور با موفقیت تغییر کرد؛ با رمز جدید وارد شوید.",
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );

    clearResetCookie(response);

    // خروج از نشست همین مرورگر
    for (const name of ["token", "refreshToken"]) {
      response.cookies.set(name, "", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 0,
      });
    }

    return response;
  } catch (error) {
    if (error instanceof SyntaxError) {
      return errorResponse(
        "اطلاعات درخواست معتبر نیست.",
        400
      );
    }

    return errorResponse(
      grantConsumed
        ? "ثبت رمز جدید تکمیل نشد؛ برای تلاش مجدد، کد بازیابی جدید دریافت کنید."
        : "تغییر رمز انجام نشد؛ لطفاً دوباره تلاش کنید.",
      500,
      grantConsumed
    );
  }
}