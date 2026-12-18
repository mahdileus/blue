import { NextResponse } from "next/server";
import connectToDB from "@/configs/db";
import User from "@/models/User";
import { authAdmin } from "@/utils/auth-server";
import { createBulkNotifications } from "../../../../../../services/notification.service";

export async function POST(req) {
  try {
    await connectToDB();

    const admin = await authAdmin();

    if (!admin) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await req.json();

    const {
      title,
      message,
      type = "system",
      link = null,
      target = "all-users",
      userIds = [],
    } = body;

    if (!title || !message) {
      return NextResponse.json(
        { success: false, message: "Title and message are required" },
        { status: 400 }
      );
    }

    let users = [];

    if (target === "all-users") {
      users = await User.find({}, { _id: 1 }).lean();
    }

    if (target === "partners") {
      users = await User.find(
        { customerType: "PARTNER" },
        { _id: 1 }
      ).lean();
    }

    if (target === "users") {
      users = await User.find(
        { _id: { $in: userIds } },
        { _id: 1 }
      ).lean();
    }

    const notifications = users.map((user) => ({
      recipient: user._id,
      title,
      message,
      type,
      link,
    }));

    await createBulkNotifications(notifications);

    return NextResponse.json({
      success: true,
      message: "Notification sent successfully",
      data: {
        total: notifications.length,
      },
    });
  } catch {
    return NextResponse.json(
      { success: false, message: "Server Error" },
      { status: 500 }
    );
  }
}
