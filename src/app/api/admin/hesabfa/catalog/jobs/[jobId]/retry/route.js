import { NextResponse } from "next/server";
import { authAdmin } from "@/utils/auth-server";
import { retryFailedCatalogItems } from "@/lib/hesabfa/sync/catalog-retry";
import { runHesabfaCatalogWorker } from "@/lib/hesabfa/sync/catalog-worker";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function POST(_request, context) {
  const admin = await authAdmin();
  if (!admin) return NextResponse.json({ success: false, message: "دسترسی غیرمجاز است" }, { status: 401 });
  try {
    const { jobId } = await context.params;
    const retry = await retryFailedCatalogItems({ jobId });
    if (!retry.success) return NextResponse.json(retry, { status: 409 });
    if (retry.action === "nothing_to_retry") return NextResponse.json(retry);
    const run = await runHesabfaCatalogWorker({ jobId, maxBatches: 100 });
    return NextResponse.json({ success: run.success, retry, run }, { status: run.success ? 200 : 207 });
  } catch (error) {
    return NextResponse.json({ success: false, code: error?.code || "CATALOG_RETRY_ERROR", message: error?.message || "Retry failed" }, { status: 500 });
  }
}
