import { NextResponse } from "next/server";
import { authAdmin } from "@/utils/auth-server";
import { createHesabfaCatalogJob } from "@/lib/hesabfa/sync/catalog-job";
import { runHesabfaCatalogWorker } from "@/lib/hesabfa/sync/catalog-worker";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function POST(request) {
  const admin = await authAdmin();
  if (!admin) return NextResponse.json({ ok: false, message: "دسترسی غیرمجاز است" }, { status: 401 });

  let body = {};
  try { body = await request.json(); } catch {}

  try {
    const created = await createHesabfaCatalogJob({
      batchSize: body?.batchSize || 50,
      dryRun: body?.dryRun === true,
      triggeredBy: "manual",
      adminUserId: admin?._id || admin?.id || null,
    });

    if (!created.success) {
      return NextResponse.json({ ok: false, ...created }, { status: 409 });
    }

    const result = await runHesabfaCatalogWorker({ jobId: String(created.job._id), maxBatches: body?.maxBatches || 100 });
    return NextResponse.json({ ok: result.success, created, result }, { status: result.success ? 200 : 207 });
  } catch (error) {
    return NextResponse.json({ ok: false, code: error?.code || "CATALOG_SYNC_FAILED", message: error?.message || "همگام‌سازی محصولات ناموفق بود" }, { status: 500 });
  }
}
