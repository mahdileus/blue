import { authAdmin } from "@/utils/auth-server";
import { NextResponse } from "next/server";
import { getDiscountItems } from "@/lib/hesabfa/index.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const hesabfaAdmin = await authAdmin();
  if (!hesabfaAdmin) return NextResponse.json({ success: false, message: "دسترسی غیرمجاز است" }, { status: 401 });
  try {
    const data = await getDiscountItems({
      take: 100,
      skip: 0,
      sortBy: "Id",
      sortDesc: false,
    });

    return NextResponse.json({
      success: true,
      data,
    });
  } catch (error) {
    console.error("[HESABFA_DEBUG_DISCOUNTS_ERROR]", error);

    return NextResponse.json(
      {
        success: false,
        error: {
          name: error?.name || "UnknownError",
          message: error?.message || "Unable to load discounts",
          code: error?.code ?? null,
          endpoint: error?.endpoint || "",
        },
      },
      { status: 500 }
    );
  }
}