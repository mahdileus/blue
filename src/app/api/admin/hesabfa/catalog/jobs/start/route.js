import { NextResponse } from "next/server";
import { authAdmin } from "@/utils/auth-server";
import { createHesabfaCatalogJob } from "@/lib/hesabfa/sync/catalog-job";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function POST(request) {
  const admin = await authAdmin();
  if (!admin) return NextResponse.json({ success: false, message: "دسترسی غیرمجاز است" }, { status: 401 });

  let body = {};
  try { body = await request.json(); } catch {}

  try {
    const result = await createHesabfaCatalogJob({
      batchSize: body?.batchSize || 50,
      dryRun: body?.dryRun === true,
      triggeredBy: "manual",
      adminUserId: admin?._id || admin?.id || null,
    });
    return NextResponse.json(result, { status: result.success ? 201 : 409 });
  } catch (error) {
    return NextResponse.json(
      { success: false, code: error?.code || "CATALOG_START_FAILED", message: error?.message || "شروع همگام‌سازی کاتالوگ ناموفق بود" },
      { status: 500 }
    );
  }
}
