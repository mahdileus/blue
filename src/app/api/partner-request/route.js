import { NextResponse } from "next/server";

import connectToDB from "@/configs/db";
import User from "@/models/User";
import { authUser } from "@/utils/auth-server";
import { notifyPartnerRequestSubmitted } from "../../../../services/notification.events";
import { uploadImage } from "@/lib/uploadImage";

function normalizeText(value) {
  return typeof value === "string" ? value.trim() : "";
}

function validatePartnerRequestBody(body) {
  const companyName = normalizeText(body?.companyName);
  const nationalId = normalizeText(body?.nationalId);
  const phone = normalizeText(body?.phone);
  const description = normalizeText(body?.description);

  if (!companyName) {
    return {
      isValid: false,
      error: "نام شرکت یا مجموعه الزامی است.",
    };
  }

  if (!nationalId) {
    return {
      isValid: false,
      error: "شناسه ملی الزامی است.",
    };
  }

  if (!phone) {
    return {
      isValid: false,
      error: "شماره تماس همکاری الزامی است.",
    };
  }

  if (description.length > 1000) {
    return {
      isValid: false,
      error: "توضیحات نمی‌تواند بیشتر از 1000 کاراکتر باشد.",
    };
  }

  return {
    isValid: true,
    data: {
      companyName,
      nationalId,
      phone,
      description,
    },
  };
}

export async function POST(req) {
  try {
    await connectToDB();

    const user = await authUser();

    if (!user) {
      return NextResponse.json(
        { message: "لطفاً ابتدا وارد حساب کاربری خود شوید." },
        { status: 401 }
      );
    }

    const formData = await req.formData();

    const body = {
      companyName: formData.get("companyName"),
      nationalId: formData.get("nationalId"),
      phone: formData.get("phone"),
      description: formData.get("description"),
    };

    const validationResult = validatePartnerRequestBody(body);

    if (!validationResult.isValid) {
      return NextResponse.json(
        { message: validationResult.error },
        { status: 400 }
      );
    }

    const { companyName, nationalId, phone, description } =
      validationResult.data;

    const existingUser = await User.findById(user._id).select(
      "name partnerStatus partnerInfo isBanned"
    );

    if (!existingUser) {
      return NextResponse.json(
        { message: "کاربر موردنظر یافت نشد." },
        { status: 404 }
      );
    }

    if (existingUser.isBanned) {
      return NextResponse.json(
        { message: "حساب کاربری شما غیرفعال شده است." },
        { status: 403 }
      );
    }

    if (existingUser.partnerStatus === "PENDING") {
      return NextResponse.json(
        { message: "درخواست همکاری شما قبلاً ثبت شده و در انتظار بررسی است." },
        { status: 409 }
      );
    }

    if (existingUser.partnerStatus === "APPROVED") {
      return NextResponse.json(
        { message: "حساب شما قبلاً به‌عنوان همکار تایید شده است." },
        { status: 409 }
      );
    }

    let storeDocument = "";
    const storeDocumentFile = formData.get("storeDocument");

    if (storeDocumentFile && storeDocumentFile.size > 0) {
      storeDocument = await uploadImage(storeDocumentFile);
    }

    existingUser.partnerStatus = "PENDING";
    existingUser.partnerInfo = {
      ...existingUser.partnerInfo,
      companyName,
      nationalId,
      phone,
      description,
      storeDocument,
      requestedAt: new Date(),
      approvedAt: null,
      approvedBy: null,
      rejectedAt: null,
      rejectedBy: null,
      rejectReason: "",
    };

    await existingUser.save();

    await notifyPartnerRequestSubmitted({
      userId: existingUser._id,
      userName: existingUser.name,
      companyName,
    });

    return NextResponse.json(
      {
        message: "درخواست همکاری شما با موفقیت ثبت شد و در انتظار بررسی است.",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating partner request:", error);

    return NextResponse.json(
      { message: "خطای داخلی سرور." },
      { status: 500 }
    );
  }
}
