import { NextResponse } from "next/server";
import mongoose from "mongoose";

import connectToDB from "@/configs/db";
import User from "@/models/User";
import { authAdmin } from "@/utils/auth-server";

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

function hasPartnerRequest(user) {
  return Boolean(user?.partnerStatus);
}

function formatAdminUser(user) {
  if (!user) {
    return null;
  }

  return {
    id: user._id,
    name: user.name || "",
    phone: user.phone || "",
  };
}

function formatPartnerInfo(partnerInfo = {}) {
  return {
    companyName: partnerInfo.companyName || "",
    nationalId: partnerInfo.nationalId || "",
    phone: partnerInfo.phone || "",
    description: partnerInfo.description || "",

    requestedAt: partnerInfo.requestedAt || null,

    approvedAt: partnerInfo.approvedAt || null,
    approvedBy: formatAdminUser(partnerInfo.approvedBy),
      storeDocument: partnerInfo?.storeDocument || "",

    rejectedAt: partnerInfo.rejectedAt || null,
    rejectedBy: formatAdminUser(partnerInfo.rejectedBy),
    rejectReason: partnerInfo.rejectReason || "",
  };
}

function formatPartnerRequestDetail(user) {
  return {
    id: user._id,
    name: user.name || "",
    phone: user.phone || "",
    email: user.email || "",
    role: user.role,
    isBanned: Boolean(user.isBanned),

    customerType: user.customerType,
    partnerStatus: user.partnerStatus,

    partnerInfo: formatPartnerInfo(user.partnerInfo),

    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export async function GET(_, { params }) {
  try {
    await connectToDB();

    const admin = await authAdmin();

    if (!admin) {
      return NextResponse.json(
        { message: "دسترسی غیرمجاز." },
        { status: 401 }
      );
    }

    const { userId } = params;

    if (!isValidObjectId(userId)) {
      return NextResponse.json(
        { message: "شناسه کاربر معتبر نیست." },
        { status: 400 }
      );
    }

    const user = await User.findById(userId)
      .select(
        [
          "name",
          "phone",
          "email",
          "role",
          "isBanned",
          "customerType",
          "partnerStatus",
          "partnerInfo",
          "createdAt",
          "updatedAt",
        ].join(" ")
      )
      .populate("partnerInfo.approvedBy", "name phone")
      .populate("partnerInfo.rejectedBy", "name phone")
      .lean();

    if (!user) {
      return NextResponse.json(
        { message: "کاربر موردنظر یافت نشد." },
        { status: 404 }
      );
    }

    if (!hasPartnerRequest(user)) {
      return NextResponse.json(
        { message: "برای این کاربر درخواست همکاری ثبت نشده است." },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        message: "جزئیات درخواست همکاری با موفقیت دریافت شد.",
        partnerRequest: formatPartnerRequestDetail(user),
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error getting partner request detail:", error);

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
