import { authAdmin } from "@/utils/auth-server";
import {
  NextResponse,
} from "next/server";

import {
  syncHesabfaProducts,
} from "@/lib/hesabfa/sync/sync-products";


export const runtime =
  "nodejs";

export const dynamic =
  "force-dynamic";


function getParams(request) {
  const url =
    new URL(
      request.url
    );

  const limit =
    Number(
      url.searchParams.get(
        "limit"
      ) || 50
    );

  const offset =
    Number(
      url.searchParams.get(
        "offset"
      ) || 0
    );

  return {
    limit,
    offset,
  };
}


/*
|--------------------------------------------------------------------------
| GET
|--------------------------------------------------------------------------
|
| Dry Run
|
| هیچ تغییری در MongoDB نمی‌دهد.
|
*/

export async function GET(
  request
) {
  const hesabfaAdmin = await authAdmin();
  if (!hesabfaAdmin) return NextResponse.json({ success: false, message: "دسترسی غیرمجاز است" }, { status: 401 });
  try {
    const {
      limit,
      offset,
    } =
      getParams(
        request
      );


    const result =
      await syncHesabfaProducts({
        dryRun: true,
        limit,
        offset,
      });


    return NextResponse.json({
      success: true,
      ...result,
    });

  } catch (error) {
    console.error(
      "[HESABFA_PRODUCT_DRY_RUN_ERROR]",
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
            "Product dry run failed",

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


/*
|--------------------------------------------------------------------------
| POST
|--------------------------------------------------------------------------
|
| Sync واقعی
|
*/

export async function POST(
  request
) {
  const hesabfaAdmin = await authAdmin();
  if (!hesabfaAdmin) return NextResponse.json({ success: false, message: "دسترسی غیرمجاز است" }, { status: 401 });
  try {
    const {
      limit,
      offset,
    } =
      getParams(
        request
      );


    const result =
      await syncHesabfaProducts({
        dryRun: false,
        limit,
        offset,
      });


    return NextResponse.json({
      success:
        result.stats.error === 0,

      message:
        "Hesabfa product sync completed",

      ...result,
    });

  } catch (error) {
    console.error(
      "[HESABFA_PRODUCT_SYNC_ERROR]",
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
            "Product sync failed",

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