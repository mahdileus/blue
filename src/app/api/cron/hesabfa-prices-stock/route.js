
import { NextResponse } from "next/server";

import {
  syncHesabfaPriceStock,
} from "@/lib/hesabfa/sync/inventory-price-sync";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function GET(request) {
  const secret = process.env.CRON_SECRET;

  const authorization =
    request.headers.get("authorization");

  if (
    !secret ||
    authorization !== `Bearer ${secret}`
  ) {
    return NextResponse.json(
      {
        ok: false,
        message: "Unauthorized",
      },
      { status: 401 }
    );
  }

  try {
    const dryRun =
      process.env.HESABFA_SYNC_DRY_RUN === "true";

    const result =
      await syncHesabfaPriceStock({
        dryRun,
      });

    return NextResponse.json(
      {
        ok: result.success,
        ...result,
      },
      {
        status: result.success ? 200 : 500,
      }
    );
  } catch (error) {
    console.error(
      "[HESABFA_PRICE_STOCK_CRON]",
      error
    );

    return NextResponse.json(
      {
        ok: false,
        code:
          error?.code || "SYNC_FAILED",
        message:
          error?.message ||
          "Hesabfa synchronization failed",
      },
      { status: 500 }
    );
  }
}
