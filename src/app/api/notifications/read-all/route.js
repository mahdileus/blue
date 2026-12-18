import { NextResponse } from "next/server";
import connectToDB from "@/configs/db";
import Notification from "@/models/Notification";
import { authAnyUser } from "@/utils/auth-server";

export async function PATCH() {
  try {
    await connectToDB();

    const account = await authAnyUser();

    if (!account) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const result = await Notification.updateMany(
      {
        recipient: account._id,
        isRead: false,
      },
      {
        $set: {
          isRead: true,
          readAt: new Date(),
        },
      }
    );

    return NextResponse.json({
      success: true,
      data: {
        updatedCount: result.modifiedCount,
      },
    });
  } catch {
    return NextResponse.json(
      { success: false, message: "Server Error" },
      { status: 500 }
    );
  }
}
