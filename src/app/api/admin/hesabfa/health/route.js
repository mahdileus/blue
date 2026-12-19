import { NextResponse } from "next/server";
import { authAdmin } from "@/utils/auth-server";
import { getBusinessInfo } from "@/lib/hesabfa/index.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  const admin = await authAdmin();
  if (!admin) return NextResponse.json({ ok: false, message: "دسترسی غیرمجاز است" }, { status: 401 });

  try {
    const startedAt = Date.now();
    const business = await getBusinessInfo();
    return NextResponse.json({
      ok: true,
      latencyMs: Date.now() - startedAt,
      business: {
        name: business?.Name || business?.name || "",
        legalName: business?.LegalName || business?.legalName || "",
      },
    });
  } catch (error) {
    return NextResponse.json(
      { ok: false, code: error?.code || "HESABFA_HEALTH_FAILED", message: error?.message || "ارتباط با حسابفا برقرار نشد" },
      { status: 502 }
    );
  }
}
