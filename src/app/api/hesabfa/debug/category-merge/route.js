import { authAdmin } from "@/utils/auth-server";
import { NextResponse } from "next/server";

import {
  mergeHesabfaCategories,
} from "@/lib/hesabfa/sync/merge-categories";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/*
|--------------------------------------------------------------------------
| GET = Dry Run
|--------------------------------------------------------------------------
*/

export async function GET() {
  const hesabfaAdmin = await authAdmin();
  if (!hesabfaAdmin) return NextResponse.json({ success: false, message: "دسترسی غیرمجاز است" }, { status: 401 });
  try {
    const result =
      await mergeHesabfaCategories({
        dryRun: true,
      });

    return NextResponse.json({
      success:
        result.error === 0,

      ...result,
    });
  } catch (error) {
    console.error(
      "[HESABFA_CATEGORY_MERGE_DRY_RUN_ERROR]",
      error
    );

    return NextResponse.json(
      {
        success: false,

        error: {
          message:
            error?.message ||
            "Category merge dry run failed",
        },
      },
      {
        status: 500,
      }
    );
  }
}

/*
|--------------------------------------------------------------------------
| POST = Merge واقعی
|--------------------------------------------------------------------------
*/

export async function POST() {
  const hesabfaAdmin = await authAdmin();
  if (!hesabfaAdmin) return NextResponse.json({ success: false, message: "دسترسی غیرمجاز است" }, { status: 401 });
  try {
    const result =
      await mergeHesabfaCategories({
        dryRun: false,
      });

    return NextResponse.json({
      success:
        result.error === 0,

      ...result,
    });
  } catch (error) {
    console.error(
      "[HESABFA_CATEGORY_MERGE_ERROR]",
      error
    );

    return NextResponse.json(
      {
        success: false,

        error: {
          message:
            error?.message ||
            "Category merge failed",
        },
      },
      {
        status: 500,
      }
    );
  }
}