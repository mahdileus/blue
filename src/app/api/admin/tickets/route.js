import { NextResponse } from "next/server";
import connectToDB from "@/configs/db";
import Ticket from "@/models/Ticket";
import { authAdmin } from "@/utils/auth-server";
import "@/models/Department";


export async function GET(req) {
  const admin = await authAdmin();
  if (!admin) return NextResponse.json({ message: "Forbidden" }, { status: 403 });

  await connectToDB();

  const { searchParams } = new URL(req.url);
  const page = parseInt(searchParams.get("page") || "1");
  const limit = parseInt(searchParams.get("limit") || "10");
  const status = searchParams.get("status");
  const priority = searchParams.get("priority");
  const q = searchParams.get("q") || "";

  const filter = {};

  if (status) filter.status = status;
  if (priority) filter.priority = priority;
  if (q) {
    filter.$or = [
      { title: { $regex: q, $options: "i" } },
      { body: { $regex: q, $options: "i" } },
    ];
  }

  const skip = (page - 1) * limit;

  const [tickets, total] = await Promise.all([
    Ticket.find(filter)
      .populate("user", "name phone email")
      .populate("department", "title")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Ticket.countDocuments(filter),
  ]);

  return NextResponse.json({
    tickets,
    page,
    limit,
    total,
    pages: Math.ceil(total / limit),
  });
}
