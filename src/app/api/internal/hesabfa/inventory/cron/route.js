import { NextResponse } from "next/server";
import { runScheduledHesabfaInventory } from "@/lib/hesabfa/sync/inventory-job";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

function isAuthorized(request) {
  const secret = process.env.HESABFA_CRON_SECRET?.trim();
  if (!secret) return false;

  const authorization = request.headers.get("authorization") || "";
  return authorization === `Bearer ${secret}`;
}

export async function POST(request) {
  if (!isAuthorized(request)) {
    return NextResponse.json(
      { success: false, code: "UNAUTHORIZED", message: "Unauthorized" },
      { status: 401 }
    );
  }

  try {
    const result = await runScheduledHesabfaInventory();
    return NextResponse.json(result, { status: result.success ? 200 : 409 });
  } catch (error) {
    console.error("[HESABFA_INVENTORY_CRON_ERROR]", error);

    return NextResponse.json(
      {
        success: false,
        code: error?.code || "INVENTORY_CRON_ERROR",
        message: error?.message || "Scheduled inventory sync failed",
      },
      { status: 500 }
    );
  }
}
