import connectToDB from "@/configs/db";
import OtpModel from "@/models/Otp";
import UserModel from "@/models/User";
import { validatePhone } from "@/utils/auth-client";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";

const OTP_RESEND_INTERVAL_MS = 60 * 1000;
const OTP_EXPIRE_MINUTES = 5;
const MELIPAYAMAK_PATTERN_URL =
  "https://rest.payamak-panel.com/api/SendSMS/BaseServiceNumber";

function toEnglishDigits(value) {
  if (value === undefined || value === null) return "";

  return String(value)
    .replace(/[۰-۹]/g, (digit) => "۰۱۲۳۴۵۶۷۸۹".indexOf(digit))
    .replace(/[٠-٩]/g, (digit) => "٠١٢٣٤٥٦٧٨٩".indexOf(digit));
}

function getMelipayamakErrorMessage(value) {
  const errorMessages = {
    "-111": "درخواست‌کننده نامعتبر است.",
    "-110": "باید به جای رمز عبور از API Key استفاده شود.",
    "-109": "IP سرور در پنل ملی‌پیامک مجاز نشده است.",
    "-108": "IP سرور به دلیل تلاش ناموفق مسدود شده است.",
    "0": "نام کاربری یا رمز عبور اشتباه است.",
    "2": "اعتبار حساب کافی نیست.",
    "3": "محدودیت ارسال روزانه تکمیل شده است.",
    "4": "محدودیت حجم ارسال تکمیل شده است.",
    "5": "شماره فرستنده معتبر نیست.",
    "6": "سامانه در حال به‌روزرسانی است.",
    "7": "متن حاوی کلمه فیلترشده است.",
    "9": "ارسال از خطوط عمومی از طریق وب‌سرویس امکان‌پذیر نیست.",
    "10": "کاربر فعال نیست.",
    "11": "پیامک ارسال نشده است.",
    "12": "مدارک کاربر کامل نیست.",
    "14": "متن پیامک حاوی لینک است.",
    "15": "ارسال به بیش از یک شماره مجاز نیست.",
    "16": "شماره گیرنده یافت نشد.",
    "17": "متن پیامک خالی است.",
    "18": "شماره گیرنده نامعتبر است.",
    "35": "شماره گیرنده در لیست سیاه مخابرات است.",
  };

  return (
    errorMessages[String(value)] ||
    "ارسال پیامک ناموفق بود. لطفاً بعداً دوباره تلاش کنید."
  );
}

export async function POST(req) {
  try {
    await connectToDB();

    const body = await req.json();
    const rawPhone = body?.phone;
    const normalizedPhone = toEnglishDigits(rawPhone).trim();

    if (!normalizedPhone || !validatePhone(normalizedPhone)) {
      return NextResponse.json(
        {
          success: false,
          message: "شماره موبایل معتبر نیست.",
        },
        { status: 400 }
      );
    }

    const user = await UserModel.findOne({
      phone: normalizedPhone,
    });

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          message: "کاربری با این شماره یافت نشد.",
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

    const lastOtp = await OtpModel.findOne({
      phone: normalizedPhone,
    }).sort({
      updatedAt: -1,
    });

    if (lastOtp) {
      const now = Date.now();
      const lastUpdated = new Date(
        lastOtp.updatedAt || lastOtp.createdAt
      ).getTime();

      if (now - lastUpdated < OTP_RESEND_INTERVAL_MS) {
        const secondsLeft = Math.ceil(
          (OTP_RESEND_INTERVAL_MS - (now - lastUpdated)) / 1000
        );

        return NextResponse.json(
          {
            success: false,
            message: `لطفاً ${secondsLeft} ثانیه دیگر دوباره تلاش کنید.`,
          },
          { status: 429 }
        );
      }
    }

    const code = Math.floor(10000 + Math.random() * 90000);
    const expiresAt = new Date(
      Date.now() + OTP_EXPIRE_MINUTES * 60 * 1000
    );

    const smsParams = new URLSearchParams({
      username: process.env.MELIPAYAMAK_USER || "",
      password: process.env.MELIPAYAMAK_PASSWORD || "",
      to: normalizedPhone,
      bodyId: process.env.MELIPAYAMAK_BODY_ID || "316545",
      text: String(code),
    });

    const smsResponse = await fetch(MELIPAYAMAK_PATTERN_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
      },
      body: smsParams.toString(),
      cache: "no-store",
    });

    const rawResponse = await smsResponse.text();

    let parsedResponse = null;

    try {
      parsedResponse = rawResponse ? JSON.parse(rawResponse) : null;
    } catch {
      parsedResponse = null;
    }

    console.log("MELIPAYAMAK LOGIN PATTERN RESPONSE:", {
      status: smsResponse.status,
      response: parsedResponse || rawResponse,
    });

    const retStatus = Number(parsedResponse?.RetStatus);
    const returnedValue = String(
      parsedResponse?.Value ??
        parsedResponse?.value ??
        parsedResponse?.ReturnValue ??
        parsedResponse?.returnValue ??
        ""
    ).trim();

    const isSuccess =
      smsResponse.ok &&
      retStatus === 1 &&
      returnedValue !== "" &&
      Number(returnedValue) > 20;

    if (!isSuccess) {
      console.error("MELIPAYAMAK LOGIN PATTERN ERROR:", {
        status: smsResponse.status,
        responseText: rawResponse,
        parsedResponse,
        retStatus,
        returnedValue,
      });

      return NextResponse.json(
        {
          success: false,
          message: getMelipayamakErrorMessage(returnedValue),
        },
        { status: 502 }
      );
    }

    const codeHash = await bcrypt.hash(String(code), 10);

    await OtpModel.findOneAndUpdate(
      {
        phone: normalizedPhone,
      },
      {
        $set: {
          phone: normalizedPhone,
          codeHash,
          expiresAt,
          verified: false,
        },
      },
      {
        upsert: true,
        new: true,
        setDefaultsOnInsert: true,
      }
    );

    return NextResponse.json(
      {
        success: true,
        message: "کد ورود با موفقیت ارسال شد.",
        data: {
          expiresIn: OTP_EXPIRE_MINUTES * 60,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("OTP Login Error ->", err);

    return NextResponse.json(
      {
        success: false,
        message: "خطای داخلی سرور.",
      },
      { status: 500 }
    );
  }
}
