import { NextResponse } from "next/server";
import { authAdmin } from "@/utils/auth-server";
import { createHesabfaInventoryJob } from "@/lib/hesabfa/sync/inventory-job";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request) {
  const admin = await authAdmin();
  if (!admin) return NextResponse.json({ success: false, message: "دسترسی غیرمجاز است" }, { status: 401 });

  let body = {};
  try { body = await request.json(); } catch {}

  const result = await createHesabfaInventoryJob({
    dryRun: body?.dryRun === true,
    triggeredBy: "manual",
    adminUserId: admin?._id || admin?.id || null,
  });

  return NextResponse.json(result, { status: result.success ? 201 : 409 });
}
