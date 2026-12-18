import { NextResponse } from "next/server";
import { authAdmin } from "@/utils/auth-server";
import { recoverHesabfaCatalogJob } from "@/lib/hesabfa/sync/catalog-runner";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(_request, context) {
  const admin = await authAdmin();
  if (!admin) return NextResponse.json({ success: false, message: "دسترسی غیرمجاز است" }, { status: 401 });
  try {
    const { jobId } = await context.params;
    const result = await recoverHesabfaCatalogJob({ jobId });
    return NextResponse.json(result, { status: result.success ? 200 : 409 });
  } catch (error) {
    return NextResponse.json({ success: false, code: error?.code || "CATALOG_RECOVERY_ERROR", message: error?.message || "Recovery failed" }, { status: 500 });
  }
}
