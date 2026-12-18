import { authAdmin } from "@/utils/auth-server";
import {
    NextResponse,
} from "next/server";

import {
    pauseHesabfaSyncJob,
    resumeHesabfaSyncJob,
    cancelHesabfaSyncJob,
} from "@/lib/hesabfa/sync/job-control";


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


        const body =
            await request.json();

        const action =
            String(
                body?.action || ""
            )
            .trim()
            .toLowerCase();


        let result;


        switch (action) {
            case "pause":
                result =
                    await pauseHesabfaSyncJob(
                        jobId
                    );
                break;


            case "resume":
                result =
                    await resumeHesabfaSyncJob(
                        jobId
                    );
                break;


            case "cancel":
                result =
                    await cancelHesabfaSyncJob(
                        jobId
                    );
                break;


            default:
                return NextResponse.json(
                    {
                        success:
                            false,

                        code:
                            "INVALID_ACTION",

                        message:
                            "action must be pause, resume or cancel",
                    },
                    {
                        status:
                            400,
                    }
                );
        }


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
            "[HESABFA_JOB_CONTROL_ERROR]",
            error
        );


        const status =
            error?.code ===
            "INVALID_JOB_ID"
                ? 400
                : 500;


        return NextResponse.json(
            {
                success:
                    false,

                code:
                    error?.code ||
                    "JOB_CONTROL_ERROR",

                message:
                    error?.message ||
                    "Job control failed",
            },
            {
                status,
            }
        );
    }
}