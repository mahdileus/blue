import { NextResponse } from "next/server";
import connectToDB from "@/configs/db";
import { authUser } from "@/utils/auth-server";
import User from "@/models/User";

export async function GET() {
  try {
    await connectToDB();

    const userToken = await authUser();
    if (!userToken) {
      return NextResponse.json({ message: "لطفا ابتدا وارد حساب خود شوید." }, { status: 401 });
    }

    const user = await User.findById(userToken._id)
      .select("partnerStatus partnerInfo customerType")
      .lean();

    // خروجی تمیز برای استفاده در فرانت‌اِند
    const statusData = {
      status: user.partnerStatus || "NONE", // NONE یعنی تا حالا درخواستی نداده
      customerType: user.customerType,
      isPartner: user.customerType === "PARTNER",
      details: user.partnerStatus === "REJECTED" ? {
        reason: user.partnerInfo?.rejectReason,
        date: user.partnerInfo?.rejectedAt
      } : null
    };

    return NextResponse.json(statusData, { status: 200 });
  } catch (error) {
    console.error("Error checking partner status:", error);
    return NextResponse.json({ message: "خطای سرور" }, { status: 500 });
  }
}
