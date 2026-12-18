import { refreshAccessToken } from "@/utils/auth-server";
import { setAccessCookie } from "@/lib/auth/cookies";
import { isAuthRequestAllowed } from "@/lib/auth/request";
import { NextResponse } from "next/server";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
async function refresh(req) {
  if (!isAuthRequestAllowed(req)) return NextResponse.json(
    { success: false, message: "مبدأ درخواست مجاز نیست" }, { status: 403 });
  try {
    const refreshed = await refreshAccessToken();
    if (!refreshed) return NextResponse.json(
      { success: false, message: "نیاز به ورود مجدد" },
      { status: 401, headers: { "Cache-Control": "private, no-store" } },
    );
    const response = NextResponse.json({ success: true,
      data: { _id: refreshed.user._id, role: refreshed.user.role, customerType: refreshed.user.customerType },
      message: "توکن با موفقیت تمدید شد",
    }, { headers: { "Cache-Control": "private, no-store", Vary: "Cookie" } });
    setAccessCookie(response.cookies, refreshed.accessToken);
    return response;
  } catch (error) {
    console.error("Auth refresh failed", { name: error.name });
    return NextResponse.json({ success: false, message: "خطای سرور در تمدید ورود" }, { status: 500 });
  }
}
export const POST = refresh;
// Backward compatibility for existing frontend callers. New API helper uses POST.
export const GET = refresh;
