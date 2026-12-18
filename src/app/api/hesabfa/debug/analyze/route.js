import { authAdmin } from "@/utils/auth-server";
import { NextResponse } from "next/server";

import {
  analyzeHesabfaProducts,
} from "@/lib/hesabfa/sync/analyze-products";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const hesabfaAdmin = await authAdmin();
  if (!hesabfaAdmin) return NextResponse.json({ success: false, message: "دسترسی غیرمجاز است" }, { status: 401 });
  try {
    const result = await analyzeHesabfaProducts();

    return NextResponse.json({
      success: true,

      stats: result.stats,

      samples: {
        create: result.create.slice(0, 20),
        update: result.update.slice(0, 20),
        unchanged: result.unchanged.slice(0, 20),
        error: result.error.slice(0, 50),
      },
    });
  } catch (error) {
    console.error(
      "[HESABFA_ANALYZE_ERROR]",
      error
    );

    return NextResponse.json(
      {
        success: false,

        error: {
          name:
            error?.name ||
            "UnknownError",

          message:
            error?.message ||
            "Hesabfa product analysis failed",

          code:
            error?.code ??
            null,
        },
      },
      {
        status: 500,
      }
    );
  }
}