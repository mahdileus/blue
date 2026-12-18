import connectToDB from "@/configs/db";
import UserModel from "@/models/User";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { clearSessionCookies } from "@/lib/auth/cookies";
import { isAuthRequestAllowed } from "@/lib/auth/request";
export const runtime = "nodejs";
export async function POST(req) {
  if (!isAuthRequestAllowed(req)) return NextResponse.json(
    { success: false, message: "مبدأ درخواست مجاز نیست" }, { status: 403 });
  try {
    const refreshToken = (await cookies()).get("refreshToken")?.value;
    if (refreshToken) {
      await connectToDB();
      await UserModel.updateOne({ "refreshTokens.token": refreshToken }, {
        $pull: { refreshTokens: { token: refreshToken } },
      });
    }
    return clearSessionCookies(NextResponse.json({ success: true, message: "خروج با موفقیت انجام شد" }));
  } catch (error) {
    console.error("Auth signout failed", { name: error.name });
    return NextResponse.json({ success: false, message: "خروج کامل نشد؛ دوباره تلاش کنید" }, { status: 500 });
  }
}
