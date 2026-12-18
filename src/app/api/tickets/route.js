import { NextResponse } from "next/server";
import connectToDB from "@/configs/db";
import Ticket from "@/models/Ticket";
import { authUser } from "@/utils/auth-server";

export async function GET(req) {
  const user = await authUser();
  if (!user) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  await connectToDB();

  const { searchParams } = new URL(req.url);
  const page = parseInt(searchParams.get("page") || "1");
  const limit = parseInt(searchParams.get("limit") || "10");
  const status = searchParams.get("status"); // optional
  const priority = searchParams.get("priority"); // optional
  const q = searchParams.get("q") || "";

  const filter = { user: user._id };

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
      .populate("title")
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

export async function POST(req) {
  const user = await authUser();
  if (!user) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const payload = await req.json();
  const { title, body, priority } = payload;

  if (!title || !body ) {
    return NextResponse.json({ message: "Missing fields" }, { status: 400 });
  }

  await connectToDB();

  const ticket = await Ticket.create({
    title,
    body,
    priority: priority || "medium",
    user: user._id,
  });

  return NextResponse.json(ticket, { status: 201 });
}
