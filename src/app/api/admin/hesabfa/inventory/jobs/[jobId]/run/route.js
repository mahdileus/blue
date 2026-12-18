import { NextResponse } from "next/server";
import { authAdmin } from "@/utils/auth-server";
import { runHesabfaInventoryJob } from "@/lib/hesabfa/sync/inventory-job";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(_request, context) {
  const admin = await authAdmin();
  if (!admin) return NextResponse.json({ success: false, message: "دسترسی غیرمجاز است" }, { status: 401 });

  try {
    const { jobId } = await context.params;
    const result = await runHesabfaInventoryJob({ jobId });
    return NextResponse.json(result, { status: result.success ? 200 : 409 });
  } catch (error) {
    return NextResponse.json(
      { success: false, code: error?.code || "INVENTORY_JOB_ERROR", message: error?.message || "Inventory job failed" },
      { status: error?.code === "INVALID_JOB_ID" ? 400 : 500 }
    );
  }
}
