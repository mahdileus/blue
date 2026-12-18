import { NextResponse } from "next/server";
import HesabfaSyncJob from "@/models/HesabfaSyncJob";
import connectToDB from "@/configs/db";
import { authAdmin } from "@/utils/auth-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request) {
  try {
    const admin = await authAdmin();
    if (!admin) return NextResponse.json({ ok: false, message: "دسترسی غیرمجاز است" }, { status: 401 });
    await connectToDB();

    const { searchParams } = new URL(request.url);
    const limit = Math.min(Math.max(Number(searchParams.get("limit") || 10), 1), 100);
    const page = Math.max(Number(searchParams.get("page") || 1), 1);
    const type = String(searchParams.get("type") || "").trim();
    const skip = (page - 1) * limit;
    const query = type ? { type } : {};

    const [jobs, total] = await Promise.all([
      HesabfaSyncJob.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      HesabfaSyncJob.countDocuments(query),
    ]);

    return NextResponse.json({
      ok: true,
      data: {
        jobs,
        pagination: { total, pages: Math.max(1, Math.ceil(total / limit)), currentPage: page, limit },
      },
    });
  } catch (error) {
    return NextResponse.json({ ok: false, message: error?.message || "Failed to fetch Hesabfa jobs" }, { status: 500 });
  }
}
