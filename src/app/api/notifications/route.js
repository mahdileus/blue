import { NextResponse } from "next/server";
import connectToDB from "@/configs/db";
import Notification from "@/models/Notification";
import { authAnyUser } from "@/utils/auth-server";

export async function GET(req) {
  try {
    await connectToDB();

    const account = await authAnyUser();

    if (!account) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(req.url);

    const page = Math.max(Number(searchParams.get("page")) || 1, 1);
    const limit = Math.max(Number(searchParams.get("limit")) || 10, 1);
    const status = searchParams.get("status") || "all";

    const skip = (page - 1) * limit;

    const query = {
      recipient: account._id,
    };

    if (status === "read") {
      query.isRead = true;
    }

    if (status === "unread") {
      query.isRead = false;
    }

    const [notifications, total, unreadCount] = await Promise.all([
      Notification.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      Notification.countDocuments(query),

      Notification.countDocuments({
        recipient: account._id,
        isRead: false,
      }),
    ]);

    const totalPages = Math.ceil(total / limit);

    return NextResponse.json({
      success: true,
      data: {
        notifications,
        unreadCount,
        pagination: {
          page,
          limit,
          total,
          totalPages,
        },
        filters: {
          status,
        },
      },
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        message: "Server Error",
        error:
          process.env.NODE_ENV === "development"
            ? error.message
            : undefined,
      },
      { status: 500 }
    );
  }
}
