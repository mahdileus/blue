import { NextResponse } from "next/server";
import { authAdmin } from "@/utils/auth-server";
import { syncHesabfaCategories } from "@/lib/hesabfa/sync/sync-categories";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function POST(request) {
  const admin = await authAdmin();
  if (!admin) return NextResponse.json({ ok: false, message: "دسترسی غیرمجاز است" }, { status: 401 });

  let body = {};
  try { body = await request.json(); } catch {}

  try {
    const report = await syncHesabfaCategories({ dryRun: body?.dryRun === true });
    return NextResponse.json({ ok: report.error === 0, report }, { status: report.error === 0 ? 200 : 207 });
  } catch (error) {
    return NextResponse.json({ ok: false, code: error?.code || "CATEGORY_SYNC_FAILED", message: error?.message || "همگام‌سازی دسته‌بندی‌ها ناموفق بود" }, { status: 500 });
  }
}
