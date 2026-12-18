import { authAdmin } from "@/utils/auth-server";
import {
  NextResponse,
} from "next/server";

import {
  buildProductDryRun,
} from "@/lib/hesabfa/sync/product-dry-run";

export const runtime = "nodejs";

export const dynamic =
  "force-dynamic";

export async function GET() {
  const hesabfaAdmin = await authAdmin();
  if (!hesabfaAdmin) return NextResponse.json({ success: false, message: "دسترسی غیرمجاز است" }, { status: 401 });
  try {
    const result =
      await buildProductDryRun();

    return NextResponse.json({
      success: true,

      stats: {
        rawItems:
          result.rawItemCount,

        products:
          result.productCount,

        simple:
          result.simpleCount,

        variable:
          result.variableCount,
      },

      data:
        result.products.slice(
          0,
          30
        ),
    });
  } catch (error) {
    console.error(
      "[HESABFA_DRY_RUN_ERROR]",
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
            "Dry run failed",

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