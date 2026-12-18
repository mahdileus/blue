import { NextResponse } from "next/server";
import mongoose from "mongoose";

import connectToDB from "@/configs/db";
import User from "@/models/User";
import { authAdmin } from "@/utils/auth-server";

const ALLOWED_STATUSES = ["all", "pending", "approved", "rejected"];

function normalizeText(value) {
  return typeof value === "string" ? value.trim() : "";
}

function parsePositiveInt(value, defaultValue) {
  const parsedValue = Number.parseInt(value, 10);

  if (Number.isNaN(parsedValue) || parsedValue < 1) {
    return defaultValue;
  }

  return parsedValue;
}

function buildPartnerStatusFilter(status) {
  const normalizedStatus = normalizeText(status).toLowerCase();

  if (!ALLOWED_STATUSES.includes(normalizedStatus)) {
    return {
      isValid: false,
      error: "مقدار status معتبر نیست.",
    };
  }

  if (normalizedStatus === "all") {
    return {
      isValid: true,
      partnerStatus: { $in: ["PENDING", "APPROVED", "REJECTED"] },
      selectedStatus: "all",
    };
  }

  return {
    isValid: true,
    partnerStatus: normalizedStatus.toUpperCase(),
    selectedStatus: normalizedStatus,
  };
}

function buildSearchFilter(search) {
  const normalizedSearch = normalizeText(search);

  if (!normalizedSearch) return null;

  return {
    $or: [
      { name: { $regex: normalizedSearch, $options: "i" } },
      { phone: { $regex: normalizedSearch, $options: "i" } },
      { "partnerInfo.companyName": { $regex: normalizedSearch, $options: "i" } },
      { "partnerInfo.nationalId": { $regex: normalizedSearch, $options: "i" } },
      { "partnerInfo.phone": { $regex: normalizedSearch, $options: "i" } },
    ],
  };
}

function formatPartnerRequest(user) {
  return {
    id: user._id,
    name: user.name,
    phone: user.phone,
    customerType: user.customerType,
    partnerStatus: user.partnerStatus,
    isBanned: user.isBanned,

partnerInfo: {
  companyName: user.partnerInfo?.companyName || "",
  nationalId: user.partnerInfo?.nationalId || "",
  phone: user.partnerInfo?.phone || "",
  description: user.partnerInfo?.description || "",

  storeDocument: user.partnerInfo?.storeDocument || "",

  requestedAt: user.partnerInfo?.requestedAt || null,
  approvedAt: user.partnerInfo?.approvedAt || null,
  approvedBy: user.partnerInfo?.approvedBy || null,
  rejectedAt: user.partnerInfo?.rejectedAt || null,
  rejectedBy: user.partnerInfo?.rejectedBy || null,
  rejectReason: user.partnerInfo?.rejectReason || "",
},


    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export async function GET(req) {
  try {
    await connectToDB();

    const admin = await authAdmin();

    if (!admin) {
      return NextResponse.json(
        { message: "دسترسی غیرمجاز." },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(req.url);

    const page = parsePositiveInt(searchParams.get("page"), 1);
    const limit = parsePositiveInt(searchParams.get("limit"), 10);
    const status = normalizeText(searchParams.get("status") || "all");
    const search = normalizeText(searchParams.get("search") || "");

    const statusFilterResult = buildPartnerStatusFilter(status);

    if (!statusFilterResult.isValid) {
      return NextResponse.json(
        { message: statusFilterResult.error },
        { status: 400 }
      );
    }

    const query = {
      partnerStatus: statusFilterResult.partnerStatus,
    };

    const searchFilter = buildSearchFilter(search);

    if (searchFilter) {
      query.$and = [searchFilter];
    }

    const skip = (page - 1) * limit;

    const [users, total] = await Promise.all([
      User.find(query)
        .select(
          [
            "name",
            "phone",
            "customerType",
            "partnerStatus",
            "partnerInfo",
            "isBanned",
            "createdAt",
            "updatedAt",
          ].join(" ")
        )
        .populate("partnerInfo.approvedBy", "name phone")
        .populate("partnerInfo.rejectedBy", "name phone")
        .sort({
          "partnerInfo.requestedAt": -1,
          updatedAt: -1,
          _id: -1,
        })
        .skip(skip)
        .limit(limit)
        .lean(),

      User.countDocuments(query),
    ]);

    const formattedRequests = users.map(formatPartnerRequest);

    return NextResponse.json(
      {
        requests: formattedRequests,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit),
        },
        filters: {
          status: statusFilterResult.selectedStatus,
          search,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error fetching partner requests:", error);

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
