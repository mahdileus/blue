import { NextResponse } from "next/server";
import connectToDB from "@/configs/db";
import Notification from "@/models/Notification";
import { authAnyUser } from "@/utils/auth-server";

export async function GET() {
  try {
    await connectToDB();

    const account = await authAnyUser();

    if (!account) {
      return NextResponse.json(
        { success: true, data: { unreadCount: 0 } },
        { status: 200 }
      );
    }

    const unreadCount = await Notification.countDocuments({
      recipient: account._id,
      isRead: false,
    });

    return NextResponse.json({
      success: true,
      data: {
        unreadCount,
      },
    });
  } catch {
    return NextResponse.json(
      { success: false, message: "Server Error" },
      { status: 500 }
    );
  }
}
