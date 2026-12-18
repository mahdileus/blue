import { authAdmin } from "@/utils/auth-server";
import { NextResponse } from "next/server";

import {
  syncHesabfaCategories,
} from "@/lib/hesabfa/sync/sync-categories";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/*
|--------------------------------------------------------------------------
| GET
|--------------------------------------------------------------------------
| فقط بررسی - هیچ تغییری در دیتابیس ایجاد نمی‌شود.
*/

export async function GET() {
  const hesabfaAdmin = await authAdmin();
  if (!hesabfaAdmin) return NextResponse.json({ success: false, message: "دسترسی غیرمجاز است" }, { status: 401 });
  try {
    const result = await syncHesabfaCategories({
      dryRun: true,
    });

    return NextResponse.json({
      success: true,
      dryRun: true,
      ...result,
    });
  } catch (error) {
    console.error(
      "[HESABFA_CATEGORY_DRY_RUN_ERROR]",
      error
    );

    return NextResponse.json(
      {
        success: false,
        dryRun: true,

        error: {
          name:
            error?.name ||
            "UnknownError",

          message:
            error?.message ||
            "Category dry run failed",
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
| POST
|--------------------------------------------------------------------------
| Sync واقعی Categoryهای حسابفا با MongoDB
*/

export async function POST() {
  const hesabfaAdmin = await authAdmin();
  if (!hesabfaAdmin) return NextResponse.json({ success: false, message: "دسترسی غیرمجاز است" }, { status: 401 });
  try {
    const result = await syncHesabfaCategories({
      dryRun: false,
    });

    return NextResponse.json({
      success: true,
      dryRun: false,
      message:
        "Hesabfa categories synchronized successfully",
      ...result,
    });
  } catch (error) {
    console.error(
      "[HESABFA_CATEGORY_SYNC_ERROR]",
      error
    );

    return NextResponse.json(
      {
        success: false,
        dryRun: false,

        error: {
          name:
            error?.name ||
            "UnknownError",

          message:
            error?.message ||
            "Category sync failed",
        },
      },
      {
        status: 500,
      }
    );
  }
}