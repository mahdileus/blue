import { authAdmin } from "@/utils/auth-server";
import {
    NextResponse,
} from "next/server";

import {
    recoverHesabfaCatalogJob,
} from "@/lib/hesabfa/sync/catalog-runner";


export const runtime =
    "nodejs";

export const dynamic =
    "force-dynamic";


export async function POST(
    request,
    context
) {
  const hesabfaAdmin = await authAdmin();
  if (!hesabfaAdmin) return NextResponse.json({ success: false, message: "دسترسی غیرمجاز است" }, { status: 401 });
    try {
        const params =
            await context.params;

        const result =
            await recoverHesabfaCatalogJob({
                jobId:
                    params?.jobId,
            });


        return NextResponse.json(
            result,
            {
                status:
                    result.success
                        ? 200
                        : 409,
            }
        );

    } catch (error) {
        console.error(
            "[HESABFA_CATALOG_RECOVERY_ERROR]",
            error
        );

        return NextResponse.json(
            {
                success: false,

                code:
                    error?.code ||
                    "CATALOG_RECOVERY_ERROR",

                message:
                    error?.message ||
                    "Catalog recovery failed",
            },
            {
                status: 500,
            }
        );
    }
}