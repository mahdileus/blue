import connectToDB from "@/configs/db";
import UserModel from "@/models/User";
import { validatePhone } from "@/utils/auth-client";
import { NextResponse } from "next/server";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { randomInt, randomBytes } from "node:crypto";

export const runtime = "nodejs";

const RESEND_INTERVAL_MS = 60 * 1000;
const EXPIRE_MS = 5 * 60 * 1000;
const CLEANUP_MS = 24 * 60 * 60 * 1000;

const SMS_URL =
  "https://rest.payamak-panel.com/api/SendSMS/BaseServiceNumber";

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

function successResponse(challengeId) {
  return NextResponse.json(
    {
      success: true,
      message:
        "اگر حساب فعالی با این شماره وجود داشته باشد، کد بازیابی ارسال می‌شود.",
      data: {
        challengeId,
        expiresIn: EXPIRE_MS / 1000,
        retryAfter: RESEND_INTERVAL_MS / 1000,
      },
    },
    {
      status: 201,
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}

export async function POST(req) {
  let collection;
  let phone;
  let challengeId;

  try {
    const body = await req.json();

    phone =
      typeof body?.phone === "string"
        ? toEnglishDigits(body.phone).trim()
        : "";

    if (!phone || !validatePhone(phone)) {
      return NextResponse.json(
        {
          success: false,
          message: "شماره موبایل معتبر نیست.",
        },
        { status: 400 }
      );
    }

    const username = process.env.MELIPAYAMAK_USER;
    const password = process.env.MELIPAYAMAK_PASSWORD;

    const bodyId =
      process.env.MELIPAYAMAK_FORGOT_BODY_ID ||
      process.env.MELIPAYAMAK_BODY_ID ||
      "316545";

    if (!username || !password) {
      return NextResponse.json(
        {
          success: false,
          message: "سرویس ارسال پیامک تنظیم نشده است.",
        },
        { status: 503 }
      );
    }

    await connectToDB();

    // کالکشن مستقل؛ بدون تغییر مدل Otp یا User
    collection = mongoose.connection.db.collection(
      "password_reset_otps"
    );

    // پاک‌سازی رکوردهای قدیمی؛ اعتبار کد جداگانه بررسی خواهد شد.
    await collection.createIndex(
      { cleanupAt: 1 },
      { expireAfterSeconds: 0 }
    );

    const now = new Date();

    // تولید کد با مولد تصادفی امن
    const code = String(randomInt(10000, 100000));
    const codeHash = await bcrypt.hash(code, 10);

    challengeId = randomBytes(32).toString("hex");

    /*
     * رزرو اتمی ارسال:
     * _id همان شماره موبایل است و به‌صورت پیش‌فرض یکتا است.
     * درخواست همزمان یا زودتر از ۶۰ ثانیه، خطای تکراری می‌گیرد.
     */
    try {
      await collection.updateOne(
        {
          _id: phone,
          nextSendAt: { $lte: now },
        },
        {
          $set: {
            phone,
            challengeId,
            codeHash,
            expiresAt: new Date(now.getTime() + EXPIRE_MS),
            nextSendAt: new Date(
              now.getTime() + RESEND_INTERVAL_MS
            ),
            cleanupAt: new Date(now.getTime() + CLEANUP_MS),
            attempts: 0,
            verified: false,
            deliveryStatus: "pending",
            userId: null,
            updatedAt: now,
          },
          $setOnInsert: {
            createdAt: now,
          },
        },
        { upsert: true }
      );
    } catch (error) {
      if (error?.code !== 11000) throw error;

      const current = await collection.findOne(
        { _id: phone },
        { projection: { nextSendAt: 1 } }
      );

      const secondsLeft = Math.max(
        1,
        Math.ceil(
          (new Date(current?.nextSendAt || Date.now()).getTime() -
            Date.now()) /
            1000
        )
      );

      return NextResponse.json(
        {
          success: false,
          message: `لطفاً ${secondsLeft} ثانیه دیگر برای دریافت کد جدید صبر کنید.`,
          data: {
            retryAfter: secondsLeft,
          },
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(secondsLeft),
            "Cache-Control": "no-store",
          },
        }
      );
    }

    const user = await UserModel.findOne({ phone })
      .select("_id isBanned")
      .lean();

    // پاسخ عمومی برای جلوگیری از افشای وجود حساب
    if (!user || user.isBanned) {
      await collection.updateOne(
        { _id: phone, challengeId },
        {
          $set: {
            deliveryStatus: "unavailable",
            updatedAt: new Date(),
          },
          $unset: {
            codeHash: "",
          },
        }
      );

      return successResponse(challengeId);
    }

    await collection.updateOne(
      { _id: phone, challengeId },
      {
        $set: {
          userId: user._id,
        },
      }
    );

    const smsParams = new URLSearchParams({
      username,
      password,
      to: phone,
      bodyId,
      text: code,
    });

    const smsResponse = await fetch(SMS_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
      },
      body: smsParams.toString(),
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });

    const rawResponse = await smsResponse.text();

    let data = null;

    try {
      data = rawResponse ? JSON.parse(rawResponse) : null;
    } catch {
      data = null;
    }

    const retStatus = Number(data?.RetStatus);
    const returnValue = String(data?.Value ?? "").trim();

    // مطابق الگوی ارسال فعلی پروژه
    const isSuccess =
      smsResponse.ok &&
      retStatus === 1 &&
      /^\d+$/.test(returnValue) &&
      Number(returnValue) > 20;

    if (!isSuccess) {
      // بدون چاپ شماره، کد پیامک یا اطلاعات محرمانه
      console.error("Forgot-password SMS rejected:", {
        httpStatus: smsResponse.status,
        retStatus,
      });

      throw new Error("SMS_SEND_FAILED");
    }

    const result = await collection.updateOne(
      {
        _id: phone,
        challengeId,
        deliveryStatus: "pending",
      },
      {
        $set: {
          deliveryStatus: "sent",
          updatedAt: new Date(),
        },
      }
    );

    if (result.matchedCount !== 1) {
      throw new Error("RESET_REQUEST_CHANGED");
    }

    return successResponse(challengeId);
  } catch (error) {
    // کد مربوط به ارسال ناموفق نباید قابل تأیید باشد.
    if (collection && phone && challengeId) {
      await collection
        .updateOne(
          { _id: phone, challengeId },
          {
            $set: {
              deliveryStatus: "failed",
              updatedAt: new Date(),
            },
            $unset: {
              codeHash: "",
            },
          }
        )
        .catch(() => {});
    }

    const invalidBody = error instanceof SyntaxError;
    const smsFailure =
      error?.message === "SMS_SEND_FAILED" ||
      error?.name === "TimeoutError" ||
      error?.name === "AbortError";

    return NextResponse.json(
      {
        success: false,
        message: invalidBody
          ? "اطلاعات درخواست معتبر نیست."
          : smsFailure
          ? "ارسال پیامک انجام نشد؛ لطفاً کمی بعد دوباره تلاش کنید."
          : "درخواست بازیابی رمز انجام نشد؛ دوباره تلاش کنید.",
      },
      {
        status: invalidBody ? 400 : smsFailure ? 502 : 500,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  }
}