import { NextResponse } from "next/server";
import mongoose from "mongoose";

import connectToDB from "@/configs/db";
import User from "@/models/User";
import { authAdmin } from "@/utils/auth-server";
import { notifyPartnerApproved } from "../../../../../../../services/notification.events";

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

function buildApprovedPartnerInfo(partnerInfo = {}, adminId) {
  return {
    ...partnerInfo,
    approvedAt: new Date(),
    approvedBy: adminId,
    rejectedAt: null,
    rejectedBy: null,
    rejectReason: "",
  };
}

function validatePartnerApproval(user) {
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
      message: "این حساب کاربری غیرفعال است و امکان تایید درخواست همکاری آن وجود ندارد.",
    };
  }

  if (!user.partnerStatus) {
    return {
      isValid: false,
      status: 400,
      message: "برای این کاربر درخواست همکاری ثبت نشده است.",
    };
  }

  if (user.partnerStatus === "APPROVED") {
    return {
      isValid: false,
      status: 409,
      message: "درخواست همکاری این کاربر قبلاً تایید شده است.",
    };
  }

  if (user.partnerStatus === "REJECTED") {
    return {
      isValid: false,
      status: 409,
      message: "درخواست همکاری این کاربر قبلاً رد شده است و قابل تایید مستقیم نیست.",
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

function formatApprovedUserResponse(user) {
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

export async function PATCH(_, { params }) {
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

    const validationResult = validatePartnerApproval(user);

    if (!validationResult.isValid) {
      return NextResponse.json(
        { message: validationResult.message },
        { status: validationResult.status }
      );
    }

    user.partnerStatus = "APPROVED";
    user.customerType = "PARTNER";
    user.partnerInfo = buildApprovedPartnerInfo(user.partnerInfo, admin._id);

    await user.save();

    await notifyPartnerApproved({
      userId: user._id,
      companyName: user.partnerInfo?.companyName || "",
    });

    await user.populate("partnerInfo.approvedBy", "name phone");

    return NextResponse.json(
      {
        message: "درخواست همکاری کاربر با موفقیت تایید شد.",
        user: formatApprovedUserResponse(user),
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error approving partner request:", error);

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
