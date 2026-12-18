import { NextResponse } from "next/server";
import { runHesabfaOrderRecoveryJob } from "@/lib/hesabfa/sync/order-sync-job";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

function isAuthorized(request) {
  const secret = process.env.HESABFA_CRON_SECRET?.trim();
  if (!secret) return false;
  return (request.headers.get("authorization") || "") === `Bearer ${secret}`;
}

export async function POST(request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ success: false, code: "UNAUTHORIZED", message: "Unauthorized" }, { status: 401 });
  }

  try {
    const limit = Math.min(Math.max(Number(process.env.HESABFA_ORDER_CRON_LIMIT) || 20, 1), 100);
    const result = await runHesabfaOrderRecoveryJob({ limit, triggeredBy: "cron" });
    return NextResponse.json(result, { status: result.success || result.skipped ? 200 : 207 });
  } catch (error) {
    return NextResponse.json({ success: false, code: error?.code || "ORDER_CRON_ERROR", message: error?.message || "Scheduled order sync failed" }, { status: 500 });
  }
}
