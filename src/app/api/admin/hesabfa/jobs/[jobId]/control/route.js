import { NextResponse } from "next/server";
import { authAdmin } from "@/utils/auth-server";
import { pauseHesabfaSyncJob, resumeHesabfaSyncJob, cancelHesabfaSyncJob } from "@/lib/hesabfa/sync/job-control";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request, context) {
  const admin = await authAdmin();
  if (!admin) return NextResponse.json({ success: false, message: "دسترسی غیرمجاز است" }, { status: 401 });

  try {
    const { jobId } = await context.params;
    const body = await request.json();
    const action = String(body?.action || "").trim().toLowerCase();
    let result;
    if (action === "pause") result = await pauseHesabfaSyncJob(jobId);
    else if (action === "resume") result = await resumeHesabfaSyncJob(jobId);
    else if (action === "cancel") result = await cancelHesabfaSyncJob(jobId);
    else return NextResponse.json({ success: false, code: "INVALID_ACTION", message: "action must be pause, resume or cancel" }, { status: 400 });
    return NextResponse.json(result, { status: result.success ? 200 : 409 });
  } catch (error) {
    return NextResponse.json({ success: false, code: error?.code || "JOB_CONTROL_ERROR", message: error?.message || "کنترل Job ناموفق بود" }, { status: 500 });
  }
}
