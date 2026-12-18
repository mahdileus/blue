import { authAdmin } from "@/utils/auth-server";
import {
    NextResponse,
} from "next/server";

import {
    runHesabfaCatalogWorker,
} from "@/lib/hesabfa/sync/catalog-worker";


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

        const jobId =
            params?.jobId;


        let body = {};

        try {
            body =
                await request.json();
        } catch {
            body = {};
        }


        const maxBatches =
            body?.maxBatches;


        const result =
            await runHesabfaCatalogWorker({
                jobId,
                maxBatches,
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
            "[HESABFA_CATALOG_WORKER_ERROR]",
            error
        );


        return NextResponse.json(
            {
                success: false,

                code:
                    error?.code ||
                    "CATALOG_WORKER_ERROR",

                message:
                    error?.message ||
                    "Catalog worker failed",
            },
            {
                status: 500,
            }
        );
    }
}