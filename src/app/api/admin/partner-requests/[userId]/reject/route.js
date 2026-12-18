import { NextResponse } from "next/server";
import mongoose from "mongoose";

import connectToDB from "@/configs/db";
import User from "@/models/User";
import { authAdmin } from "@/utils/auth-server";
import { notifyPartnerRejected } from "../../../../../../../services/notification.events";

function normalizeText(value) {
  return typeof value === "string" ? value.trim() : "";
}

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

function validateRejectBody(body) {
  const reason = normalizeText(body?.reason);

  if (!reason) {
    return {
      isValid: false,
      status: 400,
      message: "دلیل رد درخواست همکاری الزامی است.",
    };
  }

  if (reason.length > 1000) {
    return {
      isValid: false,
      status: 400,
      message: "دلیل رد درخواست نمی‌تواند بیشتر از 1000 کاراکتر باشد.",
    };
  }

  return {
    isValid: true,
    data: {
      reason,
    },
  };
}

function validatePartnerRejection(user) {
  if (!user) {
    return {
      isValid: false,
      status: 404,
      message: "کاربر موردنظر یافت نشد.",
    };
  }

  if (user.isBanned) {
    return {
      isValid: false,
      status: 403,
      message:
        "این حساب کاربری غیرفعال است و امکان رد درخواست همکاری آن وجود ندارد.",
    };
  }

  if (!user.partnerStatus) {
    return {
      isValid: false,
      status: 400,
      message: "برای این کاربر درخواست همکاری ثبت نشده است.",
    };
  }

  if (user.partnerStatus === "REJECTED") {
    return {
      isValid: false,
      status: 409,
      message: "درخواست همکاری این کاربر قبلاً رد شده است.",
    };
  }

  if (user.partnerStatus === "APPROVED") {
    return {
      isValid: false,
      status: 409,
      message: "درخواست همکاری این کاربر قبلاً تایید شده است و قابل رد مستقیم نیست.",
    };
  }

  if (user.partnerStatus !== "PENDING") {
    return {
      isValid: false,
      status: 400,
      message: "وضعیت درخواست همکاری معتبر نیست.",
    };
  }

  return {
    isValid: true,
  };
}

function buildRejectedPartnerInfo(partnerInfo = {}, adminId, reason) {
  return {
    ...partnerInfo,
    approvedAt: null,
    approvedBy: null,
    rejectedAt: new Date(),
    rejectedBy: adminId,
    rejectReason: reason,
  };
}

function formatRejectedUserResponse(user) {
  return {
    id: user._id,
    name: user.name,
    phone: user.phone,
    customerType: user.customerType,
    partnerStatus: user.partnerStatus,
    partnerInfo: {
      companyName: user.partnerInfo?.companyName || "",
      nationalId: user.partnerInfo?.nationalId || "",
      phone: user.partnerInfo?.phone || "",
      description: user.partnerInfo?.description || "",
      requestedAt: user.partnerInfo?.requestedAt || null,
      storeDocument: user.partnerInfo?.storeDocument || "",
      approvedAt: user.partnerInfo?.approvedAt || null,
      approvedBy: user.partnerInfo?.approvedBy || null,
      rejectedAt: user.partnerInfo?.rejectedAt || null,
      rejectedBy: user.partnerInfo?.rejectedBy || null,
      rejectReason: user.partnerInfo?.rejectReason || "",
    },
    updatedAt: user.updatedAt,
  };
}

export async function PATCH(req, { params }) {
  try {
    await connectToDB();

    const admin = await authAdmin();

    if (!admin) {
      return NextResponse.json(
        { message: "دسترسی غیرمجاز." },
        { status: 401 }
      );
    }

    const { userId } = await params;

    if (!isValidObjectId(userId)) {
      return NextResponse.json(
        { message: "شناسه کاربر معتبر نیست." },
        { status: 400 }
      );
    }

    const body = await req.json();
    const bodyValidationResult = validateRejectBody(body);

    if (!bodyValidationResult.isValid) {
      return NextResponse.json(
        { message: bodyValidationResult.message },
        { status: bodyValidationResult.status }
      );
    }

    const { reason } = bodyValidationResult.data;

    const user = await User.findById(userId).select(
      [
        "name",
        "phone",
        "isBanned",
        "customerType",
        "partnerStatus",
        "partnerInfo",
        "updatedAt",
      ].join(" ")
    );

    const validationResult = validatePartnerRejection(user);

    if (!validationResult.isValid) {
      return NextResponse.json(
        { message: validationResult.message },
        { status: validationResult.status }
      );
    }

    user.partnerStatus = "REJECTED";
    user.partnerInfo = buildRejectedPartnerInfo(user.partnerInfo, admin._id, reason);

    await user.save();

    await notifyPartnerRejected({
      userId: user._id,
      companyName: user.partnerInfo?.companyName || "",
      reason,
    });

    await user.populate("partnerInfo.rejectedBy", "name phone");

    return NextResponse.json(
      {
        message: "درخواست همکاری کاربر با موفقیت رد شد.",
        user: formatRejectedUserResponse(user),
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error rejecting partner request:", error);

    if (error instanceof mongoose.Error) {
      return NextResponse.json(
        { message: "خطا در پردازش اطلاعات." },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { message: "خطای داخلی سرور." },
      { status: 500 }
    );
  }
}
