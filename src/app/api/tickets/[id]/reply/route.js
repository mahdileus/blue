import { NextResponse } from "next/server";
import connectToDB from "@/configs/db";
import Ticket from "@/models/Ticket";
import { authUser } from "@/utils/auth-server";

export async function POST(req, { params }) {
  const user = await authUser();
  if (!user) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const { message } = await req.json();
  if (!message) return NextResponse.json({ message: "Message required" }, { status: 400 });

  await connectToDB();

  const { id } = await params;

  const ticket = await Ticket.findOne({ _id: id, user: user._id });
  if (!ticket) return NextResponse.json({ message: "Not found" }, { status: 404 });

  ticket.replies.push({ user: user._id, message });
  ticket.status = "pending"; // وقتی کاربر پیام می‌دهد

  await ticket.save();

  return NextResponse.json(ticket);
}
