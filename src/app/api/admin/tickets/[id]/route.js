import { NextResponse } from "next/server";
import connectToDB from "@/configs/db";
import Ticket from "@/models/Ticket";
import { authAdmin } from "@/utils/auth-server";

export async function GET(req, { params }) {
  const admin = await authAdmin();
  if (!admin) return NextResponse.json({ message: "Forbidden" }, { status: 403 });

  await connectToDB();

  const { id } = await params;

  const ticket = await Ticket.findById(id)
    .populate("user", "name phone email")
    .populate("department", "title")
    .populate("replies.user", "name role");

  if (!ticket) return NextResponse.json({ message: "Not found" }, { status: 404 });

  return NextResponse.json(ticket);
}

export async function PATCH(req, { params }) {
  const admin = await authAdmin();
  if (!admin) return NextResponse.json({ message: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const { status, priority } = body;

  await connectToDB();

  const { id } = await params;

  const ticket = await Ticket.findById(id);
  if (!ticket) return NextResponse.json({ message: "Not found" }, { status: 404 });

  if (status) ticket.status = status;
  if (priority) ticket.priority = priority;

  await ticket.save();

  return NextResponse.json(ticket);
}
