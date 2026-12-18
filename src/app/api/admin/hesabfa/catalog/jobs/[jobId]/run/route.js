import { NextResponse } from "next/server";
import { authAdmin } from "@/utils/auth-server";
import { runHesabfaCatalogWorker } from "@/lib/hesabfa/sync/catalog-worker";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function POST(request, context) {
  const admin = await authAdmin();
  if (!admin) return NextResponse.json({ success: false, message: "دسترسی غیرمجاز است" }, { status: 401 });

  const { jobId } = await context.params;
  let body = {};
  try { body = await request.json(); } catch {}

  try {
    const result = await runHesabfaCatalogWorker({ jobId, maxBatches: body?.maxBatches || 100 });
    return NextResponse.json(result, { status: result.success ? 200 : 409 });
  } catch (error) {
    return NextResponse.json(
      { success: false, code: error?.code || "CATALOG_WORKER_ERROR", message: error?.message || "اجرای کاتالوگ ناموفق بود" },
      { status: 500 }
    );
  }
}
