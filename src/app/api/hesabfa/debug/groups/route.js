import { authAdmin } from "@/utils/auth-server";
import { NextResponse } from "next/server";

import { getItems } from "@/lib/hesabfa/index.js";

import {
  groupHesabfaProducts,
} from "@/lib/hesabfa/mappers/product-group.mapper";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const hesabfaAdmin = await authAdmin();
  if (!hesabfaAdmin) return NextResponse.json({ success: false, message: "دسترسی غیرمجاز است" }, { status: 401 });
  try {
    const result = await getItems({
      take: 100,
      skip: 0,
      sortBy: "Code",
      sortDesc: false,
    });

    const list = Array.isArray(result?.List)
      ? result.List
      : [];

    const groups =
      groupHesabfaProducts(list);

    return NextResponse.json({
      success: true,

      stats: {
        rawItems: list.length,

        groups:
          groups.length,

        simple:
          groups.filter(
            (item) =>
              item.type === "simple"
          ).length,

        variable:
          groups.filter(
            (item) =>
              item.type === "variable"
          ).length,
      },

      data: groups.slice(0, 20),
    });
  } catch (error) {
    console.error(
      "[HESABFA_GROUP_DEBUG_ERROR]",
      error
    );

    return NextResponse.json(
      {
        success: false,

        error: {
          name: error?.name,
          message: error?.message,
        },
      },
      {
        status: 500,
      }
    );
  }
}