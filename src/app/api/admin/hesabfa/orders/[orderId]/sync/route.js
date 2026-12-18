import { NextResponse } from "next/server";
import { authAdmin } from "@/utils/auth-server";
import { syncPaidOrderToHesabfa } from "@/lib/hesabfa/sync/order-invoice-sync";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request, { params }) {
  try {
    const admin = await authAdmin();
    if (!admin) return NextResponse.json({ success: false, message: "دسترسی غیرمجاز است" }, { status: 401 });
    const { orderId } = await params;
    let body = {};
    try { body = await request.json(); } catch {}
    const result = await syncPaidOrderToHesabfa({ orderId, force: body?.force === true });
    return NextResponse.json(result, { status: result.success ? 200 : 409 });
  } catch (error) {
    return NextResponse.json({ success: false, code: error?.code || "HESABFA_ORDER_SYNC_FAILED", message: error?.message || "همگام‌سازی سفارش با حسابفا ناموفق بود" }, { status: 500 });
  }
}
