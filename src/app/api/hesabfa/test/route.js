import { authAdmin } from "@/utils/auth-server";
import { NextResponse } from "next/server";

import {
  getCurrency,
  getBusinessInfo,
} from "@/lib/hesabfa/index.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const hesabfaAdmin = await authAdmin();
  if (!hesabfaAdmin) return NextResponse.json({ success: false, message: "دسترسی غیرمجاز است" }, { status: 401 });
  try {
    const [
      currency,
      business,
    ] = await Promise.all([
      getCurrency(),
      getBusinessInfo(),
    ]);

    return NextResponse.json(
      {
        success: true,

        message:
          "Hesabfa connection established successfully",

        data: {
          currency,
          business,
        },
      },
      {
        status: 200,
      }
    );
  } catch (error) {
    console.error(
      "[HESABFA_TEST_ERROR]",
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
            "Hesabfa connection failed",

          code:
            error?.code ??
            null,

          status:
            error?.status ??
            null,

          endpoint:
            error?.endpoint ||
            "",
        },
      },
      {
        status: 500,
      }
    );
  }
}