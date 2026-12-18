import { NextResponse } from "next/server";
import { authAdmin } from "@/utils/auth-server";
import { syncHesabfaInventory } from "@/lib/hesabfa/sync/inventory-sync";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request) {
  try {
    const admin = await authAdmin();
    if (!admin) {
      return NextResponse.json(
        { success: false, message: "دسترسی غیرمجاز است" },
        { status: 401 }
      );
    }

    let body = {};
    try {
      body = await request.json();
    } catch {
      body = {};
    }

    // Safe default: POST without an explicit dryRun:false cannot modify products.
    const dryRun = body?.dryRun !== false;
    const result = await syncHesabfaInventory({ dryRun });

    return NextResponse.json(result, {
      status: result.success ? 200 : 207,
    });
  } catch (error) {
    console.error("[HESABFA_INVENTORY_SYNC_ERROR]", error);
    return NextResponse.json(
      {
        success: false,
        code: error?.code || "INVENTORY_SYNC_ERROR",
        message: error?.message || "Inventory sync failed",
      },
      { status: 500 }
    );
  }
}
