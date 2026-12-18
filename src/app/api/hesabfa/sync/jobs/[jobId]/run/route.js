import { authAdmin } from "@/utils/auth-server";
import {
    NextResponse,
} from "next/server";

import {
    runHesabfaCatalogBatch,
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

        const jobId =
            params?.jobId;


        if (!jobId) {
            return NextResponse.json(
                {
                    success:
                        false,

                    message:
                        "jobId is required",
                },
                {
                    status:
                        400,
                }
            );
        }


        const result =
            await runHesabfaCatalogBatch({
                jobId,
            });


        if (
            result?.success ===
            false
        ) {
            return NextResponse.json(
                result,
                {
                    status:
                        409,
                }
            );
        }


        return NextResponse.json(
            result
        );

    } catch (error) {
        console.error(
            "[HESABFA_CATALOG_RUNNER_ERROR]",
            error
        );


        return NextResponse.json(
            {
                success:
                    false,

                error: {
                    name:
                        error?.name ||
                        "UnknownError",

                    code:
                        error?.code ||
                        null,

                    message:
                        error?.message ||
                        "Catalog batch failed",
                },
            },
            {
                status:
                    500,
            }
        );
    }
}