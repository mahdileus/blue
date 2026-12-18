import { NextResponse } from "next/server";
import { authAdmin } from "@/utils/auth-server";
import { runHesabfaOrderRecoveryJob } from "@/lib/hesabfa/sync/order-sync-job";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function POST(request) {
  const admin = await authAdmin();
  if (!admin) return NextResponse.json({ success: false, message: "دسترسی غیرمجاز است" }, { status: 401 });

  let body = {};
  try { body = await request.json(); } catch {}

  try {
    const result = await runHesabfaOrderRecoveryJob({
      limit: Math.min(Math.max(Number(body?.limit) || 20, 1), 100),
      triggeredBy: "manual",
      adminUserId: admin?._id || admin?.id || null,
    });
    return NextResponse.json(result, { status: result.success || result.skipped ? 200 : 207 });
  } catch (error) {
    return NextResponse.json(
      { success: false, code: error?.code || "HESABFA_ORDER_RECOVERY_FAILED", message: error?.message || "بازیابی سفارش‌های حسابفا ناموفق بود" },
      { status: 500 }
    );
  }
}
